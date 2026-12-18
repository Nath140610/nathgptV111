"""Page Admin : réservée aux comptes is_admin, proxy vers les routes /admin/* de la VM."""

import asyncio
import json
import sqlite3

import httpx

from server import Settings, create_app
from services.store import SupabaseStore

PASSWORD = 'motdepasse-solide'
TOKEN = 'jeton-api-' + 'x' * 40


def run(coroutine):
    return asyncio.run(coroutine)


def test_admin_routes(tmp_path):
    calls = []

    def upstream(request):
        calls.append(request)
        assert request.headers['authorization'] == f'Bearer {TOKEN}'
        if request.url.path == '/admin/status':
            return httpx.Response(200, json={'ok': True, 'busy': False, 'chromium': True, 'uptime': 42})
        if request.url.path == '/admin/screenshot':
            return httpx.Response(200, headers={'content-type': 'image/jpeg'}, content=b'\xff\xd8JPEG')
        if request.url.path == '/admin/logs':
            return httpx.Response(200, json={'ok': True, 'lines': ['a', 'b']})
        if request.url.path == '/admin/restart' and request.method == 'POST':
            return httpx.Response(200, json={'ok': True, 'restarting': True})
        return httpx.Response(404)

    async def scenario():
        db = tmp_path / 'db.sqlite3'
        app = create_app(Settings('https://vm.example.com', TOKEN, db), transport=httpx.MockTransport(upstream))
        admin = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver')
        user = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver')
        anonymous = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver')
        async with admin, user, anonymous:
            await admin.post('/api/auth/signup', json={'pseudo': 'nath', 'password': PASSWORD})
            await user.post('/api/auth/signup', json={'pseudo': 'alice', 'password': PASSWORD})
            assert (await admin.get('/api/auth/me')).json()['account']['is_admin'] is False
            assert (await admin.get('/api/admin/status')).status_code == 403
            with sqlite3.connect(db) as connection:
                connection.execute("UPDATE nathgpt_accounts SET is_admin=1 WHERE key='nath'")
            assert (await admin.get('/api/auth/me')).json()['account']['is_admin'] is True

            status = (await admin.get('/api/admin/status')).json()
            assert status['online'] is True and status['vm']['chromium'] is True
            shot = await admin.get('/api/admin/screenshot')
            assert shot.content == b'\xff\xd8JPEG' and shot.headers['cache-control'] == 'no-store'
            assert (await admin.get('/api/admin/logs')).json()['lines'] == ['a', 'b']
            assert (await admin.post('/api/admin/restart')).json() == {'ok': True}
            evil = await admin.post('/api/admin/restart', headers={'origin': 'https://pirate.example'})
            assert evil.status_code == 403

            for path in ('/api/admin/status', '/api/admin/screenshot', '/api/admin/logs'):
                assert (await user.get(path)).status_code == 403
                assert (await anonymous.get(path)).status_code == 401
            assert (await user.post('/api/admin/restart')).status_code == 403
        assert sum(call.url.path == '/admin/restart' for call in calls) == 1

    run(scenario())


def test_admin_status_when_vm_offline(tmp_path):
    def upstream(_request):
        raise httpx.ConnectError('VM éteinte')

    async def scenario():
        db = tmp_path / 'db.sqlite3'
        app = create_app(Settings('https://vm.example.com', TOKEN, db), transport=httpx.MockTransport(upstream))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as client:
            await client.post('/api/auth/signup', json={'pseudo': 'nath', 'password': PASSWORD})
            with sqlite3.connect(db) as connection:
                connection.execute("UPDATE nathgpt_accounts SET is_admin=1 WHERE key='nath'")
            status = (await client.get('/api/admin/status')).json()
            assert status['online'] is False and 'ne répond pas' in status['message']
            assert (await client.get('/api/admin/screenshot')).status_code == 502

    run(scenario())


