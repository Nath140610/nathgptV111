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


def test_admin_videos_et_epinglage(tmp_path):
    """Admin : limite de vidéos par personne (nombre, illimité, défaut) et compte Muse épinglé."""
    import asyncio
    import httpx
    from server import Settings, create_app
    from services.store import image_folder
    sent = []

    def vm(request: httpx.Request):
        body = json.loads(request.content or b'{}')
        sent.append((request.url.path, body))
        if request.url.path == '/admin/video/limits':
            return httpx.Response(200, json={'ok': True, 'default': 1, 'accounts': {}})
        if request.url.path == '/admin/video/limit':
            return httpx.Response(200, json={'ok': True, 'limit': body['limit'] if body['limit'] is not None else 1, 'left': None})
        if request.url.path == '/admin/muse/pin':
            return httpx.Response(200, json={'ok': True, 'epingle': body['nom']})
        return httpx.Response(404)

    async def run():
        app = create_app(Settings(api_url='http://127.0.0.1:18765', api_token='jeton', database_path=tmp_path / 'db.sqlite3'),
                         transport=httpx.MockTransport(vm))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://testserver') as client:
            await client.post('/api/auth/signup', json={'pseudo': 'admin', 'password': 'motdepasse1'})
            assert (await client.get('/api/admin/videos')).status_code == 403
            await app.state.store.set_role('admin', 'is_admin', True)
            data = (await client.get('/api/admin/videos')).json()
            assert data['default'] == 1 and data['accounts'][0]['pseudo'] == 'admin' and data['accounts'][0]['limit'] == 1
            for limit in (6, -1, None):
                r = await client.post('/api/admin/videos', json={'account_key': 'admin', 'limit': limit})
                assert r.status_code == 200
                assert sent[-1] == ('/admin/video/limit', {'owner': image_folder('admin'), 'limit': limit})
            assert (await client.post('/api/admin/videos', json={'account_key': 'admin', 'limit': 5000})).status_code == 400
            assert (await client.post('/api/admin/videos', json={'account_key': 'inconnu', 'limit': 2})).status_code == 404
            assert (await client.post('/api/admin/muse/pin', json={'name': 'compte2'})).json()['pinned'] == 'compte2'
            assert sent[-1] == ('/admin/muse/pin', {'nom': 'compte2'})
            assert (await client.post('/api/admin/muse/pin', json={'name': None})).status_code == 200
            assert (await client.post('/api/admin/muse/pin', json={'name': 'a b'})).status_code == 400
    asyncio.run(run())
