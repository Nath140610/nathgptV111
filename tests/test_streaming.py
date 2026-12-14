import asyncio
import json
from pathlib import Path

import httpx
PASSWORD = "motdepasse1"
from starlette.requests import Request

from server import Settings, create_app
from services.nathgpt_client import SSEEvent, SSEParser, NathGPTClient, normalize_event


def run(coroutine):
    return asyncio.run(coroutine)


def test_sse_fragments_and_replace():
    parser = SSEParser()
    raw = 'event: delta\r\ndata: {"text":"B"}\r\n\r\nevent: delta\ndata: {"text":"on"}\n\nevent: replace\ndata: {"text":"Bonjour 🌟"}\n\nevent: done\ndata: {}\n\n'.encode()
    events = []
    for byte in raw:
        events.extend(parser.feed(bytes([byte])))
    events.extend(parser.finish())
    normalized = [normalize_event(event) for event in events]
    assert normalized == [('delta', {'text': 'B'}), ('delta', {'text': 'on'}), ('replace', {'text': 'Bonjour 🌟'}), ('done', {})]


def test_usage_in_done_event():
    event = SSEEvent('done', '{"usage":{"prompt_tokens":3,"completion_tokens":7}}')
    assert normalize_event(event) == ('done', {'total_tokens': 10})
    assert normalize_event(SSEEvent('done', '{"usage":{"total_tokens":12}}')) == ('done', {'total_tokens': 12})
    assert normalize_event(SSEEvent('done', '{"usage":{"total_tokens":true}}')) == ('done', {})


class ChunkStream(httpx.AsyncByteStream):
    def __init__(self, chunks):
        self.chunks = chunks
        self.closed = False

    async def __aiter__(self):
        for chunk in self.chunks:
            await asyncio.sleep(0)
            yield chunk

    async def aclose(self):
        self.closed = True


def mock_transport(status=200, chunks=None, content_type='text/event-stream'):
    requests = []
    streams = []

    def handler(request):
        if request.url.path in ('/usage', '/maintenance'):  # limites / maintenance : VM muette ici, le site laisse passer
            return httpx.Response(404)
        requests.append(request)
        stream = ChunkStream(chunks or [b'event: delta\ndata: {"text":"Bonjour"}\n\nevent: done\ndata: {}\n\n'])
        streams.append(stream)
        return httpx.Response(status, headers={'content-type': content_type}, stream=stream)

    return httpx.MockTransport(handler), requests, streams


async def signup(client, pseudo='alice'):
    response = await client.post('/api/auth/signup', json={'pseudo': pseudo, 'password': 'motdepasse-solide'})
    assert response.status_code == 200, response.text
    return response


async def site_client(tmp_path: Path, transport):
    app = create_app(Settings('http://127.0.0.1:18765', 'test-secret', tmp_path / 'db.sqlite3'), transport=transport)
    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver')


def test_real_route_streams_normalizes_and_closes(tmp_path):
    async def scenario():
        chunks = [b'event: delta\ndata: {"text":"B"}\n\n', b'event: delta\ndata: {"text":"on"}\n\n', b'event: replace\ndata: {"text":"Bonjour"}\n\n', b'event: done\ndata: {}\n\n']
        transport, requests, streams = mock_transport(chunks=chunks)
        async with await site_client(tmp_path, transport) as client:
            assert (await signup(client)).status_code == 200
            response = await client.post('/api/chat', json={'prompt': 'Salut', 'conversation_id': 'conversation_1', 'stream': True})
            assert response.status_code == 200
            assert response.headers['content-type'].startswith('text/event-stream')
            assert 'event: delta\ndata: {"text":"B"}' in response.text
            assert 'event: replace\ndata: {"text":"Bonjour"}' in response.text
            assert 'event: done' in response.text
        assert streams[0].closed
        assert requests[0].headers['authorization'] == 'Bearer test-secret'
        sent = json.loads(requests[0].content)
        assert len(sent.pop('owner')) == 24  # compte du site (limites d'utilisation)
        assert sent == {'prompt': 'Salut', 'conversation_id': 'conversation_1', 'stream': True, 'model': 'NGT2'}

    run(scenario())