def test_supabase_is_admin():
    def handler(request):
        key = request.url.params['key']
        if key == 'eq.nath':
            return httpx.Response(200, json=[{'is_admin': True}])
        if key == 'eq.ancien':  # colonne absente : schema.sql pas encore relancé
            return httpx.Response(400, json={'code': '42703'})
        return httpx.Response(200, json=[{'is_admin': False}])

    async def scenario():
        store = SupabaseStore('https://exemple.supabase.co', 'sb_secret_test', transport=httpx.MockTransport(handler))
        assert await store.is_admin('nath') is True
        assert await store.is_admin('alice') is False
        assert await store.is_admin('ancien') is False

    run(scenario())


def test_admin_remote_control(tmp_path):
    sent = []

    def upstream(request):
        sent.append(json.loads(request.content))
        if sent[-1].get('key') == 'Inconnue':
            return httpx.Response(400, json={'ok': False, 'error': {'message': 'Touche inconnue : Inconnue'}})
        return httpx.Response(200, json={'ok': True})

    async def scenario():
        db = tmp_path / 'db.sqlite3'
        app = create_app(Settings('https://vm.example.com', TOKEN, db), transport=httpx.MockTransport(upstream))
        admin = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver')
        user = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver')
        async with admin, user:
            await admin.post('/api/auth/signup', json={'pseudo': 'nath', 'password': PASSWORD})
            await user.post('/api/auth/signup', json={'pseudo': 'alice', 'password': PASSWORD})
            with sqlite3.connect(db) as connection:
                connection.execute("UPDATE nathgpt_accounts SET is_admin=1 WHERE key='nath'")
            click = {'action': 'click', 'x': 640, 'y': 400, 'button': 'left', 'double': False}
            assert (await user.post('/api/admin/input', json=click)).status_code == 403
            assert (await admin.post('/api/admin/input', json=click)).json() == {'ok': True}
            assert (await admin.post('/api/admin/input', json={'action': 'text', 'text': 'Salut é'})).status_code == 200
            assert (await admin.post('/api/admin/input', json={'action': 'shell', 'cmd': 'ls'})).status_code == 400
            assert (await admin.post('/api/admin/input', json={**click, 'cmd': 'x'})).status_code == 400
            bad = await admin.post('/api/admin/input', json={'action': 'key', 'key': 'Inconnue'})
            assert bad.status_code == 502 and 'Touche inconnue' in bad.json()['detail']
            evil = await admin.post('/api/admin/input', json=click, headers={'origin': 'https://pirate.example'})
            assert evil.status_code == 403
        assert sent[:2] == [click, {'action': 'text', 'text': 'Salut é'}] and len(sent) == 3

    run(scenario())


def test_admin_muse_quota(tmp_path):
    """Le panel Admin affiche le quota Muse de chaque compte, sans jamais de cookies."""
    import asyncio
    import httpx
    from server import Settings, create_app

    def vm(request: httpx.Request):
        assert request.headers['authorization'] == 'Bearer jeton'
        if request.url.path == '/admin/muse/quota':
            return httpx.Response(200, json={'ok': True, 'rotation': 'conversation', 'pause_limite_heures': 6, 'comptes': [
                {'nom': 'compte1', 'actif': True, 'valide': True, 'messages_jour': 3, 'images_jour': 1, 'restant_pct': 42.0,
                 'limite_atteinte': False, 'cookies': [{'name': 'hatch_sess', 'value': 'SECRET'}]}]})
        if request.url.path == '/admin/muse/quota/compte1/reset':
            return httpx.Response(200, json={'ok': True})
        return httpx.Response(404)

    async def run():
        app = create_app(Settings(api_url='http://127.0.0.1:18765', api_token='jeton', database_path=tmp_path / 'db.sqlite3'),
                         transport=httpx.MockTransport(vm))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as client:
            assert (await client.get('/api/admin/muse')).status_code == 401
            await client.post('/api/auth/signup', json={'pseudo': 'admin', 'password': 'motdepasse1'})
            assert (await client.get('/api/admin/muse')).status_code == 403
            await app.state.store.set_role('admin', 'is_admin', True)
            data = (await client.get('/api/admin/muse')).json()
            assert data['model'] == 'NGT2' and data['accounts'][0]['restant_pct'] == 42.0
            assert 'SECRET' not in json.dumps(data) and 'cookies' not in data['accounts'][0]
            assert (await client.post('/api/admin/muse/compte1/reset')).status_code == 200
            assert (await client.post('/api/admin/muse/x%20y/reset')).status_code in (400, 404)
    asyncio.run(run())


