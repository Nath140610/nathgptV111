"""Site NathGPT et proxy SSE vers l'API NathGPT V4 (local ou Render + Supabase)."""

from __future__ import annotations

import asyncio
import base64
import binascii
import contextlib
import gzip
import hashlib
import hmac
import json
import logging
import os
import re
import time
import uuid
from collections import OrderedDict, defaultdict, deque
from contextlib import asynccontextmanager
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response, StreamingResponse

from services.nathgpt_client import NathGPTClient, SSEProtocolError, UpstreamStatusError
from services.store import IMAGE_TYPES, SQLiteStore, StoreError, SupabaseStore, hash_password, image_folder, verify_password


SITE_DIR = Path(__file__).resolve().parent
COOKIE_NAME = "nathgpt_backend_sid"
COOKIE_AGE = 60 * 60 * 24 * 30
MAX_BODY_BYTES = 64_000
MAX_CONVERSATION_BYTES = 1_000_000
MAX_PROMPT_CHARS = 12_000
MAX_MESSAGES = 500
CONVERSATION_RE = re.compile(r"^[A-Za-z0-9_-]{8,128}$")
IMAGE_NAME_RE = re.compile(r"^[a-f0-9]{32}\.(png|jpg|webp)$")
VIDEO_NAME_RE = re.compile(r"^[a-f0-9]{32}\.(mp4|webm)$")
VIDEO_TYPES = {"video/mp4": "mp4", "video/webm": "webm"}
MAX_VIDEO_BYTES = 40 * 1024 * 1024
MAX_VIDEO_REFS = 4
JOB_ID_RE = re.compile(r"^[a-f0-9]{32}$")
CRICUT_FILE_RE = re.compile(r"^(sticker_\d{2}\.png|planche_numerotee\.png)$")
MAX_IMAGE_BYTES = 20 * 1024 * 1024
MAX_FILES = 5
MAX_FILE_BYTES = 15 * 1024 * 1024
MAX_FILES_TOTAL_BYTES = 25 * 1024 * 1024
MAX_CHAT_BODY_BYTES = 36 * 1024 * 1024  # fichiers joints en base64 (+33 %)
PURGE_INTERVAL_SECONDS = 60 * 60
MEMORY_IMAGES_BYTES = 150 * 1024 * 1024
HEARTBEAT_SECONDS = 10
GRANT_CHECK_SECONDS = 30
# Compteur d'économies : stocké en tokens (même prix que le site). Une image générée compte 0,050 €.
PRICE_PER_TOKEN_EUR = 0.00000892
IMAGE_COST_EUR = 0.05
IMAGE_TOKENS = round(IMAGE_COST_EUR / PRICE_PER_TOKEN_EUR)
JOB_KEEP_SECONDS = 60 * 60
LOG = logging.getLogger("nathgpt.site")
STATIC_FILES = {
    "": "index.html", "index.html": "index.html", "styles.css": "styles.css",
    "app.js": "app.js", "logo.png": "logo.png", "orbs.bundle.js": "orbs.bundle.js",
    "voice.bundle.js": "voice.bundle.js", "ring.bundle.js": "ring.bundle.js",
    "markdown.bundle.js": "markdown.bundle.js",
    "manifest.webmanifest": "manifest.webmanifest", "sw.js": "sw.js",
    "cricut-bot.bundle.js": "cricut-bot.bundle.js", "motion.js": "motion.js",
    "favicon.svg": "favicon.svg",
}


@dataclass(frozen=True)
class Settings:
    api_url: str = "http://127.0.0.1:18765"
    api_token: str = ""
    database_path: Path = SITE_DIR / "data" / "nathgpt.sqlite3"
    supabase_url: str = ""
    supabase_key: str = ""
    cookie_secure: bool = False
    vapid_public: str = ""
    vapid_private: str = ""
    vapid_subject: str = ""
    model: str = "NGT2"


class ChatJob:
    """Réponse en cours ou terminée, gardée 1 h pour être récupérée après une coupure."""

    def __init__(self, conversation_id: str = ""):
        self.conversation_id = conversation_id
        self.events: list[tuple[str, dict]] = []
        self.answer = ""
        self.images: list[dict] = []
        self.videos: list[dict] = []
        self.done: dict | None = None
        self.error: dict | None = None
        self.finished = False
        self.finished_at = 0.0
        self.task: asyncio.Task | None = None
        self.listeners = 0       # navigateurs qui suivent la réponse en direct
        self.hidden = False      # app passée en arrière-plan (signalé par le navigateur)
        self.cancelled = False   # bouton « Arrêter »
        self.progress: dict | None = None   # dernière étape (vidéo longue) : pour reprendre l'affichage au retour
        self.queue: dict | None = None
        self._changed = asyncio.Event()

    def add(self, kind: str, data: dict) -> None:
        self.events.append((kind, data))
        if kind == "delta":
            self.answer += data.get("text", "")
        elif kind == "replace":
            self.answer = data.get("text", "")
        elif kind == "image":
            self.images.append(data)
        elif kind == "video":
            self.videos.append(data)
        elif kind == "done":
            self.done = data
        elif kind == "error":
            self.error = data
        elif kind == "progress":
            self.progress = data
        elif kind == "queue":
            self.queue = data
        self._changed.set()

    def finish(self) -> None:
        self.finished = True
        self.finished_at = time.monotonic()
        self._changed.set()

    async def wait(self, timeout: float) -> bool:
        try:
            await asyncio.wait_for(self._changed.wait(), timeout)
        except TimeoutError:
            return False
        self._changed.clear()
        return True

    def summary(self) -> dict:
        return {"finished": self.finished, "answer": self.answer, "images": self.images, "videos": self.videos,
                "done": self.done, "error": self.error, "progress": self.progress, "queue": self.queue}


class RateGate:
    """Limites par session, IP et nombre de générations Selenium simultanées."""

    def __init__(self):
        self.lock = asyncio.Lock()
        self.per_session: dict[str, deque[float]] = defaultdict(deque)
        self.per_ip: dict[str, deque[float]] = defaultdict(deque)
        self.active: set[str] = set()
        self.global_active = 0

    async def acquire(self, sid: str, ip: str) -> None:
        async with self.lock:
            now = time.monotonic()
            for bucket in (self.per_session[sid], self.per_ip[ip]):
                while bucket and now - bucket[0] >= 60:
                    bucket.popleft()
            if len(self.per_session[sid]) >= 12 or len(self.per_ip[ip]) >= 30:
                raise HTTPException(429, detail="Trop de demandes. Réessayez dans une minute.", headers={"Retry-After": "60"})
            if sid in self.active or self.global_active >= 40:
                raise HTTPException(429, detail="NathGPT est occupé. Réessayez dans un instant.", headers={"Retry-After": "5"})
            self.per_session[sid].append(now)
            self.per_ip[ip].append(now)
            self.active.add(sid)
            self.global_active += 1

    async def release(self, sid: str) -> None:
        async with self.lock:
            if sid in self.active:
                self.active.remove(sid)
                self.global_active -= 1


class QueueCancelled(Exception):
    """Demande retirée de la file (bouton « Arrêter »)."""


class ChromiumQueue:
    """File d'attente devant l'unique Chromium de la VM : une génération à la fois, dans l'ordre d'arrivée.
    Chaque demande en attente reçoit sa position (« 2 personnes avant toi ») en direct."""

    def __init__(self):
        self.cond = asyncio.Condition()
        self.waiting: list = []
        self.running = None

    def ahead(self, job) -> int:
        return self.waiting.index(job) + (1 if self.running is not None else 0)

    def _event(self, job) -> dict:
        running = self.running
        return {"position": self.ahead(job), "waiting": len(self.waiting),
                "running": getattr(running, "task_kind", "chat") if running is not None else None}

    async def enter(self, job, timeout: float = 1800) -> None:
        async with self.cond:
            self.waiting.append(job)
            self.cond.notify_all()
            last = None
            try:
                async with asyncio.timeout(timeout):
                    while self.running is not None or self.waiting[0] is not job:
                        if job.cancelled:
                            raise QueueCancelled()
                        event = self._event(job)
                        if event != last:
                            job.add("queue", event)
                            last = event
                        await self.cond.wait()
            except BaseException:
                self.waiting.remove(job)
                self.cond.notify_all()
                raise
            self.waiting.pop(0)
            self.running = job
            self.cond.notify_all()
        if last is not None:
            job.add("queue", {"position": 0, "waiting": len(self.waiting), "running": None})  # c'est ton tour

    async def leave(self, job) -> None:
        async with self.cond:
            if self.running is job:
                self.running = None
            elif job in self.waiting:
                self.waiting.remove(job)
            self.cond.notify_all()

    async def wake(self) -> None:
        async with self.cond:
            self.cond.notify_all()

    def snapshot(self) -> dict:
        return {"running": getattr(self.running, "task_kind", None) if self.running is not None else None,
                "waiting": len(self.waiting)}


class AuthGate:
    """Freine la recherche de mots de passe : 10 tentatives par minute et par IP."""

    def __init__(self, limit: int = 10):
        self.limit = limit
        self.attempts: dict[str, deque[float]] = defaultdict(deque)

    def check(self, ip: str) -> None:
        now = time.monotonic()
        bucket = self.attempts[ip]
        while bucket and now - bucket[0] >= 60:
            bucket.popleft()
        if len(bucket) >= self.limit:
            raise HTTPException(429, detail="Trop de tentatives. Réessayez dans une minute.", headers={"Retry-After": "60"})
        bucket.append(now)


async def read_json_body(request: Request, limit: int = MAX_BODY_BYTES) -> dict:
    if not request.headers.get("content-type", "").lower().startswith("application/json"):
        raise HTTPException(415, detail="Envoyez du JSON.")
    try:
        content_length = int(request.headers.get("content-length", "0") or "0")
    except ValueError:
        raise HTTPException(400, detail="Longueur de requête invalide.") from None
    if content_length > limit:
        raise HTTPException(413, detail="Requête trop volumineuse.")
    chunks: list[bytes] = []
    size = 0
    async for chunk in request.stream():
        size += len(chunk)
        if size > limit:
            raise HTTPException(413, detail="Requête trop volumineuse.")
        chunks.append(chunk)
    try:
        payload = json.loads(b"".join(chunks))
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise HTTPException(400, detail="JSON invalide.") from None
    if not isinstance(payload, dict):
        raise HTTPException(400, detail="Objet JSON attendu.")
    return payload