def test_two_sessions_cannot_share_conversation(tmp_path):
    async def scenario():
        transport, requests, _ = mock_transport()
        async with await site_client(tmp_path, transport) as alice, await site_client(tmp_path, transport) as bob:
            await signup(alice, 'alice')
            await signup(bob, 'bob')
            first = await alice.post('/api/chat', json={'prompt': 'Un', 'conversation_id': 'conversation_1', 'stream': True})
            denied = await bob.post('/api/chat', json={'prompt': 'Deux', 'conversation_id': 'conversation_1', 'stream': True})
            separate = await bob.post('/api/chat', json={'prompt': 'Deux', 'conversation_id': 'conversation_2', 'stream': True})
            assert first.status_code == 200 and separate.status_code == 200
            assert denied.status_code == 403
            assert len(requests) == 2

    run(scenario())


def test_same_account_keeps_conversation_after_login(tmp_path):
    async def scenario():
        transport, requests, _ = mock_transport()
        async with await site_client(tmp_path, transport) as client:
            await signup(client)
            first = await client.post('/api/chat', json={'prompt': 'Un', 'conversation_id': 'conversation_1', 'stream': True})
            await client.post('/api/session/logout')
            assert (await client.post('/api/auth/login', json={'pseudo': 'Alice', 'password': 'motdepasse-solide'})).status_code == 200
            second = await client.post('/api/chat', json={'prompt': 'Deux', 'conversation_id': 'conversation_1', 'stream': True})
            assert first.status_code == 200 and second.status_code == 200
            assert len(requests) == 2

    run(scenario())


def test_authentication_error_and_unavailable(tmp_path):
    async def scenario():
        transport, _, streams = mock_transport(status=401)
        async with await site_client(tmp_path, transport) as client:
            await signup(client)
            response = await client.post('/api/chat', json={'prompt': 'Salut', 'conversation_id': 'conversation_1', 'stream': True})
            # La demande passe par la file d'attente : l'erreur arrive dans le flux SSE.
            assert 'event: error' in response.text and 'refuse son authentification' in response.text
            assert 'test-secret' not in response.text

        def unavailable(_request):
            raise httpx.ConnectError('unavailable')
        async with await site_client(tmp_path / 'second', httpx.MockTransport(unavailable)) as client:
            await signup(client)
            response = await client.post('/api/chat', json={'prompt': 'Salut', 'conversation_id': 'conversation_2', 'stream': True})
            assert 'event: error' in response.text and 'Impossible de joindre NathGPT' in response.text

    run(scenario())


def test_file_d_attente_visible(tmp_path):
    """Deux personnes en même temps : la seconde attend son tour et voit sa position ; Chromium pris ailleurs = on patiente."""
    from server import Settings, create_app
    order, busy = [], {'left': 1}
    release = asyncio.Event()

    async def handler(request):
        if request.url.path in ('/usage', '/maintenance'):
            return httpx.Response(404)
        body = json.loads(request.content)
        if busy['left']:  # 1er appel : la VM fait encore une planche Cricut
            busy['left'] -= 1
            return httpx.Response(429, json={'error': {'code': 'busy', 'message': 'occupe'}})
        order.append(body['prompt'])
        if body['prompt'] == 'premier':
            await release.wait()
        return httpx.Response(200, headers={'content-type': 'text/event-stream'},
                              content=f'event: delta\ndata: {{"text":"ok {body["prompt"]}"}}\n\nevent: done\ndata: {{}}\n\n'.encode())

    async def scenario():
        import server
        server_sleep = asyncio.sleep
        async def fast_sleep(_):
            await server_sleep(0.01)
        server.asyncio.sleep = fast_sleep
        try:
            app = create_app(Settings('http://127.0.0.1:18765', 'test-secret', tmp_path / 'db.sqlite3'), transport=httpx.MockTransport(handler))
            alice = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver', timeout=30)
            bob = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver', timeout=30)
            async with alice, bob:
                await alice.post('/api/auth/signup', json={'pseudo': 'alice', 'password': PASSWORD})
                await bob.post('/api/auth/signup', json={'pseudo': 'bobby', 'password': PASSWORD})
                first = asyncio.create_task(alice.post('/api/chat', json={'prompt': 'premier', 'conversation_id': 'conversation_1', 'stream': True}))
                while not order:
                    await server_sleep(0.01)
                second = asyncio.create_task(bob.post('/api/chat', json={'prompt': 'second', 'conversation_id': 'conversation_2', 'stream': True}))
                for _ in range(100):
                    if (await bob.get('/api/queue')).json()['waiting'] == 1:
                        break
                    await server_sleep(0.01)
                assert (await bob.get('/api/queue')).json() == {'ok': True, 'running': 'chat', 'waiting': 1}
                release.set()
                a, b = await first, await second
            assert '"busy":true' in a.text and 'ok premier' in a.text
            assert '"position":1' in b.text and '"position":0' in b.text and 'ok second' in b.text
            assert order == ['premier', 'second']
        finally:
            server.asyncio.sleep = server_sleep

    run(scenario())