def test_head_pour_les_moniteurs(tmp_path):
    """UptimeRobot teste en HEAD : la page d'accueil et /health ne doivent pas renvoyer 405."""
    from fastapi.testclient import TestClient
    import server
    app = server.create_app(server.Settings(database_path=tmp_path / "t.sqlite3"))
    with TestClient(app) as client:
        assert client.head("/").status_code == 200
        assert client.head("/health").status_code == 200


def test_limites_utilisation_et_epinglage(tmp_path):
    """Admin : limites jour/semaine par personne ou pour tout le monde ; menu Utilisation ; compte Muse épinglé."""
    import asyncio
    import httpx
    from server import Settings, create_app
    from services.store import image_folder
    sent = []
    usage = {k: {w: {'used': 0, 'limit': 5, 'left': 5, 'unlimited': False, 'custom': False, 'reset': 1} for w in ('jour', 'semaine')}
             for k in ('chat', 'image', 'video')}

    def vm(request: httpx.Request):
        body = json.loads(request.content or b'{}')
        sent.append((request.url.path, body))
        if request.url.path == '/usage':
            return httpx.Response(200, json={'ok': True, 'usage': usage})
        if request.url.path == '/admin/usage/view':
            return httpx.Response(200, json={'ok': True, 'defaults': {'chat': {'jour': 150, 'semaine': 600}},
                                             'builtin': {}, 'owners': {o: usage for o in body['owners']}})
        if request.url.path in ('/admin/usage/limit', '/admin/muse/pin'):
            return httpx.Response(200, json={'ok': True, 'epingle': body.get('nom')})
        return httpx.Response(404)

    async def run():
        app = create_app(Settings(api_url='http://127.0.0.1:18765', api_token='jeton', database_path=tmp_path / 'db.sqlite3'),
                         transport=httpx.MockTransport(vm))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as client:
            await client.post('/api/auth/signup', json={'pseudo': 'admin', 'password': 'motdepasse1'})
            assert (await client.get('/api/usage')).json()['usage']['video']['jour']['left'] == 5
            assert (await client.get('/api/admin/usage')).status_code == 403
            await app.state.store.set_role('admin', 'is_admin', True)
            data = (await client.get('/api/admin/usage')).json()
            assert data['accounts'][0]['pseudo'] == 'admin' and data['accounts'][0]['usage']['chat']['jour']['limit'] == 5
            for key, limit in (('admin', 6), ('admin', -1), (None, 300), ('admin', None)):
                r = await client.post('/api/admin/usage', json={'account_key': key, 'kind': 'chat', 'window': 'semaine', 'limit': limit})
                assert r.status_code == 200
                assert sent[-1] == ('/admin/usage/limit', {'owner': image_folder(key) if key else None, 'kind': 'chat', 'window': 'semaine', 'limit': limit})
            assert (await client.post('/api/admin/usage', json={'account_key': 'admin', 'kind': 'chat', 'window': 'mois', 'limit': 2})).status_code == 400
            assert (await client.post('/api/admin/usage', json={'account_key': 'admin', 'kind': 'chat', 'window': 'jour', 'limit': 10**6})).status_code == 400
            assert (await client.post('/api/admin/usage', json={'account_key': 'inconnu', 'kind': 'chat', 'window': 'jour', 'limit': 2})).status_code == 404
            # Limite atteinte : refus avant même d'appeler Muse, avec un message clair.
            usage['image']['semaine'].update(left=0, limit=80)
            r = await client.post('/api/chat', json={'prompt': 'un chat', 'conversation_id': 'conversation_1', 'stream': True, 'mode': 'Image'})
            assert r.status_code == 429 and '80 images par semaine' in r.json()['detail'] and 'lundi' in r.json()['detail']
            # Vidéo : 4 images de référence au plus (pas de PDF), durée par tranche de 10 s.
            png = {'name': 'a.png', 'type': 'image/png', 'base64': 'aGVsbG8='}
            pdf = {'name': 'a.pdf', 'type': 'application/pdf', 'base64': 'aGVsbG8='}
            base = {'prompt': 'un chat', 'conversation_id': 'conversation_2', 'stream': True, 'mode': 'Video'}
            assert (await client.post('/api/chat', json={**base, 'files': [png] * 5})).status_code == 400
            assert (await client.post('/api/chat', json={**base, 'files': [pdf]})).status_code == 400
            assert (await client.post('/api/chat', json={**base, 'video_seconds': 25})).status_code == 400
            assert (await client.post('/api/chat', json={**base, 'video_seconds': 70})).status_code == 400
            # 10 s = 1 vidéo : avec 2 vidéos restantes, 40 s (4) est refusé avant d'appeler Muse.
            usage['video']['jour'].update(left=2, limit=5)
            r = await client.post('/api/chat', json={**base, 'video_seconds': 40})
            assert r.status_code == 429 and 'en coûte 4' in r.json()['detail']
            assert (await client.post('/api/admin/muse/pin', json={'name': 'compte2'})).json()['pinned'] == 'compte2'
            assert (await client.post('/api/admin/muse/pin', json={'name': 'a b'})).status_code == 400
    asyncio.run(run())