def check_origin(request: Request) -> None:
    # Derrière le proxy de Render, seul l'hôte est fiable (le schéma peut être réécrit).
    origin = request.headers.get("origin")
    if origin and urlsplit(origin).netloc != request.headers.get("host", ""):
        raise HTTPException(403, detail="Origine non autorisée.")


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def encode_sse(event: str, payload: dict) -> bytes:
    return f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False, separators=(',', ':'))}\n\n".encode("utf-8")


def estimate_tokens(text: str) -> int:
    size = len(text.encode("utf-8"))
    return max(1, -(-size // 4)) if size else 0


def decode_image(data: dict) -> tuple[bytes, str] | None:
    """Octets d'une image de l'API, vérifiés par leur signature (PNG, JPEG, WebP)."""
    try:
        raw = base64.b64decode(data.get("base64", ""), validate=True)
    except (binascii.Error, ValueError):
        return None
    if not raw or len(raw) > MAX_IMAGE_BYTES:
        return None
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return raw, "image/png"
    if raw.startswith(b"\xff\xd8\xff"):
        return raw, "image/jpeg"
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return raw, "image/webp"
    return None


def read_files(payload: dict) -> list[dict]:
    """Fichiers joints du navigateur : [{name, type, base64}] vérifiés puis transmis tels quels à l'API."""
    files = payload.get("files")
    if files is None:
        return []
    if not isinstance(files, list) or len(files) > MAX_FILES:
        raise HTTPException(400, detail=f"{MAX_FILES} fichiers maximum par message.")
    checked, total = [], 0
    for item in files:
        if not isinstance(item, dict) or not isinstance(item.get("base64"), str):
            raise HTTPException(400, detail="Fichier joint invalide.")
        try:
            size = len(base64.b64decode(item["base64"], validate=True))
        except (binascii.Error, ValueError):
            raise HTTPException(400, detail="Fichier joint illisible.") from None
        name = item.get("name") if isinstance(item.get("name"), str) and item.get("name").strip() else "fichier"
        if not size:
            raise HTTPException(400, detail=f"« {name[:60]} » est vide.")
        if size > MAX_FILE_BYTES:
            raise HTTPException(413, detail=f"« {name[:60]} » dépasse 15 Mo.")
        total += size
        if total > MAX_FILES_TOTAL_BYTES:
            raise HTTPException(413, detail="Fichiers trop volumineux : 25 Mo maximum au total.")
        mime_type = item.get("type") if isinstance(item.get("type"), str) else ""
        checked.append({"filename": name[:120], "mime_type": mime_type[:100], "base64": item["base64"]})
    return checked


def upstream_error(status: int, code: str | None = None) -> HTTPException:
    if status == 429 and code in ("usage_limit", "video_quota"):
        return HTTPException(429, detail="Tu as atteint ta limite d’utilisation. Ouvre « Utilisation » dans ton profil pour voir quand elle revient.")
    if status in (401, 403):
        return HTTPException(502, detail="Le serveur NathGPT refuse son authentification.")
    if status == 429:
        return HTTPException(429, detail="NathGPT est occupé. Réessayez dans un instant.", headers={"Retry-After": "10"})
    if status == 504:
        return HTTPException(504, detail="NathGPT a mis trop de temps à répondre.")
    return HTTPException(502, detail="NathGPT est momentanément indisponible.")


def read_credentials(payload: dict) -> tuple[str, str, str]:
    pseudo = payload.get("pseudo")
    password = payload.get("password")
    if not isinstance(pseudo, str) or not 3 <= len(pseudo.strip()) <= 24 or any(ord(c) < 32 for c in pseudo):
        raise HTTPException(400, detail="Le pseudo doit contenir entre 3 et 24 caractères.")
    if not isinstance(password, str) or not 8 <= len(password) <= 256:
        raise HTTPException(400, detail="Le mot de passe doit contenir au moins 8 caractères.")
    pseudo = pseudo.strip()
    return pseudo, pseudo.casefold(), password


def settings_from_env() -> Settings:
    return Settings(
        api_url=os.getenv("NATHGPT_API_URL", "http://127.0.0.1:18765"),
        api_token=os.getenv("NATHGPT_API_TOKEN", ""),
        database_path=Path(os.getenv("NATHGPT_DB_PATH", str(SITE_DIR / "data" / "nathgpt.sqlite3"))),
        supabase_url=os.getenv("SUPABASE_URL", ""),
        supabase_key=os.getenv("SUPABASE_SECRET_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY", ""),
        cookie_secure=os.getenv("NATHGPT_COOKIE_SECURE", "").lower() in ("1", "true", "yes") or bool(os.getenv("RENDER")),
        vapid_public=os.getenv("VAPID_PUBLIC_KEY", "").strip(),
        vapid_private=os.getenv("VAPID_PRIVATE_KEY", "").strip(),
        vapid_subject=os.getenv("VAPID_SUBJECT", "").strip(),
        model=os.getenv("NATHGPT_MODEL", "NGT2").strip() or "NGT2",
    )


def create_app(settings: Settings | None = None, *, transport: httpx.AsyncBaseTransport | None = None,
               store_transport: httpx.AsyncBaseTransport | None = None) -> FastAPI:
    settings = settings or settings_from_env()
    if settings.supabase_url and settings.supabase_key:
        store = SupabaseStore(settings.supabase_url, settings.supabase_key, transport=store_transport)
    else:
        store = SQLiteStore(settings.database_path)
    gate = RateGate()
    chromium_queue = ChromiumQueue()
    auth_gate = AuthGate()
    client = NathGPTClient(settings.api_url, settings.api_token, transport=transport, model=settings.model)
    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        # Images générées : gardées 1 jour. Nettoyage au démarrage, puis toutes les heures.
        async def purge_forever():
            while True:
                try:
                    removed = await store.purge_images()
                    if removed:
                        LOG.info("%s image(s) de plus d'un jour supprimée(s)", removed)
                except Exception:
                    LOG.warning("Nettoyage des images impossible", exc_info=True)
                await asyncio.sleep(PURGE_INTERVAL_SECONDS)
        async def grants_forever():
            while True:
                try:
                    await apply_due_grants()
                except Exception:
                    LOG.warning("Application des accès programmés impossible", exc_info=True)
                await asyncio.sleep(GRANT_CHECK_SECONDS)
        tasks = [asyncio.create_task(purge_forever()), asyncio.create_task(grants_forever())]
        try:
            yield
        finally:
            for task in tasks:
                task.cancel()

    app = FastAPI(title="NathGPT", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)
    app.state.store = store
    jobs: dict[tuple[str, str], ChatJob] = {}

    def prune_jobs() -> None:
        limit = time.monotonic() - JOB_KEEP_SECONDS
        for job_key in [k for k, job in jobs.items() if job.finished and job.finished_at < limit]:
            del jobs[job_key]
    # Secours si Supabase Storage refuse l'image : gardée en mémoire (perdue au redémarrage du serveur).
    memory_images: OrderedDict[tuple[str, str], bytes] = OrderedDict()

    def remember_image(key: str, name: str, data: bytes) -> None:
        memory_images[(key, name)] = data
        while sum(len(value) for value in memory_images.values()) > MEMORY_IMAGES_BYTES and len(memory_images) > 1:
            memory_images.popitem(last=False)
    app.state.gate = gate

    @app.exception_handler(StoreError)
    async def store_unavailable(_request: Request, _error: StoreError):
        return JSONResponse({"detail": "La base de données est momentanément indisponible."}, status_code=503)

    seen_url = {"value": os.getenv("RENDER_EXTERNAL_URL", "").rstrip("/")}

    def public_url() -> str:
        """Adresse publique du site (contact VAPID des notifications envoyées hors requête)."""
        return seen_url["value"] or "https://localhost"  # Render fournit RENDER_EXTERNAL_URL

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        if not seen_url["value"] and request.url.scheme == "https":
            seen_url["value"] = str(request.base_url).rstrip("/")
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "same-origin"
        response.headers["X-Frame-Options"] = "DENY"
        if settings.cookie_secure:
            response.headers["Strict-Transport-Security"] = "max-age=31536000"
        return response

    def session_response(payload: dict, request: Request, sid: str) -> JSONResponse:
        response = JSONResponse(payload)
        secure = settings.cookie_secure or request.url.scheme == "https"
        response.set_cookie(COOKIE_NAME, sid, max_age=COOKIE_AGE, httponly=True, secure=secure, samesite="lax", path="/")
        return response

    async def current_account(request: Request) -> dict:
        account = await store.session_account(request.cookies.get(COOKIE_NAME))
        if not account:
            raise HTTPException(401, detail="Session expirée. Reconnectez-vous.")
        return account

    @app.get("/api/health")
    @app.api_route("/health", methods=["GET", "HEAD"])
    async def health():
        return {"status": "ok", "api_configured": bool(client.token), "storage": store.kind, "model": client.model}

    @app.post("/api/auth/signup")
    async def signup(request: Request):
        check_origin(request)
        auth_gate.check(client_ip(request))
        pseudo, key, password = read_credentials(await read_json_body(request, 4096))
        password_hash = await asyncio.to_thread(hash_password, password)
        if not await store.create_account(key, pseudo, password_hash):
            raise HTTPException(409, detail="Ce pseudo est déjà utilisé.")
        sid = await store.create_session(key)
        return session_response({"ok": True, "account": {"key": key, "pseudo": pseudo, "tokens_used": 0, "usage_estimated": False, "is_admin": False, "cricut": False, "tiktok": False}}, request, sid)

    @app.post("/api/auth/login")
    async def login(request: Request):
        check_origin(request)
        auth_gate.check(client_ip(request))
        _pseudo, key, password = read_credentials(await read_json_body(request, 4096))
        saved = await store.get_account(key)
        if not saved or not await asyncio.to_thread(verify_password, saved["password_hash"], password):
            raise HTTPException(401, detail="Pseudo ou mot de passe incorrect.")
        await store.revoke(request.cookies.get(COOKIE_NAME))
        sid = await store.create_session(key)
        account = {"key": saved["key"], "pseudo": saved["pseudo"], "tokens_used": int(saved.get("tokens_used") or 0), "usage_estimated": bool(saved.get("usage_estimated")),
                   "is_admin": await store.is_admin(key), "cricut": await store.is_cricut(key),
                   "tiktok": await store.is_tiktok(key)}
        return session_response({"ok": True, "account": account}, request, sid)

    @app.get("/api/auth/me")
    async def me(request: Request):
        account = await current_account(request)
        return {"ok": True, "account": {**account, "is_admin": await store.is_admin(account["key"]), "cricut": await store.is_cricut(account["key"]),
                                        "tiktok": await store.is_tiktok(account["key"])}}

    @app.post("/api/session/logout")
    async def logout(request: Request):
        check_origin(request)
        await store.revoke(request.cookies.get(COOKIE_NAME))
        response = JSONResponse({"ok": True})
        response.delete_cookie(COOKIE_NAME, path="/")
        return response

    # Administration : réservée aux comptes dont la case is_admin est cochée dans Supabase.
    async def admin_account(request: Request) -> dict:
        account = await current_account(request)
        if not await store.is_admin(account["key"]):
            raise HTTPException(403, detail="Accès réservé aux administrateurs.")
        return account

    async def admin_upstream(method: str, path: str, json_body: dict | None = None) -> httpx.Response:
        try:
            response = await client.admin(method, path, json_body)
        except httpx.HTTPError:
            raise HTTPException(502, detail="La VM NathGPT ne répond pas.") from None
        if response.status_code == 401:
            raise HTTPException(502, detail="Token API refusé par la VM.")
        if response.status_code == 404:
            raise HTTPException(502, detail="API de la VM trop ancienne : relance TOUT_FAIRE_TOUT_SEUL.bat.")
        if response.status_code >= 400:
            try:
                message = response.json()["error"]["message"]
            except (ValueError, KeyError, TypeError):
                message = "La VM NathGPT a renvoyé une erreur."
            raise HTTPException(502, detail=str(message)[:300])
        return response

    @app.get("/api/admin/status")
    async def admin_status(request: Request):
        await admin_account(request)
        site = {"active_generations": gate.global_active}
        try:
            vm = (await admin_upstream("GET", "/admin/status")).json()
        except HTTPException as error:
            return {"ok": True, "online": False, "message": error.detail, **site}
        return {"ok": True, "online": True, "vm": vm, **site}

    @app.get("/api/admin/screenshot")
    async def admin_screenshot(request: Request):
        await admin_account(request)
        response = await admin_upstream("GET", "/admin/screenshot")
        if response.headers.get("content-type", "").split(";")[0] != "image/jpeg" or len(response.content) > MAX_IMAGE_BYTES:
            raise HTTPException(502, detail="Capture d'écran invalide.")
        return Response(response.content, media_type="image/jpeg", headers={"Cache-Control": "no-store"})

    @app.get("/api/admin/logs")
    async def admin_logs(request: Request):
        await admin_account(request)
        lines = (await admin_upstream("GET", "/admin/logs")).json().get("lines") or []
        return {"ok": True, "lines": [str(line)[:2000] for line in lines[-200:]]}

    @app.post("/api/admin/input")
    async def admin_input(request: Request):
        """Contrôle à distance : clic, molette, touche ou texte, vérifiés ici puis par la VM."""
        check_origin(request)
        await admin_account(request)
        payload = await read_json_body(request, 8192)
        allowed = {"action", "x", "y", "button", "double", "steps", "key", "text"}
        if payload.get("action") not in ("click", "scroll", "key", "text") or set(payload) - allowed:
            raise HTTPException(400, detail="Action invalide.")
        await admin_upstream("POST", "/admin/input", payload)
        return {"ok": True}

    @app.post("/api/admin/release")
    async def admin_release(request: Request):
        """Libère l'état « génère une réponse » quand il reste bloqué."""
        check_origin(request)
        account = await admin_account(request)
        result = (await admin_upstream("POST", "/admin/release")).json()
        LOG.warning("Libération de NathGPT demandée par %s (%s)", account["key"], result.get("was"))
        return {"ok": True, "released": result.get("released") is True, "was": result.get("was")}

    @app.get("/api/admin/muse")
    async def admin_muse(request: Request):
        """Quota de chaque compte Muse (modèle NGT2) : % restant, messages, images, limite atteinte."""
        await admin_account(request)
        data = (await admin_upstream("GET", "/admin/muse/quota")).json()
        keep = ("nom", "actif", "valide", "erreur", "messages_jour", "images_jour", "messages_semaine", "images_semaine",
                "messages_total", "images_total", "dernier", "restant_pct", "restant_le", "limite_atteinte", "limite",
                "plan", "reset", "bonus_restant", "bonus_utilise_pct", "epingle", "restant_semaine_pct",
                "bonus_restant_pct", "reset_le", "vitesse_h", "doublon", "pause")
        accounts = [{k: item.get(k) for k in keep} for item in data.get("comptes") or [] if isinstance(item, dict)]
        estimate = data.get("estimation") if isinstance(data.get("estimation"), dict) else None
        return {"ok": True, "model": client.model, "rotation": data.get("rotation"), "pinned": data.get("epingle"),
                "pause_hours": data.get("pause_limite_heures"), "accounts": accounts, "estimate": estimate,
                "read_all_at": data.get("lu_tous_le"), "next": data.get("prochain"), "active": data.get("actif")}

    @app.post("/api/admin/muse/refresh")
    async def admin_muse_refresh(request: Request):
        """Relit la jauge « Usage » de Muse de TOUS les comptes sur la VM (environ 20 s par compte)."""
        check_origin(request)
        await admin_account(request)
        try:
            response = await client.admin("POST", "/admin/muse/quota/refresh", read_timeout=300)
        except httpx.HTTPError:
            raise HTTPException(502, detail="La VM NathGPT ne répond pas.") from None
        if response.status_code == 429:
            raise HTTPException(409, detail="NathGPT répond à quelqu’un : réessaie dans un instant.")
        if response.status_code >= 400:
            raise HTTPException(502, detail="Lecture du quota Muse impossible.")
        body = response.json()
        return {"ok": True, "read": body.get("lu") is True, "accounts_read": [n for n in body.get("lus") or [] if isinstance(n, str)]}

    @app.post("/api/admin/muse/pin")
    async def admin_muse_pin(request: Request):
        """Compte Muse imposé (toutes les demandes passent par lui) ; name=null : alternance automatique."""
        check_origin(request)
        await admin_account(request)
        payload = await read_json_body(request, 1024)
        name = payload.get("name")
        if name is not None and (not isinstance(name, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,32}", name)):
            raise HTTPException(400, detail="Compte invalide.")
        await admin_upstream("POST", "/admin/muse/pin", {"nom": name})
        return {"ok": True, "pinned": name}

    # ----- Compte Tik (staff + comptes avec le rôle tiktok) : connexion par la VM et publications auto -----
    async def tiktok_account(request: Request) -> dict:
        account = await current_account(request)
        if not (await store.is_admin(account["key"]) or await store.is_tiktok(account["key"])):
            raise HTTPException(403, detail="Accès réservé aux comptes Tik.")
        return account

    AUTOPOST_ID = re.compile(r"[a-f0-9]{12}")

    async def tiktok_upstream(method: str, path: str, body: dict | None = None, *, owner: str | None = None,
                              timeout: float = 20) -> dict:
        try:
            response = await client.admin(method, path, body, params={"owner": owner} if owner else None, read_timeout=timeout)
        except httpx.HTTPError:
            raise HTTPException(502, detail="La VM NathGPT ne répond pas.") from None
        try:
            data = response.json()
        except ValueError:
            data = {}
        if response.status_code == 401:
            raise HTTPException(502, detail="Token API refusé par la VM.")
        if response.status_code >= 400:
            message = (data.get("error") or {}).get("message") if isinstance(data, dict) else None
            if response.status_code == 404 and not message:
                message = "API de la VM trop ancienne : relance TOUT_FAIRE_TOUT_SEUL.bat."
            status = response.status_code if response.status_code in (400, 404, 429) else 502
            raise HTTPException(status, detail=str(message or "La VM NathGPT a renvoyé une erreur.")[:300])
        return data if isinstance(data, dict) else {}

    def tiktok_state(data: dict) -> dict:
        return {k: data.get(k) for k in ("statut", "message", "pseudo", "depuis")}

    @app.get("/api/tiktok")
    async def tiktok_status(request: Request):
        account = await tiktok_account(request)
        data = await tiktok_upstream("GET", "/admin/tiktok", owner=image_folder(account["key"]))
        saved = await store.load_secret(account["key"], "tiktok") is not None
        return {"ok": True, **tiktok_state(data), "saved": saved}

    @app.post("/api/tiktok/connect")
    async def tiktok_connect(request: Request):
        """Identifiants chiffrés par la VM (clé gardée là-bas) puis rangés dans Supabase ; jamais en clair ici."""
        check_origin(request)
        account = await tiktok_account(request)
        payload = await read_json_body(request, 2048)
        user, pwd = payload.get("username"), payload.get("password")
        if payload.get("accept_risks") is not True:
            raise HTTPException(400, detail="Coche la case : tu acceptes que TikTok puisse bloquer ou bannir ton compte.")
        if not isinstance(user, str) or not isinstance(pwd, str) or not user.strip() or not pwd or len(user) > 120 or len(pwd) > 200:
            raise HTTPException(400, detail="Identifiant ou mot de passe invalide.")
        sealed = (await tiktok_upstream("POST", "/admin/tiktok/seal", {"username": user.strip(), "password": pwd})).get("sealed")
        if not isinstance(sealed, str):
            raise HTTPException(502, detail="La VM n'a pas chiffré les identifiants.")
        await store.save_secret(account["key"], "tiktok", sealed.encode())
        data = await tiktok_upstream("POST", "/admin/tiktok/login", {"sealed": sealed, "accept_risks": True},
                                     owner=image_folder(account["key"]), timeout=150)
        return {"ok": True, **tiktok_state(data), "saved": True}

    @app.post("/api/tiktok/retry")
    async def tiktok_retry(request: Request):
        check_origin(request)
        account = await tiktok_account(request)
        if (await read_json_body(request, 256)).get("accept_risks") is not True:
            raise HTTPException(400, detail="Coche la case : tu acceptes que TikTok puisse bloquer ou bannir ton compte.")
        sealed = await store.load_secret(account["key"], "tiktok")
        if not sealed:
            raise HTTPException(404, detail="Aucun identifiant TikTok enregistré.")
        data = await tiktok_upstream("POST", "/admin/tiktok/login", {"sealed": sealed.decode(), "accept_risks": True},
                                     owner=image_folder(account["key"]), timeout=150)
        return {"ok": True, **tiktok_state(data), "saved": True}

    @app.post("/api/tiktok/code")
    async def tiktok_code(request: Request):
        check_origin(request)
        account = await tiktok_account(request)
        code = str((await read_json_body(request, 256)).get("code") or "").strip()
        if not re.fullmatch(r"[A-Za-z0-9]{4,8}", code):
            raise HTTPException(400, detail="Code invalide.")
        data = await tiktok_upstream("POST", "/admin/tiktok/code", {"code": code}, owner=image_folder(account["key"]), timeout=90)
        return {"ok": True, **tiktok_state(data), "saved": True}

    @app.post("/api/tiktok/check")
    async def tiktok_check(request: Request):
        check_origin(request)
        account = await tiktok_account(request)
        data = await tiktok_upstream("POST", "/admin/tiktok/check", {}, owner=image_folder(account["key"]), timeout=60)
        return {"ok": True, **tiktok_state(data), "saved": await store.load_secret(account["key"], "tiktok") is not None}

    @app.post("/api/tiktok/logout")
    async def tiktok_logout(request: Request):
        check_origin(request)
        account = await tiktok_account(request)
        data = await tiktok_upstream("POST", "/admin/tiktok/logout", {}, owner=image_folder(account["key"]), timeout=60)
        await store.delete_secret(account["key"], "tiktok")
        return {"ok": True, **tiktok_state(data), "saved": False}

    @app.get("/api/tiktok/autopost")
    async def autopost(request: Request):
        account = await tiktok_account(request)
        data = await tiktok_upstream("GET", "/admin/autopost", owner=image_folder(account["key"]))
        return {"ok": True, "automations": data.get("automations") or [], "running": data.get("running"),
                "usage": data.get("usage") or {}, "tiktok": tiktok_state(data.get("tiktok") or {})}

    @app.post("/api/tiktok/autopost")
    async def autopost_save(request: Request):
        check_origin(request)
        account = await tiktok_account(request)
        payload = await read_json_body(request, 4096)
        body = {k: payload.get(k) for k in ("id", "nom", "theme", "seconds", "heure", "jours", "hashtags", "actif") if k in payload}
        if body.get("id") is not None and not (isinstance(body["id"], str) and AUTOPOST_ID.fullmatch(body["id"])):
            raise HTTPException(400, detail="Automatisation invalide.")
        data = await tiktok_upstream("POST", "/admin/autopost", body, owner=image_folder(account["key"]))
        return {"ok": True, "automation": data.get("automation")}

    @app.delete("/api/tiktok/autopost/{auto_id}")
    async def autopost_delete(auto_id: str, request: Request):
        check_origin(request)
        account = await tiktok_account(request)
        if not AUTOPOST_ID.fullmatch(auto_id):
            raise HTTPException(400, detail="Automatisation invalide.")
        await tiktok_upstream("DELETE", f"/admin/autopost/{auto_id}", owner=image_folder(account["key"]))
        return {"ok": True}

    @app.post("/api/tiktok/autopost/{auto_id}/run")
    async def autopost_run(auto_id: str, request: Request):
        check_origin(request)
        account = await tiktok_account(request)
        if not AUTOPOST_ID.fullmatch(auto_id):
            raise HTTPException(400, detail="Automatisation invalide.")
        await tiktok_upstream("POST", f"/admin/autopost/{auto_id}/run", {}, owner=image_folder(account["key"]))
        return {"ok": True}

    @app.post("/api/admin/muse/{name}/pause")
    async def admin_muse_pause(name: str, request: Request):
        """Compte Muse mis de côté (plus jamais utilisé) ou remis dans l'alternance."""
        check_origin(request)
        await admin_account(request)
        pause = (await read_json_body(request, 256)).get("pause")
        if not re.fullmatch(r"[A-Za-z0-9_-]{1,32}", name) or not isinstance(pause, bool):
            raise HTTPException(400, detail="Réglage invalide.")
        await admin_upstream("POST", f"/admin/muse/{name}/pause", {"pause": pause})
        return {"ok": True, "pause": pause}

    @app.post("/api/admin/muse/{name}/reset")
    async def admin_muse_reset(name: str, request: Request):
        check_origin(request)
        await admin_account(request)
        if not re.fullmatch(r"[A-Za-z0-9_-]{1,32}", name):
            raise HTTPException(400, detail="Compte invalide.")
        await admin_upstream("POST", f"/admin/muse/quota/{name}/reset")
        return {"ok": True}

    @app.post("/api/admin/restart")
    async def admin_restart(request: Request):
        check_origin(request)
        account = await admin_account(request)
        await admin_upstream("POST", "/admin/restart")
        LOG.warning("Relance de NathGPT demandée par %s", account["key"])
        return {"ok": True}

    async def charge_images(account_key: str, count: int) -> int | None:
        """Ajoute 0,050 € par image générée au compteur ; renvoie le nouveau total (en tokens)."""
        if count <= 0:
            return None
        try:
            return await store.add_usage(account_key, IMAGE_TOKENS * count, False)
        except StoreError:
            return None

    # ----- Images générées : stockées sur la VM (supprimées par elle après 4 h) -----
    async def vm_save_image(account_key: str, name: str, data: bytes, meta: dict | None = None) -> None:
        path = f"/storage/images/{image_folder(account_key)}/{name}"
        # Demande + conversation, pour la galerie « Mes créations » (en-tête base64, sans accents cassés).
        headers = {"X-Media-Meta": base64.urlsafe_b64encode(json.dumps(meta, ensure_ascii=False).encode()[:2500]).decode().rstrip("=")} if meta else None
        try:
            response = await client.admin("PUT", path, content=data, read_timeout=60, headers=headers)
        except httpx.HTTPError as error:
            raise StoreError("VM injoignable") from error
        if response.status_code != 200:
            raise StoreError(f"VM : stockage refusé (HTTP {response.status_code})")

    async def vm_load_image(account_key: str, name: str) -> bytes | None:
        try:
            response = await client.admin("GET", f"/storage/images/{image_folder(account_key)}/{name}", read_timeout=60)
        except httpx.HTTPError:
            return None
        return response.content if response.status_code == 200 else None

    # ----- Notifications push (VAPID) -----
    PUSH_FIELD_RE = re.compile(r"^[A-Za-z0-9_=-]{1,200}$")

    async def send_push(account_key: str, payload: dict, subject: str) -> int:
        """Envoie une notification à tous les appareils abonnés du compte. Renvoie le nombre d'envois réussis."""
        if not (settings.vapid_public and settings.vapid_private):
            return 0
        try:
            from pywebpush import WebPushException, webpush
        except ImportError:
            LOG.warning("pywebpush absent : notification push non envoyée")
            return 0
        sent = 0
        for sub in await store.list_push_subscriptions(account_key):
            info = {"endpoint": sub["endpoint"], "keys": {"p256dh": sub["p256dh"], "auth": sub["auth"]}}
            try:
                await asyncio.to_thread(webpush, subscription_info=info, data=json.dumps(payload),
                                        vapid_private_key=settings.vapid_private,
                                        vapid_claims={"sub": settings.vapid_subject or subject}, ttl=86400)
                sent += 1
            except WebPushException as error:
                status = getattr(error.response, "status_code", None)
                if status in (404, 410):  # appareil désabonné
                    with contextlib.suppress(StoreError):
                        await store.delete_push_subscription(sub["endpoint"])
                else:
                    LOG.warning("Notification push refusée (%s)", status)
            except Exception:
                LOG.warning("Notification push impossible", exc_info=True)
        return sent

    @app.get("/api/push/key")
    async def push_key():
        return {"key": settings.vapid_public or None}

    @app.post("/api/push/subscribe")
    async def push_subscribe(request: Request):
        check_origin(request)
        account = await current_account(request)
        payload = await read_json_body(request, 4096)
        endpoint = payload.get("endpoint")
        keys = payload.get("keys") if isinstance(payload.get("keys"), dict) else {}
        p256dh, auth = keys.get("p256dh"), keys.get("auth")
        if not isinstance(endpoint, str) or not endpoint.startswith("https://") or len(endpoint) > 1000:
            raise HTTPException(400, detail="Abonnement invalide.")
        if not all(isinstance(value, str) and PUSH_FIELD_RE.fullmatch(value) for value in (p256dh, auth)):
            raise HTTPException(400, detail="Abonnement invalide.")
        await store.save_push_subscription(account["key"], endpoint, p256dh, auth)
        return {"ok": True}

    # ----- Mode Cricut (comptes dont la case cricut est cochée) -----
    notified_jobs: set[str] = set()

    async def cricut_account(request: Request) -> dict:
        account = await current_account(request)
        if not await store.is_cricut(account["key"]):
            raise HTTPException(403, detail="Le mode Cricut n'est pas activé pour ce compte.")
        return account

    async def cricut_vm(method: str, path: str, account: dict, *, json_body: dict | None = None, read_timeout: float = 30,
                        params: dict | None = None) -> httpx.Response:
        try:
            response = await client.admin(method, path, json_body, params={"owner": account["key"], **(params or {})}, read_timeout=read_timeout)
        except httpx.HTTPError:
            raise HTTPException(502, detail="La VM NathGPT ne répond pas.") from None
        if response.status_code < 400:
            return response
        try:
            message = response.json()["error"]["message"]
        except (ValueError, KeyError, TypeError):
            message = ""
        if response.status_code == 404:
            raise HTTPException(404, detail="Planche introuvable (peut-être déjà supprimée).")
        if response.status_code in (400, 409):
            raise HTTPException(response.status_code, detail=message or "Demande refusée par la VM.")
        if response.status_code == 401:
            raise HTTPException(502, detail="Token API refusé par la VM.")
        raise HTTPException(502, detail="La VM NathGPT a renvoyé une erreur.")

    def check_job_id(job_id: str) -> None:
        if not JOB_ID_RE.fullmatch(job_id):
            raise HTTPException(404, detail="Planche introuvable.")

    @app.get("/api/cricut/jobs")
    async def cricut_list(request: Request):
        account = await cricut_account(request)
        return (await cricut_vm("GET", "/cricut/jobs", account)).json()

    @app.post("/api/cricut/jobs")
    async def cricut_create(request: Request):
        check_origin(request)
        account = await cricut_account(request)
        payload = await read_json_body(request, MAX_CHAT_BODY_BYTES)
        image, mime_type = payload.get("image"), payload.get("type")
        if not isinstance(image, str) or mime_type not in ("image/png", "image/jpeg", "image/webp"):
            raise HTTPException(400, detail="Envoie une image PNG, JPEG ou WebP.")
        name = payload.get("name") if isinstance(payload.get("name"), str) else "planche"
        body = {"owner": account["key"], "image": image, "mime_type": mime_type, "filename": name[:120],
                "callback_url": str(request.base_url).rstrip("/") + "/api/cricut/callback"}
        return (await cricut_vm("POST", "/cricut/jobs", account, json_body=body, read_timeout=60)).json()

    @app.get("/api/cricut/jobs/{job_id}")
    async def cricut_get(job_id: str, request: Request):
        account = await cricut_account(request)
        check_job_id(job_id)
        return (await cricut_vm("GET", f"/cricut/jobs/{job_id}", account)).json()

    @app.delete("/api/cricut/jobs/{job_id}")
    async def cricut_remove(job_id: str, request: Request):
        check_origin(request)
        account = await cricut_account(request)
        check_job_id(job_id)
        return (await cricut_vm("DELETE", f"/cricut/jobs/{job_id}", account)).json()

    @app.get("/api/cricut/jobs/{job_id}/files/{name}")
    async def cricut_file(job_id: str, name: str, request: Request, download: int = 0):
        account = await cricut_account(request)
        check_job_id(job_id)
        if not CRICUT_FILE_RE.fullmatch(name):
            raise HTTPException(404, detail="Fichier introuvable.")
        response = await cricut_vm("GET", f"/cricut/jobs/{job_id}/files/{name}", account, read_timeout=60,
                                   params={"download": "1"} if download == 1 else None)
        headers = {"Cache-Control": "no-store"}
        if download == 1:
            headers["Content-Disposition"] = f'attachment; filename="{name}"'
        return Response(response.content, media_type="image/png", headers=headers)

    @app.get("/api/cricut/jobs/{job_id}/zip")
    async def cricut_zip(job_id: str, request: Request):
        account = await cricut_account(request)
        check_job_id(job_id)
        response = await cricut_vm("GET", f"/cricut/jobs/{job_id}/zip", account, read_timeout=120)
        return Response(response.content, media_type="application/zip",
                        headers={"Cache-Control": "no-store", "Content-Disposition": 'attachment; filename="stickers-cricut.zip"'})

    @app.post("/api/cricut/callback")
    async def cricut_callback(request: Request):
        """Appelé par la VM à chaque étape : garde Render éveillé et notifie l'utilisateur à la fin."""
        supplied = request.headers.get("authorization", "")
        if not client.token or not hmac.compare_digest(supplied, f"Bearer {client.token}"):
            raise HTTPException(401)
        job = await read_json_body(request, 16_384)
        job_id, owner, phase = job.get("id"), job.get("owner"), job.get("phase")
        if not isinstance(job_id, str) or not JOB_ID_RE.fullmatch(job_id) or not isinstance(owner, str):
            raise HTTPException(400)
        if phase in ("finished", "error") and job_id not in notified_jobs:
            notified_jobs.add(job_id)
            # Chaque image générée (planche numérotée + stickers) compte 0,050 €.
            await charge_images(owner, int(bool(job.get("numbered"))) + int(job.get("completed") or 0))
            if phase == "finished":
                count = int(job.get("completed") or 0)
                payload = {"title": "Tes stickers sont prêts ✂️", "body": f"Cricutastrophe a découpé {count} sticker{'s' if count > 1 else ''}. Télécharge-les vite : ils sont supprimés 10 min après.", "view": "cricut", "tag": f"cricut-{job_id}"}
            else:
                payload = {"title": "Cricutastrophe s'est arrêté", "body": str(job.get("error") or "La planche n'a pas pu être traitée.")[:160], "view": "cricut", "tag": f"cricut-{job_id}"}
            await send_push(owner, payload, str(request.base_url).rstrip("/"))
        return {"ok": True}

    # ----- Rôles : un admin donne un accès tout de suite ou le programme (date et heure) -----
    ROLE_LABELS = {"cricut": "l’accès Cricut", "is_admin": "l’accès Administration", "tiktok": "le compte Tik"}
    ROLE_VIEWS = {"cricut": "cricut", "is_admin": "admin", "tiktok": "tiktok"}
    last_grant_check = 0.0

    async def apply_due_grants() -> int:
        """Applique les accès arrivés à échéance et prévient chaque personne (notification push)."""
        nonlocal last_grant_check
        last_grant_check = time.monotonic()
        applied = 0
        for grant in await store.claim_due_grants(time.time()):
            if not await store.set_role(grant["account_key"], grant["role"], True):
                continue
            applied += 1
            LOG.info("Accès %s donné à %s", grant["role"], grant["account_key"])
            label = ROLE_LABELS[grant["role"]]
            await send_push(grant["account_key"], {
                "title": "Nouvel accès 🎉", "body": f"Tu viens de recevoir {label} ! Ouvre le menu de ton profil pour l’essayer.",
                "view": ROLE_VIEWS[grant["role"]], "tag": f"role-{grant['id']}",
            }, public_url())
        return applied

    async def maybe_apply_grants() -> None:
        # Render gratuit peut dormir : chaque visite rattrape aussi les accès programmés en retard.
        if time.monotonic() - last_grant_check > 15:
            with contextlib.suppress(StoreError):
                await apply_due_grants()

    def parse_role(value) -> str:
        if value not in ROLE_LABELS:
            raise HTTPException(400, detail="Rôle inconnu.")
        return value

    @app.get("/api/admin/accounts")
    async def admin_accounts(request: Request):
        await admin_account(request)
        return {"ok": True, "accounts": await store.list_accounts()}

    @app.get("/api/admin/grants")
    async def admin_grants(request: Request):
        await admin_account(request)
        grants = await store.list_pending_grants()
        return {"ok": True, "grants": [{**g, "grant_at": int(g["grant_at"] * 1000)} for g in grants]}

    @app.post("/api/admin/grants")
    async def admin_grant(request: Request):
        """Donne un rôle maintenant (grant_at absent) ou le programme (grant_at en millisecondes)."""
        check_origin(request)
        admin = await admin_account(request)
        payload = await read_json_body(request, 2048)
        role, key = parse_role(payload.get("role")), payload.get("account_key")
        if not isinstance(key, str) or not await store.get_account(key):
            raise HTTPException(404, detail="Compte introuvable.")
        when = payload.get("grant_at")
        now = time.time()
        if when is None:
            grant_at = now
        elif isinstance(when, (int, float)) and not isinstance(when, bool):
            grant_at = when / 1000
            if grant_at < now - 60:
                raise HTTPException(400, detail="Choisis une date dans le futur.")
            if grant_at > now + 366 * 86400:
                raise HTTPException(400, detail="Un an maximum.")
        else:
            raise HTTPException(400, detail="Date invalide.")
        grant = await store.create_grant(key, role, grant_at, admin["key"])
        applied = await apply_due_grants() if grant_at <= now + 1 else 0
        return {"ok": True, "applied": bool(applied), "grant": {**grant, "grant_at": int(grant["grant_at"] * 1000)}}

    @app.delete("/api/admin/grants/{grant_id}")
    async def admin_cancel_grant(grant_id: int, request: Request):
        check_origin(request)
        await admin_account(request)
        if not await store.cancel_grant(grant_id):
            raise HTTPException(404, detail="Programmation introuvable (déjà appliquée ?).")
        return {"ok": True}

    @app.post("/api/admin/roles/revoke")
    async def admin_revoke(request: Request):
        check_origin(request)
        admin = await admin_account(request)
        payload = await read_json_body(request, 2048)
        role, key = parse_role(payload.get("role")), payload.get("account_key")
        if role == "is_admin" and key == admin["key"]:
            raise HTTPException(400, detail="Tu ne peux pas retirer ton propre accès admin.")
        if not isinstance(key, str) or not await store.set_role(key, role, False):
            raise HTTPException(404, detail="Compte introuvable.")
        return {"ok": True}

    @app.get("/api/notices")
    async def notices(request: Request):
        """Accès reçus pas encore vus : affichés en bannière dans l'app (si la notification est passée inaperçue)."""
        account = await current_account(request)
        await maybe_apply_grants()
        items = await store.list_notices(account["key"])
        return {"ok": True, "notices": [{"id": n["id"], "role": n["role"], "label": ROLE_LABELS.get(n["role"], n["role"])} for n in items]}

    @app.post("/api/notices/{notice_id}/seen")
    async def notice_seen(notice_id: int, request: Request):
        check_origin(request)
        account = await current_account(request)
        await store.mark_notice_seen(account["key"], notice_id)
        return {"ok": True}

    # ----- Vidéos longues ratées : récupérées chez Muse, remises dans la conversation, + un ticket -----
    rescuing: set[str] = set()
    RESCUE_SKIP = re.compile(r"arrêt|retir|limite|pas assez|il te reste|quota|invalide|durée", re.I)

    def rescue_candidates(conversations: list[dict]) -> list[tuple[str, str, int]]:
        found = []
        for conv in conversations:
            for message in conv.get("messages") or []:
                if (isinstance(message, dict) and message.get("role") == "assistant" and message.get("task") == "video"
                        and message.get("seconds") in (20, 30, 40, 50, 60) and message.get("error")
                        and not message.get("videos") and not message.get("rescue")
                        and not RESCUE_SKIP.search(str(message.get("error")))
                        and isinstance(message.get("id"), str) and CONVERSATION_RE.fullmatch(message["id"])):
                    found.append((conv["id"], message["id"], int(message["seconds"])))
        return found

    async def rescue_video(account_key: str, conversation_id: str, message_id: str, seconds: int, subject: str) -> None:
        tag = f"{conversation_id}/{message_id}"
        if tag in rescuing:
            return
        rescuing.add(tag)
        try:
            body = {"conversation_id": conversation_id, "message_id": message_id, "seconds": seconds,
                    "owner": image_folder(account_key)}
            data = None
            for _ in range(120):   # Chromium occupé : on réessaie pendant ~30 min
                response = await client.admin("POST", "/admin/rescue", body, read_timeout=900)
                if response.status_code == 429:
                    await asyncio.sleep(15)
                    continue
                data = response.json() if response.status_code == 200 else None
                break
            if not isinstance(data, dict) or not data.get("ok"):
                return
            meta = {"prompt": "Vidéo récupérée", "conversation_id": conversation_id}
            videos = []
            for video in data.get("videos") or []:
                try:
                    raw = base64.b64decode(video.get("base64", ""), validate=True)
                except (binascii.Error, ValueError):
                    continue
                kind = "mp4" if raw[4:8] == b"ftyp" else ("webm" if raw[:4] == b"\x1aE\xdf\xa3" else None)
                if not kind or len(raw) > MAX_VIDEO_BYTES:
                    continue
                name = f"{uuid.uuid4().hex}.{kind}"
                try:
                    await vm_save_image(account_key, name, raw, meta)
                except StoreError:
                    continue
                videos.append({"url": f"/api/videos/{name}", "filename": str(video.get("filename") or name)})
            for conv in await store.list_conversations(account_key):
                if conv.get("id") != conversation_id:
                    continue
                messages = conv.get("messages") or []
                for message in messages:
                    if isinstance(message, dict) and message.get("id") == message_id:
                        message["rescue"] = "done" if videos else "ticket"
                        message["videos"] = videos
                        message["content"] = str(data.get("text") or "")
                        message.pop("error", None)
                now = int(time.time() * 1000)
                await store.save_conversation(account_key, conversation_id, conv.get("title") or "Conversation",
                                              messages, conv.get("created_at") or now, now)
            title = "Ta vidéo a été récupérée" if videos else "Un ticket vidéo pour toi"
            with contextlib.suppress(Exception):
                await send_push(account_key, {"title": title, "body": str(data.get("text") or "")[:140],
                                              "chatId": conversation_id, "tag": f"rescue-{message_id}"}, subject)
        except Exception:
            LOG.exception("Récupération de vidéo impossible")
        finally:
            rescuing.discard(tag)

    @app.get("/api/conversations")
    async def list_conversations(request: Request):
        account = await current_account(request)
        conversations = await store.list_conversations(account["key"])
        subject = str(request.base_url).rstrip("/")
        for conversation_id, message_id, seconds in rescue_candidates(conversations)[:3]:
            asyncio.create_task(rescue_video(account["key"], conversation_id, message_id, seconds, subject))
        return {"conversations": conversations}

    @app.put("/api/conversations/{conversation_id}")
    async def save_conversation(conversation_id: str, request: Request):
        check_origin(request)
        account = await current_account(request)
        if not CONVERSATION_RE.fullmatch(conversation_id):
            raise HTTPException(400, detail="Identifiant de conversation invalide.")
        payload = await read_json_body(request, MAX_CONVERSATION_BYTES)
        title, messages = payload.get("title"), payload.get("messages")
        created_at, updated_at = payload.get("created_at"), payload.get("updated_at")
        if not isinstance(title, str) or not isinstance(messages, list) or len(messages) > MAX_MESSAGES or not all(isinstance(m, dict) for m in messages):
            raise HTTPException(400, detail="Conversation invalide.")
        now = int(time.time() * 1000)
        created_at = created_at if isinstance(created_at, int) and not isinstance(created_at, bool) and created_at > 0 else now
        updated_at = updated_at if isinstance(updated_at, int) and not isinstance(updated_at, bool) and updated_at > 0 else now
        if not await store.save_conversation(account["key"], conversation_id, title[:120], messages, created_at, updated_at):
            raise HTTPException(403, detail="Cette conversation appartient à un autre compte.")
        return {"ok": True}

    @app.delete("/api/conversations/{conversation_id}")
    async def delete_conversation(conversation_id: str, request: Request):
        check_origin(request)
        account = await current_account(request)
        if CONVERSATION_RE.fullmatch(conversation_id):
            await store.delete_conversation(account["key"], conversation_id)
        return {"ok": True}

    @app.get("/api/images/{name}")
    async def image(name: str, request: Request):
        account = await current_account(request)
        match = IMAGE_NAME_RE.fullmatch(name)
        if not match:
            raise HTTPException(404)
        data = memory_images.get((account["key"], name))
        if data is None:
            data = await vm_load_image(account["key"], name)
        if data is None:  # anciennes images enregistrées dans Supabase
            data = await store.load_image(account["key"], name)
        if data is None:
            raise HTTPException(404)
        media_type = {v: k for k, v in IMAGE_TYPES.items()}[match.group(1)]
        return Response(data, media_type=media_type, headers={"Cache-Control": "private, max-age=14400"})

    # ----- Mode maintenance : les envois sont coupés (le staff peut toujours tester) -----
    maintenance_cache = {"at": 0.0, "state": {"on": False, "message": ""}}

    async def maintenance_state(force: bool = False) -> dict:
        if force or time.monotonic() - maintenance_cache["at"] > 10:
            try:
                response = await client.admin("GET", "/maintenance", read_timeout=5)
                if response.status_code == 200:
                    data = response.json()
                    maintenance_cache["state"] = {"on": data.get("on") is True, "message": str(data.get("message") or "")[:300]}
                    maintenance_cache["at"] = time.monotonic()
            except (httpx.HTTPError, ValueError):
                pass   # VM injoignable : on garde le dernier état connu
        return maintenance_cache["state"]

    @app.get("/api/maintenance")
    async def maintenance_route(request: Request):
        await current_account(request)
        return {"ok": True, **await maintenance_state()}

    @app.post("/api/admin/maintenance")
    async def admin_maintenance(request: Request):
        check_origin(request)
        await admin_account(request)
        payload = await read_json_body(request, 2048)
        on, message = payload.get("on"), payload.get("message")
        if not isinstance(on, bool) or (message is not None and (not isinstance(message, str) or len(message) > 300)):
            raise HTTPException(400, detail="Réglage de maintenance invalide.")
        body = {"on": on, **({"message": message} if message is not None else {})}
        await admin_upstream("POST", "/admin/maintenance", body)
        return {"ok": True, **await maintenance_state(force=True)}

    @app.post("/api/chat")
    async def chat(request: Request):
        check_origin(request)
        sid = request.cookies.get(COOKIE_NAME)
        account = await current_account(request)
        maintenance = await maintenance_state()
        if maintenance["on"] and not await store.is_admin(account["key"]):
            raise HTTPException(503, detail=maintenance["message"] or "NathGPT est en maintenance.")
        payload = await read_json_body(request, MAX_CHAT_BODY_BYTES)
        prompt = payload.get("prompt")
        conversation_id = payload.get("conversation_id")
        if not isinstance(prompt, str) or not prompt.strip():
            raise HTTPException(400, detail="Message vide.")
        prompt = prompt.strip()
        if len(prompt) > MAX_PROMPT_CHARS:
            raise HTTPException(413, detail="Message trop long.")
        if not isinstance(conversation_id, str) or not CONVERSATION_RE.fullmatch(conversation_id):
            raise HTTPException(400, detail="Identifiant de conversation invalide.")
        if payload.get("stream") is not True:
            raise HTTPException(400, detail="Le streaming est obligatoire.")
        if not await store.claim_conversation(account["key"], conversation_id):
            raise HTTPException(403, detail="Cette conversation appartient à un autre compte.")
        files = read_files(payload)
        # Modification d'une image générée : l'image d'origine est jointe pour Muse.
        edit_image = payload.get("edit_image")
        if edit_image is not None:
            match = re.fullmatch(r"/api/images/([a-f0-9]{32}\.(png|jpg|webp))", edit_image) if isinstance(edit_image, str) else None
            if not match:
                raise HTTPException(400, detail="Image à modifier invalide.")
            name = match.group(1)
            data = memory_images.get((account["key"], name)) or await vm_load_image(account["key"], name)
            if data is None:
                raise HTTPException(410, detail="Cette image a expiré (gardée 4 h) : génère-la à nouveau.")
            mime = {"png": "image/png", "jpg": "image/jpeg", "webp": "image/webp"}[match.group(2)]
            files = [*files, {"filename": f"image_a_modifier.{match.group(2)}", "mime_type": mime,
                              "base64": base64.b64encode(data).decode("ascii")}][:MAX_FILES]
        request_id = payload.get("request_id")
        if request_id is None:
            request_id = uuid.uuid4().hex
        if not isinstance(request_id, str) or not CONVERSATION_RE.fullmatch(request_id):
            raise HTTPException(400, detail="Identifiant de requête invalide.")
        if not client.token:
            raise HTTPException(503, detail="NathGPT API n'est pas configurée sur ce serveur.")
        prune_jobs()
        video_task = payload.get("mode") == "Video"
        seconds = payload.get("video_seconds", 10)
        if video_task:
            # Jusqu'à 4 images de référence (photos, dessins…) : la limite de Muse.
            if len(files) > MAX_VIDEO_REFS or any(not str(item.get("mime_type", "")).startswith("image/") for item in files):
                raise HTTPException(400, detail=f"En mode vidéo, joins jusqu'à {MAX_VIDEO_REFS} images de référence.")
            if seconds not in (10, 20, 30, 40, 50, 60) or isinstance(seconds, bool):
                raise HTTPException(400, detail="Durée de vidéo invalide : de 10 à 60 secondes, par tranche de 10.")
        else:
            seconds = 10
        usage_kind = "video" if video_task else ("image" if payload.get("mode") == "Image" or edit_image is not None else "chat")
        # Vidéo : 1 par tranche de 10 s (40 s = 4 vidéos).
        blocked = usage_block_message(await nest_usage(account["key"]), usage_kind, seconds // 10 if video_task else 1)
        if blocked:
            raise HTTPException(429, detail=blocked)
        await gate.acquire(sid, client_ip(request))

        async def record_usage(answer: str, done: dict) -> dict:
            """Compteur d'économies côté serveur : tokens annoncés, sinon estimés."""
            exact = done.get("total_tokens")
            tokens = exact if isinstance(exact, int) else estimate_tokens(prompt) + estimate_tokens(answer)
            try:
                total = await store.add_usage(account["key"], tokens, not isinstance(exact, int))
            except StoreError:
                return done
            if total is None:
                return done
            return {**done, "account_tokens_used": total, "usage_estimated": account["usage_estimated"] or not isinstance(exact, int)}

        media_meta = {"prompt": prompt[:500], "conversation_id": conversation_id}

        async def store_image(data: dict) -> dict | None:
            """Enregistre l'image sur la VM (4 h) et renvoie un lien court au navigateur."""
            decoded = decode_image(data)
            if not decoded:
                return None
            raw, mime_type = decoded
            name = f"{uuid.uuid4().hex}.{IMAGE_TYPES[mime_type]}"
            try:
                await vm_save_image(account["key"], name, raw, media_meta)
            except StoreError as error:
                LOG.error("Image non enregistrée dans le stockage (%s) : gardée en mémoire", error)
                remember_image(account["key"], name, raw)
            return {"url": f"/api/images/{name}", "mime_type": mime_type, "filename": data.get("filename") or name}

        async def store_video(data: dict) -> dict | None:
            """Enregistre la vidéo sur la VM (1 h seulement) et renvoie un lien court."""
            try:
                raw = base64.b64decode(data.get("base64", ""), validate=True)
            except (binascii.Error, ValueError):
                return None
            if not raw or len(raw) > MAX_VIDEO_BYTES:
                return None
            if raw[4:8] == b"ftyp":
                mime_type = "video/mp4"
            elif raw[:4] == b"\x1aE\xdf\xa3":
                mime_type = "video/webm"
            else:
                return None
            name = f"{uuid.uuid4().hex}.{VIDEO_TYPES[mime_type]}"
            try:
                await vm_save_image(account["key"], name, raw, media_meta)
            except StoreError as error:
                LOG.error("Vidéo non enregistrée sur la VM (%s)", error)
                return None
            return {"url": f"/api/videos/{name}", "mime_type": mime_type, "filename": data.get("filename") or name}

        job = ChatJob(conversation_id)
        job.task_kind = "video" if video_task else usage_kind
        jobs[(account["key"], request_id)] = job
        push_subject = str(request.base_url).rstrip("/")

        async def notify_done():
            """Notification push à la fin si personne ne regarde (iPhone en veille, app en arrière-plan…)."""
            if job.cancelled or (job.listeners and not job.hidden):
                return
            if job.error:
                title, body = "NathGPT", str(job.error.get("message") or "La réponse a échoué.")
            elif job.videos:
                title, body = "Ta vidéo est prête", prompt
            elif job.images:
                title, body = "Ton image est prête", prompt
            else:
                title, body = "Réponse de NathGPT", re.sub(r"\s+", " ", job.answer).strip() or prompt
            with contextlib.suppress(Exception):
                await send_push(account["key"], {"title": title, "body": body[:140], "chatId": conversation_id,
                                                 "tag": f"reply-{conversation_id}"}, push_subject)

        async def save_unwatched():
            """App fermée pendant la génération : la réponse finie est écrite dans la conversation enregistrée,
            pour la retrouver au retour (même plus d'une heure après, ou sur un autre appareil)."""
            if job.cancelled or job.listeners:
                return
            try:
                for conv in await store.list_conversations(account["key"]):
                    if conv.get("id") != conversation_id:
                        continue
                    messages = conv.get("messages") or []
                    hit = False
                    for message in messages:
                        if not (isinstance(message, dict) and message.get("id") == request_id and message.get("state") == "streaming"):
                            continue
                        message.update(content=job.answer, state="done")
                        if job.images:
                            message["images"] = [{"url": i.get("url", ""), "filename": i.get("filename", "")} for i in job.images]
                        if job.videos:
                            message["videos"] = [{"url": v.get("url", ""), "filename": v.get("filename", "")} for v in job.videos]
                        if job.error:
                            message["error"] = str(job.error.get("message") or "La réponse a échoué.")
                        elif getattr(job, "task_kind", "") == "video" and not job.videos:
                            message["error"] = "Muse a répondu sans vidéo. Elle n’a pas été comptée : réessaie."
                        elif not (job.answer.strip() or job.images or job.videos):
                            message["error"] = "NathGPT a renvoyé une réponse vide."
                        for key in ("queue", "progress", "preview"):
                            message.pop(key, None)
                        hit = True
                    if hit:
                        now = int(time.time() * 1000)
                        await store.save_conversation(account["key"], conversation_id, conv.get("title") or "Conversation",
                                                      messages, conv.get("created_at") or now, now)
            except Exception:
                LOG.exception("Réponse finie non enregistrée dans la conversation")

        async def produce():
            """Lit la réponse de l'API jusqu'au bout, même si le navigateur se déconnecte (iPhone en veille…)."""
            answer = ""
            image_total = None

            async def finish_usage(done: dict) -> dict:
                if answer.strip():
                    return await record_usage(answer, done)
                if image_total is not None:  # réponse image seule : le total inclut déjà les images
                    return {**done, "account_tokens_used": image_total, "usage_estimated": account["usage_estimated"]}
                return done

            http_client = upstream = None
            try:
                await chromium_queue.enter(job)
                # La VM peut encore être prise par autre chose (planche Cricut…) : on patiente au lieu d'échouer.
                waited = 0
                while True:
                    try:
                        http_client, upstream = await client.open_stream(
                            prompt, conversation_id, image=payload.get("mode") == "Image", files=files,
                            owner=image_folder(account["key"]), video=video_task, video_seconds=seconds)
                        break
                    except UpstreamStatusError as error:
                        if error.status_code == 429 and error.code == "busy" and waited < 900 and not job.cancelled:
                            if not waited:
                                job.add("queue", {"position": 0, "waiting": 0, "running": "other", "busy": True})
                            await asyncio.sleep(5)
                            waited += 5
                            continue
                        job.add("error", {"code": error.code or "upstream_error",
                                          "message": upstream_error(error.status_code, error.code).detail})
                        return
                if waited:
                    job.add("queue", {"position": 0, "waiting": 0, "running": None})
                async with asyncio.timeout((720 if seconds == 10 else 300 + 330 * (seconds // 10)) if video_task else 360):
                    async for kind, data in client.events(upstream):
                        if kind == "delta":
                            answer += data.get("text", "")
                        elif kind == "replace":
                            answer = data.get("text", "")
                        elif kind == "image":
                            data = await store_image(data)
                            if data is None:
                                job.add("error", {"code": "image_error", "message": "L’image reçue est invalide."})
                                return
                            image_total = await charge_images(account["key"], 1) or image_total
                        elif kind == "video":
                            data = await store_video(data)
                            if data is None:
                                job.add("error", {"code": "video_error", "message": "La vidéo reçue est invalide."})
                                return
                        elif kind == "done":
                            data = await finish_usage(data)
                        job.add(kind, data)
                        if kind in ("done", "error"):
                            return
                job.add("done", await finish_usage({}))
            except QueueCancelled:
                job.add("error", {"code": "cancelled", "message": "Demande retirée de la file d’attente."})
            except (TimeoutError, httpx.TimeoutException):
                job.add("error", {"code": "timeout", "message": "NathGPT a mis trop de temps à répondre."})
            except (httpx.HTTPError, SSEProtocolError):
                job.add("error", {"code": "upstream_error", "message": "Impossible de joindre NathGPT."})
            except Exception:
                LOG.exception("Réponse NathGPT interrompue")
                job.add("error", {"code": "upstream_error", "message": "Connexion à NathGPT interrompue."})
            finally:
                job.finish()
                await chromium_queue.leave(job)
                if upstream is not None:
                    await upstream.aclose()
                if http_client is not None:
                    await http_client.aclose()
                await gate.release(sid)
                asyncio.create_task(notify_done())
                asyncio.create_task(save_unwatched())

        job.task = asyncio.create_task(produce())

        async def event_stream():
            # Un commentaire SSE toutes les 10 s : sans lui, Render coupe la connexion pendant
            # la génération d'une image (1 à 2 min sans texte) et Safari affiche « Load failed ».
            sent = 0
            job.listeners += 1
            try:
                yield b": ok\n\n"
                while True:
                    while sent < len(job.events):
                        kind, data = job.events[sent]
                        sent += 1
                        yield encode_sse(kind, data)
                    if job.finished:
                        return
                    if not await job.wait(HEARTBEAT_SECONDS):
                        yield b": ping\n\n"
            finally:
                job.listeners -= 1

        return StreamingResponse(
            event_stream(), media_type="text/event-stream",
            headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
        )

    @app.post("/api/chat/stop")
    async def chat_stop(request: Request):
        """Bouton « Arrêter » : la VM arrête la génération et NathGPT est libéré tout de suite."""
        check_origin(request)
        account = await current_account(request)
        request_id = (await read_json_body(request, 1024)).get("request_id")
        job = jobs.get((account["key"], request_id)) if isinstance(request_id, str) else None
        if not job or job.finished:
            return {"ok": True, "cancelled": False}
        job.cancelled = True
        if job in chromium_queue.waiting:
            await chromium_queue.wake()
            return {"ok": True, "cancelled": True}
        try:
            response = await client.admin("POST", "/v1/cancel", {"conversation_id": job.conversation_id}, read_timeout=10)
            cancelled = response.status_code == 200 and response.json().get("cancelled") is True
        except (httpx.HTTPError, ValueError):
            cancelled = False
        return {"ok": True, "cancelled": cancelled}

    @app.get("/api/gallery")
    async def gallery(request: Request):
        """« Mes créations » : images (4 h) et vidéos (1 h) encore gardées, avec l'heure de suppression."""
        account = await current_account(request)
        try:
            response = await client.admin("GET", f"/storage/images/{image_folder(account['key'])}", read_timeout=15)
            items = response.json().get("items") if response.status_code == 200 else None
        except (httpx.HTTPError, ValueError):
            items = None
        if not isinstance(items, list):
            raise HTTPException(502, detail="Galerie indisponible pour le moment.")
        out = []
        for item in items:
            name = str(item.get("name") or "")
            if VIDEO_NAME_RE.fullmatch(name):
                url = f"/api/videos/{name}"
            elif re.fullmatch(r"[a-f0-9]{32}\.(png|jpg|webp)", name):
                url = f"/api/images/{name}"
            else:
                continue
            out.append({"url": url, "kind": item.get("kind"), "created": item.get("created"), "expires": item.get("expires"),
                        "size": item.get("size"), "prompt": item.get("prompt") or "", "conversation_id": item.get("conversation_id") or ""})
        return {"ok": True, "items": out}

    @app.get("/api/admin/stats")
    async def admin_stats(request: Request, days: int = 7):
        """Qui génère le plus, heures de pointe, activité par jour, demandes par compte Muse."""
        await admin_account(request)
        days = 30 if days >= 30 else 7
        data = (await admin_upstream("GET", f"/admin/stats?days={days}")).json()
        names = {image_folder(item["key"]): item["pseudo"] for item in await store.list_accounts()}
        people = [{"pseudo": names.get(owner, "Compte supprimé"), **{k: int(v.get(k, 0)) for k in ("chat", "image", "video")}}
                  for owner, v in (data.get("owners") or {}).items()]
        for person in people:
            person["total"] = person["chat"] + person["image"] + person["video"]
        people.sort(key=lambda item: item["total"], reverse=True)
        return {"ok": True, "days": data.get("days") or [], "hours": data.get("hours") or {}, "people": people,
                "muse": data.get("muse") or {}}

    @app.get("/api/queue")
    async def queue_state(request: Request):
        await current_account(request)
        return {"ok": True, **chromium_queue.snapshot()}

    @app.post("/api/chat/visibility")
    async def chat_visibility(request: Request):
        """L'app passe en arrière-plan / revient : décide si la fin de la réponse est notifiée en push."""
        check_origin(request)
        account = await current_account(request)
        payload = await read_json_body(request, 1024)
        request_id = payload.get("request_id")
        job = jobs.get((account["key"], request_id)) if isinstance(request_id, str) else None
        if job and isinstance(payload.get("hidden"), bool):
            job.hidden = payload["hidden"]
        return {"ok": True}

    # ----- Limites d'utilisation (comptées sur la VM, par empreinte de compte) -----
    USAGE_WORDS = {"chat": ("message", "messages"), "image": ("image", "images"), "video": ("vidéo", "vidéos"),
                   "autopost": ("publication auto", "publications auto")}

    async def nest_usage(account_key: str) -> dict | None:
        """Utilisation lue sur la VM. Si elle ne répond pas, on laisse passer : la VM revérifie de toute façon."""
        try:
            response = await client.admin("GET", "/usage", params={"owner": image_folder(account_key)}, read_timeout=10)
            usage = response.json().get("usage") if response.status_code == 200 else None
        except Exception:
            return None
        return usage if isinstance(usage, dict) else None

    def usage_block_message(usage: dict | None, kind: str, cost: int = 1) -> str | None:
        for window in ("jour", "semaine"):
            info = ((usage or {}).get(kind) or {}).get(window) or {}
            left = info.get("left")
            if isinstance(left, int):
                left += int(info.get("tickets") or 0)   # tickets : vidéos offertes après un bug
            if isinstance(left, int) and left < cost:
                limit = info.get("limit", 0)
                one, many = USAGE_WORDS[kind]
                period, when = ("par jour", "demain") if window == "jour" else ("par semaine", "lundi")
                if left and cost > 1:
                    return (f"Il te reste {left} vidéo{'s' if left > 1 else ''} {'aujourd’hui' if window == 'jour' else 'cette semaine'}, "
                            f"et une vidéo de {cost * 10} s en coûte {cost}. Choisis une durée plus courte.")
                return f"Limite atteinte : {limit} {one if limit == 1 else many} {period}. Elle revient {when}, regarde « Utilisation » dans ton profil."
        return None

    @app.get("/api/usage")
    async def usage_route(request: Request):
        """Menu « Utilisation » : messages, images, vidéos ; aujourd'hui et cette semaine."""
        account = await current_account(request)
        usage = await nest_usage(account["key"])
        if usage is None:
            raise HTTPException(502, detail="Utilisation indisponible pour le moment.")
        return {"ok": True, "usage": usage}

    @app.get("/api/admin/usage")
    async def admin_usage(request: Request):
        await admin_account(request)
        accounts = await store.list_accounts()
        data = (await admin_upstream("POST", "/admin/usage/view", {"owners": [image_folder(item["key"]) for item in accounts]})).json()
        owners = data.get("owners") or {}
        return {"ok": True, "defaults": data.get("defaults"), "builtin": data.get("builtin"),
                "accounts": [{"key": item["key"], "pseudo": item["pseudo"], "usage": owners.get(image_folder(item["key"]))}
                             for item in accounts]}

    @app.post("/api/admin/usage")
    async def admin_usage_set(request: Request):
        """account_key null = tout le monde ; limit : nombre, -1 = illimité, null = par défaut."""
        check_origin(request)
        await admin_account(request)
        payload = await read_json_body(request, 1024)
        key, kind, window, limit = payload.get("account_key"), payload.get("kind"), payload.get("window"), payload.get("limit")
        if key is not None and (not isinstance(key, str) or not await store.get_account(key)):
            raise HTTPException(404, detail="Compte introuvable.")
        if kind not in USAGE_WORDS or window not in ("jour", "semaine"):
            raise HTTPException(400, detail="Limite inconnue.")
        if limit is not None and (isinstance(limit, bool) or not isinstance(limit, int) or not -1 <= limit <= 100000):
            raise HTTPException(400, detail="Limite invalide : un nombre de 0 à 100000, ou illimité.")
        await admin_upstream("POST", "/admin/usage/limit", {"owner": image_folder(key) if key else None,
                                                            "kind": kind, "window": window, "limit": limit})
        return {"ok": True}

    async def video_quota(account_key: str) -> dict | None:
        try:
            response = await client.admin("GET", "/video/quota", params={"owner": image_folder(account_key)}, read_timeout=10)
        except httpx.HTTPError:
            return None
        return response.json() if response.status_code == 200 else None

    @app.get("/api/video/quota")
    async def video_quota_route(request: Request):
        account = await current_account(request)
        quota = await video_quota(account["key"])
        if quota is None:
            return {"ok": False, "left": None, "limit": 1}
        return {"ok": True, "left": quota.get("left"), "limit": quota.get("limit"), "ttl": quota.get("ttl"),
                "unlimited": bool(quota.get("unlimited")) or (isinstance(quota.get("limit"), int) and quota["limit"] < 0)}

    @app.get("/api/videos/{name}")
    async def video_file(name: str, request: Request):
        """Vidéo gardée 1 h sur la VM ; gère les requêtes Range (lecture sur iPhone)."""
        account = await current_account(request)
        match = VIDEO_NAME_RE.fullmatch(name)
        if not match:
            raise HTTPException(404)
        data = await vm_load_image(account["key"], name)
        if data is None:
            raise HTTPException(404, detail="Vidéo expirée (gardée 1 h).")
        media_type = "video/mp4" if match.group(1) == "mp4" else "video/webm"
        headers = {"Cache-Control": "private, max-age=3600", "Accept-Ranges": "bytes"}
        size = len(data)
        wanted = re.fullmatch(r"bytes=(\d*)-(\d*)", request.headers.get("range", "").strip())
        if wanted and (wanted.group(1) or wanted.group(2)):
            if wanted.group(1):
                start = int(wanted.group(1))
                end = min(int(wanted.group(2)) if wanted.group(2) else size - 1, size - 1)
            else:
                start, end = max(0, size - int(wanted.group(2))), size - 1
            if start > end or start >= size:
                return Response(status_code=416, headers={"Content-Range": f"bytes */{size}"})
            return Response(data[start:end + 1], status_code=206, media_type=media_type,
                            headers={**headers, "Content-Range": f"bytes {start}-{end}/{size}"})
        return Response(data, media_type=media_type, headers=headers)

    @app.get("/api/chat/result/{request_id}")
    async def chat_result(request_id: str, request: Request):
        """Récupère une réponse après une coupure de connexion (la génération a continué sur le serveur)."""
        account = await current_account(request)
        job = jobs.get((account["key"], request_id)) if CONVERSATION_RE.fullmatch(request_id) else None
        if not job:
            raise HTTPException(404, detail="Réponse introuvable.")
        return job.summary()

    # GET + HEAD : les moniteurs (UptimeRobot…) testent souvent en HEAD.
    static_cache: dict[str, tuple[bytes, bytes | None, str, str]] = {}
    compressible = (".html", ".css", ".js", ".webmanifest", ".json", ".svg", ".txt")

    def load_static(name: str):
        cached = static_cache.get(name)
        if cached:
            return cached
        path = SITE_DIR / name
        if not path.is_file():
            return None
        raw = path.read_bytes()
        packed = gzip.compress(raw, compresslevel=9, mtime=0) if name.endswith(compressible) else None
        if packed is not None and len(packed) >= len(raw):
            packed = None
        if name.endswith(".webmanifest"): media_type = "application/manifest+json"
        elif name.endswith(".js"): media_type = "text/javascript; charset=utf-8"
        elif name.endswith(".css"): media_type = "text/css; charset=utf-8"
        elif name.endswith(".html"): media_type = "text/html; charset=utf-8"
        elif name.endswith(".png"): media_type = "image/png"
        elif name.endswith(".svg"): media_type = "image/svg+xml"
        else: media_type = "application/octet-stream"
        etag = '"' + hashlib.sha256(raw).hexdigest()[:20] + '"'
        static_cache[name] = cached = (raw, packed, etag, media_type)
        return cached

    @app.api_route("/{filename:path}", methods=["GET", "HEAD"])
    async def static(filename: str, request: Request):
        name = STATIC_FILES.get(filename)
        if not name:
            raise HTTPException(404)
        cached = load_static(name)
        if not cached:
            raise HTTPException(404)
        raw, packed, etag, media_type = cached
        cache_control = "no-cache" if name in ("index.html", "sw.js") else "public, max-age=0, must-revalidate"
        if name in ("logo.png", "favicon.svg"):
            cache_control = "public, max-age=86400"
        headers = {"Cache-Control": cache_control, "ETag": etag, "Vary": "Accept-Encoding"}
        inm = request.headers.get("if-none-match", "")
        if etag in [t.strip().removeprefix("W/") for t in inm.split(",")]:
            return Response(status_code=304, headers=headers)
        body = raw
        if packed is not None and "gzip" in request.headers.get("accept-encoding", "").lower():
            body = packed
            headers["Content-Encoding"] = "gzip"
        headers["Content-Length"] = str(len(body))
        if request.method == "HEAD":
            return Response(status_code=200, headers=headers, media_type=media_type)
        return Response(body, media_type=media_type, headers=headers)

    return app


app = create_app()