def test_current_json_api_response_is_displayed_without_fake_streaming(tmp_path):
    async def scenario():
        transport, _, _ = mock_transport(chunks=[b'{"answer":"Bonjour NathGPT","usage":{"total_tokens":17}}'], content_type='application/json')
        async with await site_client(tmp_path, transport) as client:
            await signup(client)
            response = await client.post('/api/chat', json={'prompt': 'Salut', 'conversation_id': 'conversation_1', 'stream': True})
            assert response.status_code == 200
            assert 'event: replace\ndata: {"text":"Bonjour NathGPT"}' in response.text
            done = json.loads(response.text.split('event: done\ndata: ', 1)[1].split('\n', 1)[0])
            assert done == {'total_tokens': 17, 'account_tokens_used': 17, 'usage_estimated': False}

    run(scenario())


def test_generation_continues_after_browser_disconnect(tmp_path):
    """iPhone en veille / « Load failed » : la réponse continue côté serveur et se récupère ensuite."""
    async def scenario():
        transport, _, streams = mock_transport(chunks=[b'event: delta\ndata: {"text":"B"}\n\n'] * 100 + [b'event: done\ndata: {}\n\n'])
        app = create_app(Settings('http://127.0.0.1:18765', 'test-secret', tmp_path / 'db.sqlite3'), transport=transport)
        assert await app.state.store.create_account('alice', 'alice', 'scrypt:1:1:1$x$y')
        sid = await app.state.store.create_session('alice')
        body = json.dumps({'prompt': 'Salut', 'conversation_id': 'conversation_1', 'request_id': 'reponse_123', 'stream': True}).encode()
        received = False

        async def receive():
            nonlocal received
            if not received:
                received = True
                return {'type': 'http.request', 'body': body, 'more_body': False}
            return {'type': 'http.request', 'body': b'', 'more_body': False}

        scope = {'type': 'http', 'method': 'POST', 'scheme': 'http', 'path': '/api/chat', 'root_path': '', 'query_string': b'', 'headers': [(b'content-type', b'application/json'), (b'cookie', f'nathgpt_backend_sid={sid}'.encode())], 'client': ('127.0.0.1', 1234), 'server': ('testserver', 80), 'http_version': '1.1'}
        request = Request(scope, receive)
        endpoint = next(route.endpoint for route in app.routes if getattr(route, 'path', '') == '/api/chat')
        response = await endpoint(request)
        assert await anext(response.body_iterator) == b': ok\n\n'
        await response.body_iterator.aclose()  # le navigateur s'en va
        for _ in range(200):
            if app.state.gate.global_active == 0:
                break
            await asyncio.sleep(0.01)
        assert streams[0].closed and app.state.gate.global_active == 0

        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver', cookies={'nathgpt_backend_sid': sid}) as client:
            result = (await client.get('/api/chat/result/reponse_123')).json()
            assert result['finished'] is True and result['answer'] == 'B' * 100 and result['error'] is None
            assert (await client.get('/api/chat/result/inconnue_1')).status_code == 404
        assert await app.state.store.create_account('bob', 'bob', 'scrypt:1:1:1$x$y')
        bob_sid = await app.state.store.create_session('bob')
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver', cookies={'nathgpt_backend_sid': bob_sid}) as client:
            assert (await client.get('/api/chat/result/reponse_123')).status_code == 404

    run(scenario())


def test_heartbeat_while_image_is_generating(tmp_path, monkeypatch):
    """Pendant une longue génération sans texte, le navigateur reçoit des « ping » réguliers."""
    import server

    monkeypatch.setattr(server, 'HEARTBEAT_SECONDS', 0.05)

    class SlowStream(httpx.AsyncByteStream):
        async def __aiter__(self):
            await asyncio.sleep(0.3)
            yield b'event: delta\ndata: {"text":"fini"}\n\nevent: done\ndata: {}\n\n'

    def upstream(_request):
        return httpx.Response(200, headers={'content-type': 'text/event-stream'}, stream=SlowStream())

    async def scenario():
        async with await site_client(tmp_path, httpx.MockTransport(upstream)) as client:
            await signup(client)
            response = await client.post('/api/chat', json={'prompt': 'Salut', 'conversation_id': 'conversation_1', 'stream': True})
            assert response.text.count(': ping') >= 2
            assert 'event: done' in response.text

    run(scenario())