def test_video_30s_reference_et_notification(tmp_path):
    """Vidéo 30 s avec deux images de référence : paramètres envoyés à la VM, progression relayée, push si l'app est en arrière-plan."""
    import asyncio
    import base64 as b64
    import httpx
    import server
    from server import Settings, create_app
    asks, pushes = [], []
    mp4 = b'\x00\x00\x00\x18ftypmp42' + b'x' * 64

    def vm(request: httpx.Request):
        if request.url.path == '/usage':
            return httpx.Response(404)
        if request.url.path.startswith('/storage/images/'):
            return httpx.Response(200, json={'ok': True})
        asks.append(json.loads(request.content))
        video = json.dumps({'mime_type': 'video/mp4', 'filename': 'video_30s.mp4', 'base64': b64.b64encode(mp4).decode()})
        body = ('event: progress\ndata: {"step":"scene","scene":2,"total":3,"text":"Scene 2/3"}\n\n'
                f'event: video\ndata: {video}\n\nevent: done\ndata: {{"type":"video"}}\n\n')
        return httpx.Response(200, headers={'content-type': 'text/event-stream'}, content=body.encode())

    async def run():
        app = create_app(Settings(api_url='http://127.0.0.1:18765', api_token='jeton', database_path=tmp_path / 'db.sqlite3'),
                         transport=httpx.MockTransport(vm))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as client:
            await client.post('/api/auth/signup', json={'pseudo': 'alice', 'password': 'motdepasse1'})
            png = {'name': 'ref.png', 'type': 'image/png', 'base64': b64.b64encode(b'\x89PNG\r\n\x1a\n' + b'0' * 32).decode()}
            r = await client.post('/api/chat', json={'prompt': 'un chat qui danse', 'conversation_id': 'conversation_3', 'request_id': 'req_video_30',
                                                     'stream': True, 'mode': 'Video', 'video_seconds': 30, 'files': [png, {**png, 'name': 'ref2.png'}]})
            assert r.status_code == 200
            assert 'event: progress' in r.text and '"scene": 2' in r.text.replace('"scene":2', '"scene": 2')
            assert asks[0]['response_type'] == 'video' and asks[0]['video_seconds'] == 30 and [f['filename'] for f in asks[0]['files']] == ['ref.png', 'ref2.png']
            assert asks[0]['owner'] == asks[0]['video_owner']
            assert (await client.post('/api/chat/visibility', json={'request_id': 'req_video_30', 'hidden': True})).status_code == 200
    asyncio.run(run())


def test_galerie_et_statistiques(tmp_path):
    """Galerie : liens vers les médias encore gardés ; statistiques : pseudos à la place des empreintes."""
    import asyncio
    import httpx
    from server import Settings, create_app
    from services.store import image_folder

    def vm(request: httpx.Request):
        if request.url.path == f"/storage/images/{image_folder('admin')}":
            return httpx.Response(200, json={'ok': True, 'items': [
                {'name': 'a' * 32 + '.png', 'kind': 'image', 'created': 1, 'expires': 99, 'prompt': 'un chat', 'conversation_id': 'conversation_1'},
                {'name': 'b' * 32 + '.mp4', 'kind': 'video', 'created': 1, 'expires': 99},
                {'name': '../secret', 'kind': 'image'}]})
        if request.url.path == '/admin/stats':
            assert request.url.params['days'] == '30'
            return httpx.Response(200, json={'ok': True, 'days': [{'day': '2026-12-13', 'chat': 3, 'image': 1, 'video': 2}],
                                             'hours': {'chat': [0] * 24}, 'muse': {'compte1': 4},
                                             'owners': {image_folder('admin'): {'chat': 3, 'image': 1, 'video': 2}, 'f' * 24: {'chat': 9}}})
        return httpx.Response(404)

    async def run():
        app = create_app(Settings(api_url='http://127.0.0.1:18765', api_token='jeton', database_path=tmp_path / 'db.sqlite3'),
                         transport=httpx.MockTransport(vm))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as client:
            await client.post('/api/auth/signup', json={'pseudo': 'admin', 'password': 'motdepasse1'})
            items = (await client.get('/api/gallery')).json()['items']
            assert [i['url'] for i in items] == ['/api/images/' + 'a' * 32 + '.png', '/api/videos/' + 'b' * 32 + '.mp4']
            assert items[0]['prompt'] == 'un chat'
            assert (await client.get('/api/admin/stats?days=30')).status_code == 403
            await app.state.store.set_role('admin', 'is_admin', True)
            stats = (await client.get('/api/admin/stats?days=30')).json()
            assert stats['people'][0] == {'pseudo': 'Compte supprimé', 'chat': 9, 'image': 0, 'video': 0, 'total': 9}
            assert stats['people'][1]['pseudo'] == 'admin' and stats['people'][1]['total'] == 6 and stats['muse'] == {'compte1': 4}
    asyncio.run(run())


def test_video_ratee_recuperee_dans_la_conversation(tmp_path):
    """Une vidéo de 60 s ratée revient dans la conversation (via Muse) et donne un ticket ; une vidéo arrêtée, non."""
    import asyncio
    import base64
    import json
    import httpx
    from server import Settings, create_app
    from services.store import image_folder

    calls = []

    def vm(request: httpx.Request):
        if request.url.path == '/admin/rescue':
            calls.append(json.loads(request.content))
            mp4 = base64.b64encode(b'\x00\x00\x00\x18ftypmp42' + b'z' * 10).decode()
            return httpx.Response(200, json={'ok': True, 'ticket': True, 'tickets': 6, 'text': 'Ta video de 60 s a ete recuperee.',
                                             'videos': [{'mime_type': 'video/mp4', 'filename': 'video_60s.mp4', 'base64': mp4}]})
        if request.method == 'PUT' and request.url.path.startswith('/storage/images/'):
            return httpx.Response(200, json={'ok': True})
        return httpx.Response(404)

    async def run():
        app = create_app(Settings(api_url='http://127.0.0.1:18765', api_token='jeton', database_path=tmp_path / 'db.sqlite3'),
                         transport=httpx.MockTransport(vm))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as client:
            await client.post('/api/auth/signup', json={'pseudo': 'nina', 'password': 'motdepasse1'})
            messages = [
                {'id': 'u1', 'role': 'user', 'content': 'un robot', 'task': 'video'},
                {'id': 'message_a1', 'role': 'assistant', 'content': '', 'task': 'video', 'seconds': 60, 'state': 'done', 'error': 'Connexion à NathGPT interrompue.'},
                {'id': 'message_a2', 'role': 'assistant', 'content': '', 'task': 'video', 'seconds': 30, 'state': 'done', 'error': 'Réponse arrêtée.'},
            ]
            r = await client.put('/api/conversations/conversation_1', json={'title': 'Robot', 'messages': messages, 'created_at': 1, 'updated_at': 2},
                                 headers={'Origin': 'http://testserver'})
            assert r.status_code == 200
            await client.get('/api/conversations')
            for _ in range(50):
                await asyncio.sleep(0.02)
                conv = (await client.get('/api/conversations')).json()['conversations'][0]
                if conv['messages'][1].get('rescue'):
                    break
            assert calls == [{'conversation_id': 'conversation_1', 'message_id': 'message_a1', 'seconds': 60, 'owner': image_folder('nina')}]
            done = conv['messages'][1]
            assert done['rescue'] == 'done' and 'error' not in done and done['videos'][0]['url'].startswith('/api/videos/')
            assert conv['messages'][2]['error'] == 'Réponse arrêtée.' and conv['updated_at'] > 2
    asyncio.run(run())