class GatedStream(httpx.AsyncByteStream):
    """Réponse de la VM : une étape, puis attend qu'on la libère avant de finir."""
    def __init__(self, gate):
        self.gate = gate

    async def __aiter__(self):
        yield b'event: progress\ndata: {"step":"scene","scene":1,"total":3}\n\n'
        await self.gate.wait()
        yield b'event: delta\ndata: {"text":"Voici la recette"}\n\nevent: done\ndata: {}\n\n'

    async def aclose(self):
        pass


def test_app_fermee_pendant_la_generation(tmp_path):
    """On quitte l'app en pleine génération : elle continue, la réponse est enregistrée et récupérable."""
    async def scenario():
        gate = asyncio.Event()

        def handler(request):
            if request.url.path in ('/usage', '/maintenance', '/v1/cancel'):
                return httpx.Response(404)
            return httpx.Response(200, headers={'content-type': 'text/event-stream'}, stream=GatedStream(gate))

        app = create_app(Settings('http://127.0.0.1:18765', 'test-secret', tmp_path / 'db.sqlite3'), transport=httpx.MockTransport(handler))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as client:
            await signup(client)
            origin = {'Origin': 'http://testserver'}
            conv, req = 'conversation_9', 'reponse_123'
            streaming = {'id': req, 'role': 'assistant', 'content': '', 'task': 'chat', 'state': 'streaming'}
            await client.put(f'/api/conversations/{conv}', headers=origin, json={'title': 'Recette', 'messages': [
                {'id': 'question_1', 'role': 'user', 'content': 'une recette'}, streaming]})
            cookie = '; '.join(f'{k}={v}' for k, v in client.cookies.items())
            body = json.dumps({'prompt': 'une recette', 'conversation_id': conv, 'request_id': req, 'stream': True}).encode()
            scope = {'type': 'http', 'asgi': {'version': '3.0'}, 'http_version': '1.1', 'method': 'POST', 'scheme': 'http',
                     'path': '/api/chat', 'raw_path': b'/api/chat', 'query_string': b'', 'root_path': '',
                     'headers': [(b'host', b'testserver'), (b'origin', b'http://testserver'), (b'content-type', b'application/json'),
                                 (b'cookie', cookie.encode())], 'client': ('127.0.0.1', 1), 'server': ('testserver', 80)}
            got_body = asyncio.Event()
            sent = [False]

            async def receive():
                if not sent[0]:
                    sent[0] = True
                    return {'type': 'http.request', 'body': body, 'more_body': False}
                await got_body.wait()
                return {'type': 'http.disconnect'}   # l'app est fermée

            async def send(message):
                if message['type'] == 'http.response.body' and b'progress' in message.get('body', b''):
                    got_body.set()

            await asyncio.wait_for(app(scope, receive, send), 10)
            # Toujours en cours sur le serveur : l'étape est visible au retour.
            partial = (await client.get(f'/api/chat/result/{req}')).json()
            assert partial['finished'] is False and partial['progress']['scene'] == 1
            gate.set()
            for _ in range(100):
                result = (await client.get(f'/api/chat/result/{req}')).json()
                if result['finished']:
                    break
                await asyncio.sleep(0.02)
            assert result['answer'] == 'Voici la recette'
            for _ in range(100):
                saved = (await client.get('/api/conversations')).json()['conversations'][0]['messages'][1]
                if saved.get('state') == 'done':
                    break
                await asyncio.sleep(0.02)
            assert saved['state'] == 'done' and saved['content'] == 'Voici la recette' and 'error' not in saved

    run(scenario())


def test_erreurs_muse_lisibles():
    from services.nathgpt_client import normalize_event
    assert normalize_event(SSEEvent('error', '{"error":{"message":"x","type":"muse_limit"}}'))[1]['code'] == 'muse_limit'
    assert 'tokens' in normalize_event(SSEEvent('error', '{"error":{"message":"x","type":"muse_limit"}}'))[1]['message']
    assert normalize_event(SSEEvent('error', '{"error":"boom"}'))[1]['message'] == 'NathGPT a interrompu la réponse.'
    assert normalize_event(SSEEvent('progress', '{"step":"restart","scene":1,"total":3}'))[1]['step'] == 'restart'