def test_mode_maintenance_bloque_les_gens_pas_le_staff(tmp_path):
    import asyncio
    import json
    import httpx
    from server import Settings, create_app

    state = {'on': False, 'message': 'En maintenance'}

    def vm(request: httpx.Request):
        if request.url.path == '/maintenance':
            return httpx.Response(200, json={'ok': True, **state})
        if request.url.path == '/admin/maintenance':
            state.update(json.loads(request.content))
            return httpx.Response(200, json={'ok': True, **state})
        return httpx.Response(404)

    async def run():
        app = create_app(Settings(api_url='http://127.0.0.1:18765', api_token='jeton', database_path=tmp_path / 'db.sqlite3'),
                         transport=httpx.MockTransport(vm))
        origin = {'Origin': 'http://testserver'}
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as staff, \
                httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as user:
            await staff.post('/api/auth/signup', json={'pseudo': 'chef', 'password': 'motdepasse1'})
            await user.post('/api/auth/signup', json={'pseudo': 'nina', 'password': 'motdepasse1'})
            await app.state.store.set_role('chef', 'is_admin', True)
            assert (await user.post('/api/admin/maintenance', json={'on': True}, headers=origin)).status_code == 403
            r = await staff.post('/api/admin/maintenance', json={'on': True, 'message': 'Pause de 2 h'}, headers=origin)
            assert r.json()['on'] is True and r.json()['message'] == 'Pause de 2 h'
            assert (await user.get('/api/maintenance')).json()['on'] is True
            body = {'prompt': 'salut', 'conversation_id': 'conversation_1', 'stream': True}
            blocked = await user.post('/api/chat', json=body, headers=origin)
            assert blocked.status_code == 503 and 'Pause de 2 h' in blocked.text
            # le staff passe le contrôle de maintenance (il échoue plus loin, VM simulée)
            assert (await staff.post('/api/chat', json=body, headers=origin)).status_code != 503
            await staff.post('/api/admin/maintenance', json={'on': False}, headers=origin)
            assert (await user.post('/api/chat', json=body, headers=origin)).status_code != 503
    asyncio.run(run())


def test_tiktok_staff_identifiants_chiffres_et_automatisations(tmp_path):
    import asyncio
    import json
    import httpx
    from server import Settings, create_app

    seen = []

    def vm(request: httpx.Request):
        path = request.url.path
        body = json.loads(request.content) if request.content else {}
        seen.append((request.method, path, body, dict(request.url.params)))
        if path == '/admin/tiktok/seal':
            return httpx.Response(200, json={'ok': True, 'sealed': 'gAAAA' + 'x' * 40})
        if path == '/admin/tiktok/login':
            assert body == {'sealed': 'gAAAA' + 'x' * 40, 'accept_risks': True} and len(request.url.params['owner']) == 24
            return httpx.Response(200, json={'ok': True, 'statut': 'code', 'message': 'Code envoyé'})
        if path == '/admin/tiktok/code':
            return httpx.Response(200, json={'ok': True, 'statut': 'connecte', 'pseudo': 'chef'})
        if path == '/admin/tiktok':
            return httpx.Response(200, json={'ok': True, 'statut': 'connecte', 'pseudo': 'chef'})
        if path == '/admin/tiktok/logout':
            return httpx.Response(200, json={'ok': True, 'statut': 'deconnecte'})
        if path == '/admin/autopost' and request.method == 'POST':
            return httpx.Response(200, json={'ok': True, 'automation': {'id': 'a' * 12, **body}})
        if path == '/admin/autopost':
            return httpx.Response(200, json={'ok': True, 'automations': [], 'running': None, 'usage': {}, 'tiktok': {'statut': 'connecte'}})
        if path.endswith('/run'):
            return httpx.Response(429, json={'ok': False, 'error': {'message': 'NathGPT est occupe'}})
        return httpx.Response(404, json={'ok': False, 'error': {'message': 'Automatisation introuvable.'}})

    async def run():
        app = create_app(Settings(api_url='http://127.0.0.1:18765', api_token='jeton', database_path=tmp_path / 'db.sqlite3'),
                         transport=httpx.MockTransport(vm))
        origin = {'Origin': 'http://testserver'}
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as staff, \
                httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as user:
            await staff.post('/api/auth/signup', json={'pseudo': 'chef', 'password': 'motdepasse1'})
            await user.post('/api/auth/signup', json={'pseudo': 'nina', 'password': 'motdepasse1'})
            await app.state.store.set_role('chef', 'is_admin', True)
            creds = {'username': 'moi@x.fr', 'password': 'MotDePasseTikTok', 'accept_risks': True}
            assert (await user.post('/api/tiktok/connect', json=creds, headers=origin)).status_code == 403
            assert (await user.get('/api/tiktok/autopost')).status_code == 403
            refus = await staff.post('/api/tiktok/connect', json={**creds, 'accept_risks': False}, headers=origin)
            assert refus.status_code == 400 and 'bannir' in refus.text
            r = await staff.post('/api/tiktok/connect', json=creds, headers=origin)
            assert r.json()['statut'] == 'code' and r.json()['saved'] is True
            stored = await app.state.store.load_secret('chef', 'tiktok')
            assert stored == ('gAAAA' + 'x' * 40).encode() and b'MotDePasse' not in stored
            assert all(b'MotDePasseTikTok' not in f.read_bytes() for f in tmp_path.rglob('*') if f.is_file())
            assert (await staff.post('/api/tiktok/code', json={'code': '12 34'}, headers=origin)).status_code == 400
            assert (await staff.post('/api/tiktok/code', json={'code': '123456'}, headers=origin)).json()['pseudo'] == 'chef'
            assert (await staff.get('/api/tiktok')).json()['saved'] is True
            saved = await staff.post('/api/tiktok/autopost', json={'theme': 'cuisine', 'seconds': 30, 'heure': '08:00', 'jours': [0], 'owner': 'pirate'}, headers=origin)
            assert saved.json()['automation']['id'] == 'a' * 12
            post = [s for s in seen if s[0] == 'POST' and s[1] == '/admin/autopost'][0]
            assert 'owner' not in post[2] and len(post[3]['owner']) == 24
            busy = await staff.post('/api/tiktok/autopost/' + 'a' * 12 + '/run', headers=origin)
            assert busy.status_code == 429 and 'occupe' in busy.text
            gone = await staff.delete('/api/tiktok/autopost/' + 'b' * 12, headers=origin)
            assert gone.status_code == 404 and 'introuvable' in gone.text
            out = await staff.post('/api/tiktok/logout', headers=origin)
            assert out.json()['statut'] == 'deconnecte' and out.json()['saved'] is False
            assert await app.state.store.load_secret('chef', 'tiktok') is None
            # Compte Tik donné par un admin : nina y a accès, avec SA session (owner différent)
            assert (await staff.post('/api/admin/grants', json={'account_key': 'nina', 'role': 'tiktok', 'grant_at': None}, headers=origin)).status_code == 200
            assert (await user.get('/api/auth/me')).json()['account']['tiktok'] is True
            assert (await user.get('/api/tiktok')).status_code == 200
            owners = {s[3].get('owner') for s in seen if s[1] == '/admin/tiktok'}
            assert len(owners) == 2
    asyncio.run(run())
