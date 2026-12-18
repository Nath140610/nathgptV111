(() => {
  'use strict';

  const PRICE_PER_TOKEN_EUR = 0.00000892;
  const $ = (id) => document.getElementById(id);

  const paths = {
    'arrow-up': '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
    message: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6M10 10v6m4-6v6"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    logout: '<path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 9"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/>',
    'square-plus': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8M12 8v8"/>',
    pencil: '<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
    power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/>',
    'stop-circle': '<circle cx="12" cy="12" r="9"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
    paperclip: '<path d="m21.4 11.6-8.8 8.8a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8L19 17ZM4 2l.6 1.4L6 4l-1.4.6L4 6l-.6-1.4L2 4l1.4-.6L4 2Z"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.6 3.6M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20"/>',
  };
  function icon(name, size = 18) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
  }
  document.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = icon(node.dataset.icon, Number(node.dataset.size) || 18); });
  // Installation sur l'écran d'accueil (PWA) : Android propose sa fenêtre d'installation, on la garde pour notre bouton.
  let installPromptEvent = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPromptEvent = event;
    if (!$('install-page').hidden) renderInstallPage();
  });
  window.addEventListener('appinstalled', () => { installPromptEvent = null; if (!$('install-page').hidden) renderInstallPage(true); });
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // iOS ne réduit pas 100dvh quand le clavier s'ouvre : l'interface suit le viewport visible.
  const visualViewport = window.visualViewport;
  if (visualViewport) {
    const syncViewport = () => {
      if (visualViewport.scale > 1.01) return; // zoom manuel : ne pas déformer l'interface
      const root = document.documentElement;
      root.style.setProperty('--app-height', `${Math.round(visualViewport.height)}px`);
      root.style.setProperty('--vv-top', `${Math.round(visualViewport.offsetTop)}px`);
      root.classList.toggle('keyboard-open', window.innerHeight - visualViewport.height > 120);
    };
    visualViewport.addEventListener('resize', syncViewport);
    visualViewport.addEventListener('scroll', syncViewport);
    syncViewport();
  }
  const voiceTrigger = document.createElement('button');
  voiceTrigger.id = 'voice-trigger';
  voiceTrigger.className = 'voice-trigger';
  voiceTrigger.type = 'button';
  voiceTrigger.setAttribute('aria-label', 'Parler à NathGPT');
  voiceTrigger.title = 'Parler à NathGPT';
  voiceTrigger.innerHTML = icon('mic', 18);
  document.querySelector('.send-metal').before(voiceTrigger);
  const modeWarning = document.createElement('div');
  modeWarning.className = 'mode-warning';
  modeWarning.setAttribute('role', 'alert');
  modeWarning.hidden = true;
  document.querySelector('.composer').after(modeWarning);

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const displayAssistantContent = (value) => String(value ?? '').replace(/^\s*(?:\*\*ChatGPT said:\*\*|(?:\*\*)?ChatGPT said(?:\*\*)?\s*:)[ \t\r\n]*/i, '');
  function classifyPrompt(value) {
    const prompt = String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ');
    const imageObject = '(?:images?|photos?|illustrations?|dessins?|portraits?|logos?|visuels?|affiches?|icones?|peintures?|st[iy]c?kers?|autocollants?|planches?|scrap ?booking|fonds? d ecran|wallpapers?|posters?|bannieres?|avatars?|mascottes?|emojis?|cliparts?|motifs?|collages?|miniatures?|tatouages?|cartes? (?:d anniversaire|de voeux|postales?|d invitation)|coloriages?|bandes? dessinees?|mangas?|pixel ?art)';
    const imageAction = '(?:genere|generer|cree|creer|dessine|dessiner|fais|fait|faire|produis|produire|realise|realiser|fabrique|fabriquer|concois|concevoir|montre|montrer)';
    const asksHow = /\b(?:comment|explique|expliquer|tutoriel|guide|apprends|apprendre)\b/.test(prompt);
    const imageActionMatch = prompt.match(new RegExp(`\\b${imageAction}\\b.{0,80}\\b${imageObject}\\b`));
    const actionTargetsImage = imageActionMatch && !/\b(?:poeme|poesie|histoire|recette|blague|email|mail|lettre|article|texte|exercice)\b/.test(imageActionMatch[0]);
    const image = /^\s*\/(?:image|imagine)\b/.test(prompt)
      || (!asksHow && (actionTargetsImage
        || /\b(?:dessine|dessiner)\b/.test(prompt)
        || new RegExp(`^\\s*(?:(?:une?|des?)\\s+)?${imageObject}\\b`).test(prompt)
        || new RegExp(`\\b(?:je veux|je voudrais|j aimerais|montre moi)\\s+(?:une?|des?)?\\s*${imageObject}\\b`).test(prompt)));
    const text = /\b(?:explique|expliquer|ecris|ecrire|redige|rediger|raconte|raconter|traduis|traduire|resume|resumer|calcule|calculer|resous|resoudre|reponds|repondre|analyse|analyser|compare|comparer|definis|definir|code|coder|programme|programmer)\b/.test(prompt)
      || /\b(?:poeme|poesie|histoire|recette|blague|email|mail|lettre|article|texte|exercice)\b/.test(prompt)
      || /^\s*(?:bonjour|salut|hello|ping|qui|que|quoi|comment|pourquoi|quand|combien|est ce que)\b/.test(prompt)
      || (!image && prompt.includes('?'));
    const video = /^\s*\/video\b/.test(prompt)
      || (!asksHow && /\b(?:genere|generer|cree|creer|fais|fait|faire|realise|realiser|anime|animer|produis)\b.{0,60}\b(?:videos?|clips?|animations?)\b/.test(prompt));
    return { image: image && !video, text, video };
  }
  // « mets-le en bleu », « ajoute un chapeau »… juste après une image : on modifie cette image.
  const EDIT_RE = /^\s*(?:et\s+)?(?:mets?|met|change|changer|rends?|rendre|ajoute|ajouter|enleve|enlever|retire|retirer|remplace|remplacer|modifie|modifier|fais(?:[- ](?:le|la|les))?|transforme|agrandis|recadre|colorie|plus|moins|sans|avec|en)\b/;
  function lastImageMessage(chat) {
    const last = [...(chat?.messages || [])].reverse().find((message) => message.role === 'assistant');
    return last && safeImages(last).length ? last : null;
  }
  function looksLikeImageEdit(content, chat) {
    const prompt = String(content).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return Boolean(lastImageMessage(chat)) && prompt.length <= 300 && EDIT_RE.test(prompt) && !classifyPrompt(content).video;
  }
  const editPrompt = (change) => `Modifie l’image jointe : ${change.replace(/[.\s]+$/, '')}. Garde tout le reste identique (sujet, cadrage, style, couleurs, texte), applique seulement ce changement, et renvoie la nouvelle image en haute qualité.`;
  function modeMismatch(selectedMode, content) {
    const intent = classifyPrompt(content);
    if (selectedMode !== 'Image' && intent.image) return 'Image';
    if (selectedMode === 'Image' && !intent.image && intent.text) return 'Chat';
    return null;
  }
  function formatAssistantContent(value, prompt = '') {
    const text = displayAssistantContent(value);
    if (!text || /\r|\n/.test(text) || /(^|\n)\s*(?:#{1,6}\s|[-*+]\s|\d+\.\s|>|```|~~~|\|)/m.test(text)) return text;

    if (text.length >= 120 && /\b(?:po[eè]me|po[eé]sie|vers)\b/i.test(prompt)) {
      const titled = text.replace(/^(.{3,80}✨)\s+(?=\p{Lu})/u, '$1\n\n');
      const separator = titled.indexOf('\n\n');
      const title = separator >= 0 ? titled.slice(0, separator) : '';
      const body = separator >= 0 ? titled.slice(separator + 2) : titled;
      const lines = body.split(/(?<=[,.!?…])\s+(?=\p{Lu})/gu).map((line) => line.trim()).filter(Boolean);
      if (lines.length >= 4) {
        const stanzas = [];
        for (let index = 0; index < lines.length; index += 4) stanzas.push(lines.slice(index, index + 4).join('\n'));
        return `${title ? `${title}\n\n` : ''}${stanzas.join('\n\n')}`;
      }
    }

    if (text.length < 220) return text;
    const sentences = text.split(/(?<=[.!?…])\s+(?=\p{Lu}|[«"“])/gu);
    if (sentences.length < 2) return text;
    const paragraphs = [];
    let paragraph = '';
    for (const sentence of sentences) {
      if (paragraph && paragraph.length >= 110 && paragraph.length + sentence.length > 230) {
        paragraphs.push(paragraph);
        paragraph = sentence;
      } else paragraph = paragraph ? `${paragraph} ${sentence}` : sentence;
    }
    if (paragraph) paragraphs.push(paragraph);
    return paragraphs.join('\n\n');
  }
  function formattedMessage(chat, message) {
    const index = chat.messages.indexOf(message);
    const prompt = index > 0 && chat.messages[index - 1].role === 'user' ? chat.messages[index - 1].content : '';
    return formatAssistantContent(message.content, prompt);
  }
  const readJSON = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const writeJSON = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const randomHex = (bytes = 16) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const newId = () => crypto.randomUUID?.() || randomHex(16);
  const chatKey = (key) => `nathgpt.chats.v1.${key}`;
  const estimateTokens = (value) => {
    const bytes = new TextEncoder().encode(String(value ?? '')).length;
    return bytes ? Math.max(1, Math.ceil(bytes / 4)) : 0;
  };
  // Le compteur d'économies est tenu par le serveur (Supabase) ; il renvoie le total après chaque réponse.
  function renderUsageCost() {
    const tokens = Number.isSafeInteger(account?.tokensUsed) ? account.tokensUsed : 0;
    const euros = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(tokens * PRICE_PER_TOKEN_EUR);
    $('usage-cost').textContent = `${account?.usageEstimated ? '≈ ' : ''}${euros} €`;
    $('usage-cost').title = 'Voir les économies estimées depuis la création du compte';
    $('usage-token-count').textContent = `${tokens.toLocaleString('fr-FR')} tokens ${account?.usageEstimated ? 'estimés' : 'comptés'} × 0,00000892 € par token`;
  }
  function closeUsageInfo() {
    $('usage-info').hidden = true;
    $('usage-cost').setAttribute('aria-expanded', 'false');
  }
  function recordUsage(key, prompt, answer, done) {
    if (account?.key !== key) return;
    if (Number.isSafeInteger(done?.account_tokens_used)) {
      account.tokensUsed = done.account_tokens_used;
      account.usageEstimated = Boolean(done.usage_estimated);
    } else {
      const exact = Number.isSafeInteger(done?.total_tokens) && done.total_tokens >= 0;
      account.tokensUsed += exact ? done.total_tokens : estimateTokens(prompt) + estimateTokens(answer);
      account.usageEstimated = account.usageEstimated || !exact;
    }
    renderUsageCost();
  }
  // Une réponse « en cours » n'est plus marquée interrompue : la génération a continué sur le serveur,
  // resumePending() va la chercher (voir plus bas).
  const restoreChats = (key) => readJSON(chatKey(key), []);
  async function api(path, options = {}) {
    const response = await fetch(path, { credentials: 'same-origin', ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(serverError(response.status, payload.detail));
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  // Historique : copie locale immédiate, puis envoi au serveur pour le retrouver sur tous les appareils.
  const dirtyChats = new Set();
  let syncTimer = 0;
  function scheduleSync(delay = 800) { clearTimeout(syncTimer); syncTimer = setTimeout(flushChats, delay); }
  async function flushChats() {
    const key = account?.key;
    let failed = false;
    for (const id of [...dirtyChats]) {
      dirtyChats.delete(id);
      const chat = chats.find((item) => item.id === id);
      if (!chat || account?.key !== key) continue;
      const messages = chat.messages.filter((message) => message.state !== 'streaming');
      try {
        await api(`/api/conversations/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ title: chat.title, messages, created_at: messages[0]?.createdAt || chat.updatedAt, updated_at: chat.updatedAt }) });
      } catch (error) {
        if (error.status !== 403 && error.status !== 400) { dirtyChats.add(id); failed = true; }
      }
    }
    if (failed) scheduleSync(15000);
  }
  async function syncConversations() {
    const key = account?.key;
    try {
      const { conversations = [] } = await api('/api/conversations');
      if (account?.key !== key || pendingRequest) return;
      const merged = new Map(chats.map((chat) => [chat.id, chat]));
      for (const remote of conversations) {
        const local = merged.get(remote.id);
        if (!local || (remote.updated_at || 0) > (local.updatedAt || 0)) merged.set(remote.id, { id: remote.id, title: remote.title || 'Conversation', messages: remote.messages || [], updatedAt: remote.updated_at || Date.now() });
      }
      const remoteIds = new Set(conversations.map((remote) => remote.id));
      for (const chat of chats) if (!remoteIds.has(chat.id) && chat.messages.length) dirtyChats.add(chat.id);
      chats = [...merged.values()].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      writeJSON(chatKey(key), chats);
      renderAll();
      if (dirtyChats.size) scheduleSync(200);
    } catch { /* hors ligne : la copie locale reste utilisable */ }
    resumePending();
  }

  let account = null;
  let chats = [];
  let activeId = null;
  let attachments = [];
  let authMode = 'signup';
  let mode = 'Agent';
  let editingImage = false;
  let editingImageUrl = null;
  let openMenu = '';
  let pendingRequest = null;
  let preparingFiles = false;
  let recognition = null;
  let voiceActive = false;
  let voiceShouldSend = false;
  let voiceFailure = false;
  let voiceBaseDraft = '';
  let voiceTranscript = '';
  const statusLabels = {
    working: 'Réfléchit…', searching: 'Recherche…', solving: 'Résout…',
    listening: 'Écoute…', connecting: 'Se connecte…', weaving: 'Assemble…',
    composing: 'Rédige…', breathing: 'En attente', shaping: 'Structure…',
  };
  function hideModeWarning() {
    modeWarning.hidden = true;
    modeWarning.replaceChildren();
  }
  function showModeWarning(targetMode) {
    const explanation = document.createElement('p');
    const action = document.createElement('button');
    action.type = 'button';
    action.dataset.switchMode = targetMode;
    if (targetMode === 'Image') {
      explanation.textContent = 'Pour générer une image, ouvre le menu de mode dans la barre de saisie et choisis « Image ». Ton message reste saisi.';
      action.textContent = 'Activer le mode Image';
    } else {
      explanation.textContent = 'Le mode Image est réservé aux demandes d’image. Pour une réponse texte, choisis « Chat » ou « Agent » dans le menu de mode. Ton message reste saisi.';
      action.textContent = 'Passer au mode Chat';
    }
    modeWarning.replaceChildren(explanation, action);
    modeWarning.hidden = false;
  }
  modeWarning.addEventListener('click', (event) => {
    const button = event.target.closest('[data-switch-mode]');
    if (button) setMode(button.dataset.switchMode);
  });

  function showAuth() {
    $('app-shell').hidden = true;
    $('auth-page').hidden = false;
    restartAnimation($('auth-card'), 'auth-enter');
    updatePseudoState();
    updateStrength();
    // Sur téléphone, pas de focus automatique : le clavier cacherait la carte.
    if (!matchMedia('(pointer: coarse)').matches) $('pseudo').focus();
  }
  function showApp() {
    $('auth-page').hidden = true;
    $('app-shell').hidden = false;
    $('profile-name').textContent = account.pseudo;
    $('avatar').textContent = account.pseudo[0].toUpperCase();
    $('welcome-name').textContent = account.pseudo;
    $('admin-button').hidden = !account.isAdmin;
    $('cricut-button').hidden = !account.cricut;
    $('tiktok-button').hidden = !(account.tiktok || account.isAdmin);
    renderUsageCost();
    renderAll();
  }
  function startSession(data) {
    account = { key: data.key, pseudo: data.pseudo, tokensUsed: Number(data.tokens_used) || 0, usageEstimated: Boolean(data.usage_estimated), isAdmin: data.is_admin === true, cricut: data.cricut === true, tiktok: data.tiktok === true };
    chats = restoreChats(account.key);
    activeId = null;
    dirtyChats.clear();
    showApp();
    syncConversations();
    refreshMaintenance();
    setTimeout(askForNotifications, 4200);
    ensurePushSubscription();
    setTimeout(checkNotices, 1500);
    // Ouverture depuis une notification push (« Tes stickers sont prêts »).
    const params = new URLSearchParams(location.search);
    const view = params.get('view');
    if (view === 'cricut' || view === 'admin' || view === 'tiktok') {
      history.replaceState(null, '', location.pathname);
      // Accès tout juste reçu : on relit les droits avant d'ouvrir le panneau.
      refreshAccountFlags().then(() => (view === 'cricut' ? openCricut() : view === 'tiktok' ? openTikTok() : openAdmin()));
    }
  }

  // Notifications : prévenir quand une réponse ou une image est prête et que l'app est en arrière-plan.
  const NOTIF_SNOOZE_KEY = 'nathgpt.notifications.snooze';
  const isAppleDevice = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function snoozeNotifications(days) { localStorage.setItem(NOTIF_SNOOZE_KEY, String(Date.now() + days * 86400000)); }
  function notificationBanner(title, text, actions) {
    document.querySelector('.notif-banner')?.remove();
    const banner = document.createElement('div');
    banner.className = 'notif-banner';
    banner.setAttribute('role', 'dialog');
    banner.innerHTML = `<strong>${escapeHtml(title)}</strong><p>${escapeHtml(text)}</p><div class="notif-actions"></div>`;
    for (const action of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = action.label;
      if (action.primary) button.className = 'is-primary';
      button.addEventListener('click', () => { banner.remove(); action.onSelect(); });
      banner.querySelector('.notif-actions').append(button);
    }
    document.body.append(banner);
  }
  function askForNotifications(force = false) {
    if (!account || !('Notification' in window) || Notification.permission === 'granted') return;
    if (!force && Date.now() < Number(localStorage.getItem(NOTIF_SNOOZE_KEY) || 0)) return;
    if (Notification.permission === 'denied') {
      notificationBanner('Notifications bloquées',
        isAppleDevice ? 'Active-les dans Réglages › Notifications › NathGPT.' : 'Autorise-les dans les réglages du site (icône à gauche de l’adresse).',
        [{ label: 'Compris', primary: true, onSelect: () => snoozeNotifications(1) }]);
      return;
    }
    notificationBanner('Activer les notifications ?', 'NathGPT te prévient quand une réponse ou une image est prête.', [
      { label: 'Plus tard', onSelect: () => snoozeNotifications(3) },
      { label: 'Activer', primary: true, onSelect: () => {
        // Appel direct dans le toucher : obligatoire pour que le navigateur affiche sa demande.
        Promise.resolve(Notification.requestPermission()).then((result) => {
          if (result === 'granted') ensurePushSubscription();
          else { snoozeNotifications(1); askForNotifications(); }
        });
      } },
    ]);
  }
  async function notifyIfHidden(title, body, chatId) {
    if (document.visibilityState !== 'hidden' || !('Notification' in window) || Notification.permission !== 'granted') return;
    const options = { body: body || 'Touchez pour ouvrir NathGPT.', icon: '/logo.png', badge: '/logo.png', tag: `reply-${chatId}`, data: { chatId } };
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      if (registration) await registration.showNotification(title, options);
      else new Notification(title, options);
    } catch { /* notifications indisponibles sur cet appareil */ }
  }
  navigator.serviceWorker?.register('/sw.js').catch(() => {});
  navigator.serviceWorker?.addEventListener('message', (event) => {
    if (event.data?.type === 'open-view') {
      const view = event.data.view;
      refreshAccountFlags().then(() => { checkNotices(); if (view === 'cricut') openCricut(); else if (view === 'tiktok') openTikTok(); else if (view === 'admin') openAdmin(); });
      return;
    }
    const chatId = event.data?.type === 'open-chat' ? event.data.chatId : '';
    if (chatId && chats.some((chat) => chat.id === chatId)) { activeId = chatId; renderAll(); }
  });
  function restartAnimation(node, className) {
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
  }
  function showAuthError(message) {
    $('auth-error').textContent = message;
    $('auth-error').hidden = !message;
    if (message) restartAnimation($('auth-card'), 'shake');
  }
  const strengthLabels = ['8 caractères minimum', 'Faible', 'Moyen', 'Bon', 'Excellent'];
  function passwordLevel(value) {
    if (value.length < 8) return 0;
    const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) => pattern.test(value)).length;
    return Math.min(4, 1 + Number(value.length >= 12) + Number(kinds >= 3) + Number(kinds === 4 || value.length >= 16));
  }
  function updateStrength() {
    const value = $('password').value;
    const level = passwordLevel(value);
    $('password-strength').dataset.level = String(level);
    $('strength-label').textContent = level === 0 && value ? `${value.length}/8 caractères` : strengthLabels[level];
  }
  function updatePseudoState() {
    const pseudo = $('pseudo').value.trim();
    const valid = pseudo.length >= 3 && pseudo.length <= 24;
    $('pseudo-state').classList.toggle('is-valid', valid);
    $('pseudo-hint').classList.remove('is-warning');
    $('pseudo-hint').textContent = pseudo && !valid ? `${pseudo.length}/24 · 3 caractères minimum` : '3 à 24 caractères';
  }
  function setPasswordVisible(visible) {
    $('password').type = visible ? 'text' : 'password';
    $('toggle-password').setAttribute('aria-pressed', String(visible));
    $('toggle-password').setAttribute('aria-label', visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
    $('toggle-password').innerHTML = icon(visible ? 'eye-off' : 'eye', 18);
  }
  function setAuthMode(next) {
    authMode = next;
    showAuthError('');
    $('password').value = '';
    setPasswordVisible(false);
    $('auth-card').dataset.mode = next;
    for (const tab of document.querySelectorAll('[data-auth-mode]')) tab.setAttribute('aria-selected', String(tab.dataset.authMode === next));
    $('password').autocomplete = next === 'signup' ? 'new-password' : 'current-password';
    $('password').placeholder = next === 'signup' ? '8 caractères minimum' : 'Ton mot de passe';
    $('auth-title').textContent = next === 'signup' ? 'Crée ton compte' : 'Content de te revoir';
    $('auth-subtitle').textContent = next === 'signup' ? 'Un pseudo et un mot de passe, rien d’autre.' : 'Connecte-toi pour retrouver tes conversations.';
    $('auth-submit').querySelector('.auth-submit-label').textContent = next === 'signup' ? 'Créer mon compte' : 'Se connecter';
    restartAnimation($('auth-title'), 'auth-swap');
    restartAnimation($('auth-subtitle'), 'auth-swap');
    updatePseudoState();
    updateStrength();
  }
  document.querySelectorAll('[data-auth-mode]').forEach((tab) => tab.addEventListener('click', () => { if (tab.dataset.authMode !== authMode) setAuthMode(tab.dataset.authMode); }));
  $('pseudo').addEventListener('input', () => { updatePseudoState(); if (!$('auth-error').hidden) $('auth-error').hidden = true; });
  $('password').addEventListener('input', () => { updateStrength(); if (!$('auth-error').hidden) $('auth-error').hidden = true; });
  $('toggle-password').addEventListener('click', () => { setPasswordVisible($('password').type === 'password'); $('password').focus(); });
  $('auth-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    showAuthError('');
    const pseudo = $('pseudo').value.trim();
    const password = $('password').value;
    if (pseudo.length < 3 || pseudo.length > 24) return showAuthError('Le pseudo doit contenir entre 3 et 24 caractères.');
    if (password.length < 8) return showAuthError('Le mot de passe doit contenir au moins 8 caractères.');
    const submit = $('auth-submit');
    const label = submit.querySelector('.auth-submit-label');
    const signup = authMode === 'signup';
    submit.disabled = true;
    submit.classList.add('is-loading');
    label.textContent = signup ? 'Création…' : 'Connexion…';
    try {
      const data = await api(signup ? '/api/auth/signup' : '/api/auth/login', { method: 'POST', body: JSON.stringify({ pseudo, password }) });
      $('password').value = '';
      submit.classList.remove('is-loading');
      submit.classList.add('is-success');
      label.textContent = signup ? 'Compte créé' : 'Connecté';
      await wait(520);
      $('auth-card').classList.add('is-leaving');
      await wait(280);
      startSession(data.account);
    } catch (error) { showAuthError(error.message || 'Connexion au serveur impossible. Réessayez.'); }
    finally {
      submit.disabled = false;
      submit.classList.remove('is-loading', 'is-success');
      $('auth-card').classList.remove('is-leaving');
      label.textContent = authMode === 'signup' ? 'Créer mon compte' : 'Se connecter';
    }
  });

  function saveChats(changedId) {
    if (!account) return;
    writeJSON(chatKey(account.key), chats);
    if (changedId) { dirtyChats.add(changedId); scheduleSync(); }
  }
  function shortDate(timestamp) {
    const date = new Date(timestamp);
    if (date.toDateString() === new Date().toDateString()) return 'Aujourd’hui';
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date);
  }
  function renderSidebar() {
    const query = $('search-input').value.toLocaleLowerCase('fr-FR');
    const filtered = chats.filter((chat) => chat.title.toLocaleLowerCase('fr-FR').includes(query));
    $('chat-list').innerHTML = filtered.length ? filtered.map((chat) => `<div class="chat-row ${activeId === chat.id ? 'active' : ''}"><button data-select-chat="${escapeHtml(chat.id)}" title="${escapeHtml(chat.title)}">${icon('message', 16)}<span>${escapeHtml(chat.title)}</span></button><button class="delete-chat" data-delete-chat="${escapeHtml(chat.id)}" title="Supprimer la conversation" aria-label="Supprimer ${escapeHtml(chat.title)}">${icon('trash', 15)}</button></div>`).join('') : `<p class="empty-list">${query ? 'Aucun résultat' : 'Vos conversations apparaîtront ici.'}</p>`;
  }
  function renderWorkspace() {
    window.NathGPTOrbs?.unmountAll();
    window.NathGPTRings?.unmountAll();
    const chat = chats.find((item) => item.id === activeId);
    $('topbar-title-text').textContent = chat ? chat.title : 'NathGPT';
    $('welcome').hidden = Boolean(chat);
    $('messages').hidden = !chat;
    $('workspace').classList.toggle('is-empty', !chat);
    $('workspace').classList.toggle('has-chat', Boolean(chat));
    if (!chat) { $('messages').innerHTML = ''; return; }
    const nearBottom = $('messages').scrollHeight - $('messages').scrollTop - $('messages').clientHeight < 110;
    $('messages').innerHTML = `<div class="conversation-date">${shortDate(chat.updatedAt)}</div>${chat.messages.map((message) => {
      if (message.role === 'assistant') {
        const thinking = message.state === 'streaming';
        const isImage = thinking && (message.task === 'image' || message.task === 'video');
        const visual = isImage ? '<div class="image-processing-ring" data-image-ring="processing" aria-label="Traitement en cours"></div>' : `<div class="assistant-orb" data-thinking-orb="${thinking ? (message.content ? 'composing' : 'working') : 'breathing'}" aria-label="Statut de NathGPT"></div>`;
        const status = thinking ? `<div class="assistant-status${message.queue ? ' is-queued' : ''}">${escapeHtml(statusText(message))}</div>${sketchHtml(message)}` : '';
        const displayContent = formattedMessage(chat, message);
        const content = displayContent ? `<div class="message-text assistant-markdown">${window.NathGPTMarkdown?.render(displayContent) || escapeHtml(displayContent)}</div>` : '';
        const error = message.error ? `<div class="message-error" role="alert">${escapeHtml(message.error)}</div>` : '';
        const images = renderImages(message) + renderVideos(message);
        const copy = message.content && !thinking ? `<button class="copy-answer" data-copy-message="${escapeHtml(message.id)}" type="button" aria-label="Copier la réponse">${icon('copy', 14)} Copier</button>` : '';
        return `<div class="message-row assistant-message ${isImage ? 'image-processing-message' : ''}" data-message-id="${escapeHtml(message.id)}">${visual}<div class="message-body">${status}${content}${images}${error}${copy}</div></div>`;
      }
      return `<div class="message-row user-message"><span class="message-avatar">${escapeHtml(account.pseudo[0].toUpperCase())}</span><div class="message-body"><div class="message-author">Vous${message.edit ? ' <span class="edit-tag">modification</span>' : ''}${message.task === 'video' ? ' <span class="edit-tag">vidéo</span>' : ''}</div>${message.content ? `<div class="message-text">${escapeHtml(message.content)}</div>` : ''}${message.attachments?.length ? `<div class="message-files">${message.attachments.map((file) => `<span>${icon('file', 16)} ${escapeHtml(file.name)}</span>`).join('')}</div>` : ''}</div></div>`;
    }).join('')}`;
    window.NathGPTOrbs?.mountAll();
    window.NathGPTRings?.mountAll();
    if (nearBottom) $('messages').scrollTop = $('messages').scrollHeight;
  }
  function safeImages(message) {
    return (Array.isArray(message.images) ? message.images : []).filter((image) => /^\/api\/images\/[a-f0-9]{32}\.(png|jpg|webp)$/.test(image?.url || ''));
  }
  function safeVideos(message) {
    return (Array.isArray(message.videos) ? message.videos : []).filter((video) => /^\/api\/videos\/[a-f0-9]{32}\.(mp4|webm)$/.test(video?.url || ''));
  }
  function renderVideos(message) {
    const videos = safeVideos(message);
    if (!videos.length) return '';
    return `<div class="message-images">${videos.map((video, index) => `<figure class="generated-image generated-video"><video src="${escapeHtml(video.url)}" controls playsinline loop preload="metadata" aria-label="Vidéo générée ${index + 1}"></video><span class="image-actions"><button type="button" class="image-download" data-image-save="${escapeHtml(video.url)}" data-filename="${escapeHtml(video.filename || `nathgpt-${index + 1}.mp4`)}">${icon('arrow-up', 14)} Télécharger</button></span></figure>`).join('')}<p class="image-ttl">Vidéo gardée 1 h seulement : télécharge-la pour la conserver.</p></div>`;
  }
  function renderImages(message) {
    const images = safeImages(message);
    if (!images.length) return '';
    return `<div class="message-images">${images.map((image, index) => `<figure class="generated-image"><button type="button" class="image-open" data-image-open="${escapeHtml(image.url)}" data-filename="${escapeHtml(image.filename || `nathgpt-${index + 1}.png`)}" aria-label="Agrandir l’image ${index + 1}"><img src="${escapeHtml(image.url)}" alt="Image générée ${index + 1}" loading="lazy"></button><span class="image-actions"><button type="button" class="image-download image-edit" data-image-edit="${escapeHtml(message.id)}">${icon('pencil', 14)} Modifier</button>${account?.cricut ? `<button type="button" class="image-download image-cricut" data-image-cricut="${escapeHtml(image.url)}" data-filename="${escapeHtml(image.filename || `nathgpt-${index + 1}.png`)}">${icon('scissors', 14)} Cricut</button>` : ''}<button type="button" class="image-download" data-image-save="${escapeHtml(image.url)}" data-filename="${escapeHtml(image.filename || `nathgpt-${index + 1}.png`)}">${icon('arrow-up', 14)} Télécharger</button></span></figure>`).join('')}<p class="image-ttl">Image gardée 4 h : télécharge-la pour la conserver.</p></div>`;
  }
  // Images de plus d'un jour : supprimées du serveur, on affiche un encart à la place d'une image cassée.
  document.addEventListener('error', (event) => {
    const figure = event.target instanceof HTMLImageElement ? event.target.closest('.generated-image') : null;
    if (!figure || figure.classList.contains('is-expired')) return;
    figure.classList.add('is-expired');
    figure.innerHTML = `<div class="image-expired">${icon('file', 20)}<span>Image expirée</span><small>Les images sont gardées 4 h.</small></div>`;
  }, true);
  function renderAttachments() {
    $('attachments').hidden = attachments.length === 0;
    $('attachments').innerHTML = attachments.map((file, index) => `<span>${icon('paperclip', 14)}${escapeHtml(file.name)}<button data-remove-file="${index}" aria-label="Retirer ${escapeHtml(file.name)}">${icon('x', 13)}</button></span>`).join('');
    updateSendButton();
  }
  function renderAll() { renderSidebar(); renderWorkspace(); renderAttachments(); }
  // ----- Mode maintenance -----
  let maintenance = { on: false, message: '' };
  function renderMaintenance() {
    const blocked = maintenance.on && !account?.isAdmin;
    $('maintenance-banner').hidden = !maintenance.on;
    $('maintenance-text').textContent = maintenance.on ? (account?.isAdmin ? `Maintenance activée : les gens ne peuvent pas envoyer de message (toi si, tu es staff). ${maintenance.message}` : maintenance.message) : '';
    $('message-input').disabled = blocked;
    if (blocked) $('message-input').placeholder = 'NathGPT est en maintenance';
    else if ($('message-input').placeholder === 'NathGPT est en maintenance') $('message-input').placeholder = 'Écris à NathGPT…';
    if ($('maintenance-toggle')) {
      $('maintenance-toggle').textContent = maintenance.on ? 'Désactiver' : 'Activer';
      $('maintenance-toggle').classList.toggle('is-danger', !maintenance.on);
      $('maintenance-state').textContent = maintenance.on ? 'Envois coupés pour les gens' : 'Envois ouverts';
    }
    updateSendButton();
  }
  async function refreshMaintenance() {
    if (!account || document.visibilityState === 'hidden') return;
    try { const data = await api('/api/maintenance'); maintenance = { on: data.on === true, message: String(data.message || '') }; } catch { return; }
    renderMaintenance();
  }
  setInterval(refreshMaintenance, 30000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshMaintenance(); });
  $('maintenance-toggle').addEventListener('click', async () => {
    const button = $('maintenance-toggle');
    button.disabled = true;
    try {
      const message = $('maintenance-message').value.trim();
      const data = await api('/api/admin/maintenance', { method: 'POST', body: JSON.stringify({ on: !maintenance.on, ...(message ? { message } : {}) }) });
      maintenance = { on: data.on === true, message: String(data.message || '') };
      renderMaintenance();
      adminMessage(maintenance.on ? 'Maintenance activée : les gens ne peuvent plus envoyer de message.' : 'Maintenance désactivée : les envois sont rouverts.', '');
    } catch (error) { adminMessage(error.message, 'is-error'); }
    finally { button.disabled = false; }
  });
  function updateSendButton() {
    $('send-button').disabled = (!pendingRequest && !$('message-input').value.trim()) || (!pendingRequest && maintenance.on && !account?.isAdmin);
    $('send-button').setAttribute('aria-label', pendingRequest ? 'Arrêter la réponse' : 'Envoyer le message');
    $('send-button').title = pendingRequest ? 'Arrêter la réponse' : 'Envoyer le message';
    $('send-button').innerHTML = pendingRequest ? '<span class="stop-symbol"></span>' : icon('arrow-up', 19);
  }
  function closeSidebar() { $('sidebar').classList.remove('sidebar-open'); $('sidebar-scrim').hidden = true; }
  function newChat() {
    activeId = null; attachments = []; $('message-input').value = '';
    hideModeWarning();
    renderAll(); closeSidebar(); $('message-input').focus();
  }
  async function* parseSSE(stream) {
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = '', eventName = 'message', data = [];
    const dispatch = () => {
      if (!data.length) { eventName = 'message'; return null; }
      const event = { event: eventName, data: data.join('\n') };
      eventName = 'message'; data = [];
      return event;
    };
    try {
      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        if (buffer.length > 1_000_000) throw new Error('Réponse trop volumineuse.');
        let match;
        while ((match = /\r\n|\r|\n/.exec(buffer)) && (done || match.index + match[0].length < buffer.length || match[0] !== '\r')) {
          const line = buffer.slice(0, match.index);
          buffer = buffer.slice(match.index + match[0].length);
          if (!line) { const event = dispatch(); if (event) yield event; }
          else if (!line.startsWith(':')) {
            const colon = line.indexOf(':');
            const field = colon < 0 ? line : line.slice(0, colon);
            const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
            if (field === 'event') eventName = value || 'message';
            if (field === 'data') data.push(value);
          }
        }
        if (done) {
          if (buffer.startsWith('data:')) data.push(buffer.slice(5).replace(/^ /, ''));
          const event = dispatch(); if (event) yield event;
          return;
        }
      }
    } finally { reader.releaseLock(); }
  }
  function videoStatus(message) {
    const progress = message.progress;
    const scenes = progress?.total || Math.round((message.seconds || 10) / 10);
    if (progress?.step === 'scene') return progress.scene > 1 ? `Muse continue la vidéo : partie ${progress.scene}/${scenes}… (1 à 4 min chacune)` : `Partie 1/${scenes} en cours… (1 à 4 min chacune)`;
    if (progress?.step === 'assemble') return `Assemblage des ${scenes} parties…`;
    if (progress?.step === 'restart') return 'Ce compte Muse n’a plus de tokens : la vidéo recommence sur un autre compte…';
    return (message.seconds || 10) > 10 ? `Muse prépare ta vidéo de ${message.seconds} s… (${scenes * 2} à ${scenes * 4} min)` : 'Muse tourne ta vidéo… (1 à 4 min)';
  }
  // File d'attente : une seule génération à la fois sur la VM.
  const QUEUE_KINDS = { video: 'une vidéo', image: 'une image', chat: 'une réponse', other: 'une autre tâche' };
  function queueText(queue) {
    if (queue.busy) return 'NathGPT termine une autre tâche… tu passes juste après';
    const position = Number(queue.position) || 0;
    const doing = queue.running ? ` · ${QUEUE_KINDS[queue.running] || 'une demande'} en cours` : '';
    if (position <= 1) return `Tu es le prochain${doing}`;
    return `${position - 1} personne${position - 1 > 1 ? 's' : ''} avant toi${doing}`;
  }
  function statusText(message) {
    if (message.queue) return queueText(message.queue);
    if (message.task === 'video') return videoStatus(message);
    if (message.task === 'image') return 'Traitement de la demande…';
    return message.content ? 'Rédige…' : 'Réfléchit…';
  }
  // Aperçu flou de la 1re partie, animé comme un dessin en cours, jusqu'à la vidéo finie.
  const SKETCH_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
  function sketchHtml(message) {
    return message.state === 'streaming' && SKETCH_RE.test(message.preview || '')
      ? `<figure class="video-sketch" aria-label="Aperçu de la vidéo en cours"><img src="${message.preview}" alt=""><span class="video-sketch-pen" aria-hidden="true"></span><figcaption><span class="video-sketch-dot"></span>NathGPT</figcaption></figure>` : '';
  }
  function setVideoStatus(chat, message) {
    if (chat.id !== activeId) return;
    const row = [...$('messages').querySelectorAll('[data-message-id]')].find((node) => node.dataset.messageId === message.id);
    const status = row?.querySelector('.assistant-status');
    if (status) {
      status.textContent = statusText(message);
      status.classList.toggle('is-queued', Boolean(message.queue));
      if (message.preview && !row.querySelector('.video-sketch')) status.insertAdjacentHTML('afterend', sketchHtml(message));
    }
  }
  function serverError(status, detail) {
    if (typeof detail === 'string' && detail) return detail;
    if (status === 401) return 'Session expirée. Reconnectez-vous.';
    if (status === 429) return 'NathGPT est occupé. Réessayez dans un instant.';
    if (status === 504) return 'NathGPT a mis trop de temps à répondre.';
    return 'Impossible de contacter NathGPT.';
  }
  function updateAssistant(chat, message) {
    if (chat.id !== activeId) return;
    const nearBottom = $('messages').scrollHeight - $('messages').scrollTop - $('messages').clientHeight < 110;
    const row = [...$('messages').querySelectorAll('[data-message-id]')].find((node) => node.dataset.messageId === message.id);
    if (row && message.state === 'streaming') {
      let body = row.querySelector('.assistant-markdown');
      if (!body) { body = document.createElement('div'); body.className = 'message-text assistant-markdown'; row.querySelector('.message-body').append(body); }
      const displayContent = formattedMessage(chat, message);
      body.innerHTML = window.NathGPTMarkdown?.render(displayContent) || escapeHtml(displayContent);
      const status = row.querySelector('.assistant-status'); if (status && message.content) status.textContent = 'Rédige…';
      if (nearBottom) $('messages').scrollTop = $('messages').scrollHeight;
      return;
    }
    renderWorkspace();
  }
  // ----- Planche de stickers : formulaire avant l'envoi à Muse -----
  const normalizeText = (value) => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const isStickerRequest = (value) => /\b(?:st[iy]c?k?k?ers?|stikers?|autocollants?|planches? de)\b/.test(normalizeText(value));
  function stickerTheme(prompt) {
    const text = String(prompt).trim();
    // On garde l'article : « de la Ligue… » → « la Ligue… », « du foot » reste « du foot ».
    const theme = text.match(/th[eè]me\s*:?\s*(?:de\s+(?=la\s|l['’]))?(.+)$/i);
    if (theme) return theme[1].replace(/[.!?\s]+$/, '');
    return text
      .replace(/^\s*(?:\/image\s+)?(?:stp|svp|ok|alors)?[\s,]*(?:peux[- ]tu|tu peux)?\s*(?:g[ée]n[èeé]re[rz]?|cr[ée]e[rz]?|fais|faire|dessine[rz]?|fabrique[rz]?|r[ée]alise[rz]?)?\s*(?:-?moi)?\s*/i, '')
      .replace(/^(?:une?|des|la|les)?\s*(?:planches?\s+(?:de|d['’])\s*)?(?:st[iy]c?k?k?ers?|stikers?|autocollants?)\s*(?:sur|avec|de|du|des|pour|style\s+\S+)?\s*/i, '')
      .replace(/[.!?\s]+$/, '') || text;
  }
  const stickerChoice = (group) => document.querySelector(`#sticker-form [data-group="${group}"] .is-on`)?.dataset.value || '';
  function buildStickerPrompt() {
    const theme = $('sticker-theme').value.trim() || 'ton choix';
    let background = stickerChoice('background');
    if (background === 'custom') background = `de couleur ${$('sticker-color').value}`;
    else if (background === 'transparent') background = 'transparent (PNG sans fond)';
    const parts = [`Génère une planche de stickers style ${stickerChoice('style')} fond ${background} format ${stickerChoice('format')} ${stickerChoice('orientation')}`,
      `avec ${stickerChoice('count')} stickers`, 'propre'];
    if ($('sticker-outline').checked) parts.push('avec un contour blanc net autour de chaque sticker');
    if ($('sticker-cricut').checked) parts.push('et prête à découper avec une Cricut');
    const liaison = /^(?:du|des|de|d['’])(?:\s|$)/i.test(theme) || /^d['’]/i.test(theme) ? 'sur le thème' : 'sur le thème de';
    let prompt = `${parts.join(', ')} ${liaison} ${theme}.`;
    const extra = $('sticker-extra').value.trim();
    if (extra) prompt += ` Détails : ${extra}.`;
    if ($('sticker-separate').checked) prompt += ' Les stickers doivent être bien séparés les uns des autres, avec un espace vide régulier entre chacun : aucun sticker ne touche ni ne chevauche un autre, et rien n’est dessiné sur le fond entre eux (pas de décor, pas de motif, pas d’ombre).';
    if ($('sticker-natural').checked) prompt += ' Évite le rendu « fait par une IA » : pas d’effet trop lisse, brillant ou plastique, pas de dégradés exagérés, pas de lueurs, pas de texte inventé ou déformé ; un vrai style d’illustrateur, dessiné à la main, avec des couleurs naturelles et cohérentes sur toute la planche.';
    return prompt;
  }
  let stickerPreviewEdited = false;
  function refreshStickerPreview() { if (!stickerPreviewEdited) $('sticker-preview').value = buildStickerPrompt(); }
  function openStickerForm(prompt) {
    stickerPreviewEdited = false;
    $('sticker-theme').value = stickerTheme(prompt);
    $('sticker-extra').value = '';
    refreshStickerPreview();
    $('sticker-dialog').showModal();
    $('sticker-theme').focus();
  }
  $('sticker-form').addEventListener('click', (event) => {
    const chip = event.target.closest('.sticker-chips button');
    if (chip) {
      chip.parentElement.querySelectorAll('button').forEach((button) => button.classList.toggle('is-on', button === chip));
      if (chip.dataset.value === 'custom') $('sticker-color').click();
      refreshStickerPreview();
    }
    if (event.target.closest('[data-sticker-cancel]')) $('sticker-dialog').close();
    if (event.target.closest('[data-sticker-raw]')) { $('sticker-dialog').close(); sendMessage({ skipStickerForm: true }); }
  });
  $('sticker-form').addEventListener('input', (event) => {
    if (event.target.id === 'sticker-preview') { stickerPreviewEdited = true; return; }
    if (event.target.id === 'sticker-color') $('sticker-swatch').style.background = event.target.value;
    refreshStickerPreview();
  });
  $('sticker-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const finalPrompt = $('sticker-preview').value.trim() || buildStickerPrompt();
    $('sticker-dialog').close();
    const input = $('message-input');
    input.value = finalPrompt;
    input.dispatchEvent(new Event('input'));
    sendMessage({ skipStickerForm: true, forceImage: true });
  });

  async function sendMessage(options = {}) {
    const content = $('message-input').value.trim();
    if (!content || pendingRequest || preparingFiles) return;
    hideModeWarning();
    // Planche de stickers demandée en mode image : formulaire de réglages d'abord.
    if (!options.skipStickerForm && (mode === 'Image' || classifyPrompt(content).image) && isStickerRequest(content)) {
      openStickerForm(content);
      return;
    }
    const accountKey = account.key;
    const now = Date.now();
    const id = activeId || newId();
    // Vidéo : bouton « Vidéo » ou demande détectée. Image : bouton « Image » ou demande détectée.
    const intent = classifyPrompt(content);
    const videoTask = !options.forceImage && (mode === 'Video' || intent.video);
    const currentChat = chats.find((chat) => chat.id === id);
    const editTask = !videoTask && (editingImage || (mode !== 'Image' && looksLikeImageEdit(content, currentChat)));
    const imageTask = !videoTask && (editTask || Boolean(options.forceImage) || mode === 'Image' || intent.image);
    const sentPrompt = editTask ? editPrompt(content) : content;
    // Image à modifier : celle choisie avec « Modifier », sinon la dernière image de la conversation.
    const editImage = editTask ? (editingImageUrl || safeImages(lastImageMessage(currentChat) || {}).slice(-1)[0]?.url || null) : null;
    if (editingImage) stopImageEdit(false);
    const sending = attachments;
    if (videoTask && (sending.length > 4 || sending.some((file) => !String(file.type).startsWith('image/')))) {
      showComposerError('En mode vidéo, joins jusqu’à 4 images de référence (photos ou dessins).');
      return;
    }
    let files;
    preparingFiles = true;
    try { files = await encodeFiles(sending); }
    catch (error) { showComposerError(error.message); return; }
    finally { preparingFiles = false; }
    const message = { id: newId(), role: 'user', content, task: videoTask ? 'video' : (imageTask ? 'image' : 'chat'), edit: editTask || undefined, attachments: sending.map((file) => ({ name: file.name, size: file.size })), createdAt: now };
    const assistant = { id: newId(), role: 'assistant', content: '', task: message.task, state: 'streaming', createdAt: now, ...(videoTask ? { seconds: videoSeconds } : {}) };
    const existing = chats.find((chat) => chat.id === id);
    const title = content.split('\n')[0].slice(0, 45);
    const updated = existing ? { ...existing, messages: [...existing.messages, message, assistant], updatedAt: now } : { id, title, messages: [message, assistant], updatedAt: now };
    chats = [updated, ...chats.filter((chat) => chat.id !== id)];
    activeId = id;
    saveChats(id);
    $('message-input').value = ''; attachments = [];
    renderAll(); closeMenu(); $('message-input').focus();
    const controller = new AbortController();
    pendingRequest = controller;
    pendingRequestId = assistant.id;
    updateSendButton();
    let donePayload = {};
    try {
      const response = await fetch('/api/chat', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'text/event-stream' }, body: JSON.stringify({ prompt: sentPrompt, conversation_id: id, request_id: assistant.id, stream: true, mode: videoTask ? 'Video' : (imageTask ? 'Image' : 'Agent'), ...(videoTask ? { video_seconds: videoSeconds } : {}), ...(editImage ? { edit_image: editImage } : {}), ...(files.length ? { files } : {}) }), signal: controller.signal });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw serverFailure(serverError(response.status, payload.detail));
      }
      if (!response.body) throw new Error('Ce navigateur ne prend pas en charge le streaming.');
      let completed = false;
      for await (const event of parseSSE(response.body)) {
        let payload;
        try { payload = JSON.parse(event.data); } catch { continue; }
        if (event.event === 'delta') assistant.content += String(payload.text || '');
        else if (event.event === 'replace') assistant.content = String(payload.text || '');
        else if (event.event === 'image') {
          assistant.images = [...safeImages(assistant), { url: String(payload.url || ''), filename: String(payload.filename || '') }];
          if (updated.id === activeId) renderWorkspace();
          continue;
        }
        else if (event.event === 'video') {
          assistant.videos = [...safeVideos(assistant), { url: String(payload.url || ''), filename: String(payload.filename || '') }];
          if (updated.id === activeId) renderWorkspace();
          continue;
        }
        else if (event.event === 'queue') {
          // position = demandes devant la tienne, génération en cours comprise ; 0 = c'est ton tour.
          assistant.queue = Number(payload.position) > 0 || payload.busy ? { position: Number(payload.position) || 0, running: payload.running || null, busy: Boolean(payload.busy) } : null;
          setVideoStatus(updated, assistant);
          continue;
        }
        else if (event.event === 'progress') {
          assistant.progress = { step: String(payload.step || ''), scene: Number(payload.scene) || 0, total: Number(payload.total) || 3 };
          if (typeof payload.preview === 'string' && SKETCH_RE.test(payload.preview)) assistant.preview = payload.preview;
          if (payload.step === 'restart') {
            delete assistant.preview;
            [...$('messages').querySelectorAll(`[data-message-id="${CSS.escape(assistant.id)}"] .video-sketch`)].forEach((node) => node.remove());
          }
          setVideoStatus(updated, assistant);
          continue;
        }
        else if (event.event === 'error') throw serverFailure(serverError(502, payload.message));
        else if (event.event === 'done') {
          donePayload = payload || {};
          completed = true;
          break;
        }
        else continue;
        updateAssistant(updated, assistant);
      }
      if (!completed) throw new Error('La réponse a été interrompue.');
      await finishReply();
    } catch (error) {
      if (leavingPage) return;   // l'app se ferme : la génération continue sur le serveur
      if (error.name === 'AbortError') {
        assistant.error = 'Réponse arrêtée.';
        api('/api/chat/stop', { method: 'POST', body: JSON.stringify({ request_id: assistant.id }) }).catch(() => {});
      }
      else if (error.fromServer) assistant.error = error.message;
      else {
        // Connexion coupée (« Load failed », app en arrière-plan…) : le serveur a continué, on récupère la réponse.
        try {
          const result = await recoverReply(assistant.id, controller.signal, (partial) => applyResult(partial));
          if (!result) throw error;
          applyResult(result);
          if (result.error) throw serverFailure(serverError(502, result.error.message));
          donePayload = result.done || {};
          await finishReply();
        } catch (failure) {
          assistant.error = failure.name === 'AbortError' ? 'Réponse arrêtée.' : (failure.message || 'Connexion interrompue.');
        }
      }
    } finally {
      if (!leavingPage) {
        assistant.state = 'done';
        assistant.queue = null;
        delete assistant.preview;   // aperçu temporaire : jamais gardé dans l'historique
        pendingRequest = null;
        pendingRequestId = null;
        saveChats(updated.id); updateAssistant(updated, assistant); updateSendButton();
      }
    }
    function applyResult(result) {
      assistant.content = String(result.answer || '');
      assistant.images = safeImages({ images: (result.images || []).map((image) => ({ url: String(image?.url || ''), filename: String(image?.filename || '') })) });
      assistant.videos = safeVideos({ videos: (result.videos || []).map((video) => ({ url: String(video?.url || ''), filename: String(video?.filename || '') })) });
      if (updated.id === activeId) renderWorkspace();
    }
    async function finishReply() {
      const imageCount = safeImages(assistant).length;
      const videoCount = safeVideos(assistant).length;
      if (!displayAssistantContent(assistant.content).trim() && !imageCount && !videoCount) throw serverFailure('NathGPT a renvoyé une réponse vide.');
      if (videoTask && !videoCount) throw serverFailure('Muse a répondu sans vidéo. Elle n’a pas été comptée : réessaie.');
      if (videoTask) refreshVideoQuota();
      recordUsage(accountKey, content, assistant.content, donePayload);
      notifyIfHidden(videoCount ? 'Ta vidéo est prête' : (imageCount ? 'Ton image est prête' : 'Réponse de NathGPT'), imageCount ? title : displayAssistantContent(assistant.content).replace(/\s+/g, ' ').slice(0, 140), id);
    }
  }
  let pendingRequestId = null;
  // App en arrière-plan pendant une réponse : le serveur enverra une notification push à la fin.
  document.addEventListener('visibilitychange', () => {
    if (!pendingRequestId) return;
    fetch('/api/chat/visibility', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id: pendingRequestId, hidden: document.visibilityState === 'hidden' }) }).catch(() => {});
  });
  // Fichiers joints : lus en base64 puis envoyés avec le message jusqu'à ChatGPT.
  const MAX_FILE_BYTES = 15 * 1024 * 1024;
  const MAX_FILES_TOTAL_BYTES = 25 * 1024 * 1024;
  function readAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',', 2)[1] || '');
      reader.onerror = () => reject(new Error(`Impossible de lire « ${file.name} ».`));
      reader.readAsDataURL(file);
    });
  }
  async function encodeFiles(list) {
    let total = 0;
    for (const file of list) {
      if (!file.size) throw new Error(`« ${file.name} » est vide.`);
      if (file.size > MAX_FILE_BYTES) throw new Error(`« ${file.name} » dépasse 15 Mo.`);
      total += file.size;
    }
    if (total > MAX_FILES_TOTAL_BYTES) throw new Error('Fichiers trop volumineux : 25 Mo maximum au total.');
    return Promise.all(list.map(async (file) => ({ name: file.name, type: file.type || '', base64: await readAsBase64(file) })));
  }
  function showComposerError(text) {
    const note = document.createElement('p');
    note.textContent = text;
    modeWarning.replaceChildren(note);
    modeWarning.hidden = false;
  }
  function serverFailure(message) {
    const error = new Error(message);
    error.fromServer = true;
    return error;
  }
  // Réponses encore « en cours » au retour dans l'app (fermée pendant la génération) : on les reprend.
  const resuming = new Set();
  function resumePending() {
    for (const chat of chats) {
      for (const message of chat.messages || []) {
        if (message.role !== 'assistant' || message.state !== 'streaming' || message.id === pendingRequestId || resuming.has(message.id)) continue;
        resuming.add(message.id);
        resumeReply(chat.id, message.id).finally(() => resuming.delete(message.id));
      }
    }
  }
  async function resumeReply(chatId, messageId) {
    const find = () => {
      const chat = chats.find((item) => item.id === chatId);
      return [chat, chat?.messages.find((item) => item.id === messageId)];
    };
    const apply = (result) => {
      const [chat, message] = find();
      if (!chat || !message) return;
      message.content = String(result.answer || '');
      message.images = safeImages({ images: (result.images || []).map((image) => ({ url: String(image?.url || ''), filename: String(image?.filename || '') })) });
      message.videos = safeVideos({ videos: (result.videos || []).map((video) => ({ url: String(video?.url || ''), filename: String(video?.filename || '') })) });
      const progress = result.progress;
      if (progress && typeof progress === 'object') {
        message.progress = { step: String(progress.step || ''), scene: Number(progress.scene) || 0, total: Number(progress.total) || 3 };
        if (typeof progress.preview === 'string' && SKETCH_RE.test(progress.preview)) message.preview = progress.preview;
      }
      const queue = result.queue;
      message.queue = queue && (Number(queue.position) > 0 || queue.busy) ? { position: Number(queue.position) || 0, running: queue.running || null, busy: Boolean(queue.busy) } : null;
      if (chat.id === activeId) { if (message.content || message.images.length || message.videos.length) renderWorkspace(); else setVideoStatus(chat, message); }
    };
    let result = null;
    try { result = await recoverReply(messageId, new AbortController().signal, apply, 45 * 60 * 1000); } catch { result = null; }
    const [chat, message] = find();
    if (!chat || !message || message.state !== 'streaming') return;
    if (result) {
      apply(result);
      const empty = !displayAssistantContent(message.content).trim() && !message.images.length && !message.videos.length;
      if (result.error) message.error = String(result.error.message || 'La réponse a échoué.');
      else if (message.task === 'video' && !message.videos.length) message.error = 'Muse a répondu sans vidéo. Elle n’a pas été comptée : réessaie.';
      else if (empty) message.error = 'NathGPT a renvoyé une réponse vide.';
      if (message.task === 'video') refreshVideoQuota();
    } else {
      message.error = 'Réponse interrompue.';
    }
    message.state = 'done';
    message.queue = null;
    delete message.progress;
    delete message.preview;
    saveChats(chatId);
    if (chatId === activeId) renderWorkspace();
    renderAll();
  }
  // Interroge le serveur jusqu'à la fin de la réponse. null si le serveur ne la connaît pas.
  async function recoverReply(requestId, signal, onPartial, maxMs = 6 * 60 * 1000) {
    const deadline = Date.now() + maxMs;
    while (Date.now() < deadline) {
      if (signal.aborted) throw new DOMException('Réponse arrêtée.', 'AbortError');
      try {
        const result = await api(`/api/chat/result/${encodeURIComponent(requestId)}`);
        if (result.finished) return result;
        onPartial(result);
      } catch (error) {
        if (error.status === 404 || error.status === 401) return null;
        /* réseau encore coupé (app en veille) : on réessaie */
      }
      await wait(2500);
    }
    return null;
  }
  function showVoiceError(message) {
    $('voice-error').textContent = message;
    $('voice-error').hidden = !message;
  }
  function enterCallFullscreen() {
    try { $('voice-panel').requestFullscreen?.()?.catch?.(() => {}); } catch { /* l'interface couvre déjà la fenêtre */ }
  }
  function leaveCallFullscreen() {
    if (document.fullscreenElement !== $('voice-panel')) return;
    try { document.exitFullscreen?.()?.catch?.(() => {}); } catch { /* fermeture visuelle déjà effectuée */ }
  }
  function setVoiceDirection(direction) {
    const value = Math.max(-1, Math.min(1, Number(direction) || 0));
    document.querySelectorAll('[data-call-direction]').forEach((button) => {
      const selected = Number(button.dataset.callDirection) === value;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    window.NathGPTRings?.setCallDirection(value);
  }
  function finishVoice() {
    if (!voiceActive) return;
    const shouldSend = voiceShouldSend;
    const spoken = voiceTranscript.trim();
    voiceActive = false;
    voiceShouldSend = false;
    recognition = null;
    window.NathGPTVoice?.stop();
    window.NathGPTRings?.setCallState('idle');
    $('voice-panel').classList.remove('is-listening');
    if (voiceFailure) {
      $('voice-transcript').textContent = 'Dictée interrompue';
      $('voice-finish').disabled = true;
      return;
    }
    $('voice-panel').hidden = true;
    leaveCallFullscreen();
    window.NathGPTRings?.unmountCallRing();
    $('voice-finish').disabled = false;
    if (shouldSend && spoken) {
      $('message-input').value = [voiceBaseDraft, spoken].filter(Boolean).join(' ');
      $('message-input').dispatchEvent(new Event('input', { bubbles: true }));
      sendMessage();
    } else $('message-input').focus();
  }
  function cancelVoice() {
    voiceShouldSend = false;
    if (recognition) { try { recognition.abort(); } catch { /* déjà arrêtée */ } }
    voiceFailure = false;
    finishVoice();
    window.NathGPTVoice?.stop();
    window.NathGPTRings?.unmountCallRing();
    $('voice-panel').hidden = true;
    leaveCallFullscreen();
    $('voice-panel').classList.remove('is-listening');
    $('voice-finish').disabled = false;
  }
  function startVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    $('voice-panel').hidden = false;
    enterCallFullscreen();
    window.NathGPTRings?.mountCallRing();
    window.NathGPTRings?.setCallState('listening');
    setVoiceDirection(0);
    $('voice-transcript').textContent = 'Je vous écoute…';
    $('voice-hint').textContent = 'Parlez en français, puis terminez pour envoyer. La transcription peut utiliser le service vocal du navigateur.';
    showVoiceError('');
    if (!SpeechRecognition || !window.NathGPTVoice?.supported || !navigator.mediaDevices?.getUserMedia) {
      $('voice-transcript').textContent = 'Dictée indisponible';
      $('voice-hint').textContent = 'Ouvrez le site sur localhost dans un navigateur compatible.';
      $('voice-finish').disabled = true;
      showVoiceError('Ce navigateur ne prend pas en charge la reconnaissance vocale et le microphone sur cette page.');
      return;
    }
    voiceActive = true;
    voiceShouldSend = true;
    voiceFailure = false;
    $('voice-panel').classList.add('is-listening');
    window.NathGPTRings?.setCallState('listening');
    voiceTranscript = '';
    voiceBaseDraft = $('message-input').value.trim();
    recognition = new SpeechRecognition();
    recognition.lang = 'fr-FR';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      voiceTranscript = Array.from(event.results, (result) => result[0]?.transcript || '').join(' ').trim();
      $('voice-transcript').textContent = voiceTranscript || 'Je vous écoute…';
    };
    recognition.onerror = (event) => {
      voiceShouldSend = false;
      voiceFailure = true;
      const errors = { 'not-allowed': 'Autorisez le microphone pour utiliser la dictée.', 'audio-capture': 'Aucun microphone disponible.', network: 'La transcription vocale du navigateur est indisponible.' };
      showVoiceError(errors[event.error] || 'La dictée vocale a été interrompue.');
    };
    recognition.onend = finishVoice;
    try {
      const microphone = window.NathGPTVoice.start();
      microphone.then((stream) => {
        if (!stream && voiceActive) {
          voiceShouldSend = false;
          voiceFailure = true;
          showVoiceError('Impossible d’accéder au microphone. Vérifiez son autorisation.');
          recognition?.abort();
        }
      }).catch(() => { if (voiceActive) { voiceShouldSend = false; voiceFailure = true; recognition?.abort(); } });
      recognition.start();
    } catch {
      voiceShouldSend = false;
      voiceFailure = true;
      showVoiceError('Impossible de démarrer la dictée vocale.');
      finishVoice();
    }
  }
  window.NathGPT = { stop() { pendingRequest?.abort(); } };

  $('new-chat').addEventListener('click', newChat);
  $('topbar-new').addEventListener('click', newChat);
  $('chat-list').addEventListener('click', (event) => {
    const select = event.target.closest('[data-select-chat]');
    const remove = event.target.closest('[data-delete-chat]');
    if (select) { activeId = select.dataset.selectChat; renderAll(); closeSidebar(); }
    if (remove) {
      const removedId = remove.dataset.deleteChat;
      chats = chats.filter((chat) => chat.id !== removedId); if (activeId === removedId) activeId = null;
      dirtyChats.delete(removedId); saveChats(); renderAll();
      api(`/api/conversations/${encodeURIComponent(removedId)}`, { method: 'DELETE' }).catch(() => {});
    }
  });
  $('search-toggle').addEventListener('click', () => { $('search-input').hidden = !$('search-input').hidden; if (!$('search-input').hidden) $('search-input').focus(); else { $('search-input').value = ''; renderSidebar(); } });
  $('search-input').addEventListener('input', renderSidebar);
  $('message-input').addEventListener('input', () => { const input = $('message-input'); input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 180)}px`; hideModeWarning(); updateSendButton(); });
  $('message-input').addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); sendMessage(); } });
  $('send-button').addEventListener('click', () => { if (pendingRequest) pendingRequest.abort(); else sendMessage(); });
  $('usage-cost').addEventListener('click', () => {
    const opening = $('usage-info').hidden;
    closeMenu();
    $('usage-info').hidden = !opening;
    $('usage-cost').setAttribute('aria-expanded', String(opening));
  });
  document.addEventListener('pointerdown', (event) => { if (!event.target.closest('.usage-wrap')) closeUsageInfo(); });
  $('messages').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-copy-message]');
    if (!button) return;
    const chat = chats.find((item) => item.id === activeId);
    const message = chat?.messages.find((item) => item.id === button.dataset.copyMessage);
    if (!message?.content) return;
    try { await navigator.clipboard.writeText(formattedMessage(chat, message)); button.textContent = 'Copié'; setTimeout(() => { button.innerHTML = `${icon('copy', 14)} Copier`; }, 1600); }
    catch { button.textContent = 'Copie indisponible'; }
  });
  voiceTrigger.addEventListener('click', startVoice);
  $('voice-finish').addEventListener('click', () => { if (recognition && voiceActive) { $('voice-finish').disabled = true; recognition.stop(); } });
  $('voice-cancel').addEventListener('click', cancelVoice);
  document.querySelector('.voice-direction-preview').addEventListener('click', (event) => {
    const button = event.target.closest('[data-call-direction]');
    if (button) setVoiceDirection(button.dataset.callDirection);
  });
  $('add-file').addEventListener('click', () => $('file-input').click());
  $('file-input').addEventListener('change', (event) => { attachments = [...attachments, ...Array.from(event.target.files || [])].slice(0, 5); event.target.value = ''; renderAttachments(); });
  $('attachments').addEventListener('click', (event) => { const button = event.target.closest('[data-remove-file]'); if (button) { attachments.splice(Number(button.dataset.removeFile), 1); renderAttachments(); } });
  $('open-sidebar').addEventListener('click', () => { $('sidebar').classList.add('sidebar-open'); $('sidebar-scrim').hidden = false; });
  $('close-sidebar').addEventListener('click', closeSidebar);
  $('sidebar-scrim').addEventListener('click', closeSidebar);

  function closeMenu() {
    openMenu = '';
    for (const name of ['profile']) { $(`${name}-menu`).hidden = true; $(`${name}-button`).setAttribute('aria-expanded', 'false'); }
  }
  let videoLeft = null;
  let videoUnlimited = false;
  let videoSeconds = 10;
  function videoPlaceholder() {
    if (videoUnlimited) return 'Décris la vidéo à créer… (illimité pour toi)';
    if (videoLeft === 0) return 'Plus de vidéo dispo pour l’instant : regarde « Utilisation »';
    const cost = videoSeconds / 10;
    if (typeof videoLeft === 'number' && videoLeft < cost) return `Il te reste ${videoLeft} vidéo${videoLeft > 1 ? 's' : ''} : ${videoSeconds} s en coûte ${cost}`;
    return `Décris la vidéo à créer…${typeof videoLeft === 'number' ? ` (il t’en reste ${videoLeft}${cost > 1 ? `, ${videoSeconds} s en coûte ${cost}` : ''})` : ''}`;
  }
  async function refreshVideoQuota() {
    try {
      const data = await api('/api/usage');
      const windows = Object.values(data.usage?.video || {});
      const lefts = windows.map((item) => (typeof item.left === 'number' ? item.left + (Number(item.tickets) || 0) : null)).filter((value) => typeof value === 'number');
      videoUnlimited = windows.length > 0 && windows.every((item) => item.unlimited);
      videoLeft = lefts.length ? Math.min(...lefts) : null;
    } catch { videoLeft = null; videoUnlimited = false; }
    $('video-toggle').dataset.left = videoLeft === null ? '' : String(videoLeft);
    $('video-toggle').title = videoUnlimited ? 'Créer une vidéo avec Muse (illimité)' : (videoLeft === 0 ? 'Plus de vidéo dispo pour l’instant' : 'Créer une vidéo avec Muse');
    if (mode === 'Video') $('message-input').placeholder = videoPlaceholder();
  }
  function setMode(next) {
    if (editingImage) stopImageEdit(false);
    mode = next === 'Image' || next === 'Video' ? next : 'Agent';
    for (const [id, value] of [['image-toggle', 'Image'], ['video-toggle', 'Video']]) {
      $(id).setAttribute('aria-pressed', String(mode === value));
      $(id).classList.toggle('is-on', mode === value);
    }
    $('message-input').placeholder = mode === 'Image' ? 'Décris l’image à créer…' : (mode === 'Video' ? videoPlaceholder() : 'Écris à NathGPT…');
    $('video-options').hidden = mode !== 'Video';
    if (mode === 'Video') refreshVideoQuota();
    hideModeWarning();
    closeMenu();
    $('message-input').focus();
  }
  $('image-toggle').addEventListener('click', () => setMode(mode === 'Image' ? 'Agent' : 'Image'));
  $('video-toggle').addEventListener('click', () => setMode(mode === 'Video' ? 'Agent' : 'Video'));
  $('video-options').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-seconds]');
    if (chip) {
      videoSeconds = [10, 20, 30, 40, 50, 60].includes(Number(chip.dataset.seconds)) ? Number(chip.dataset.seconds) : 10;
      if (mode === 'Video') $('message-input').placeholder = videoPlaceholder();
      $('video-options').querySelectorAll('[data-seconds]').forEach((button) => button.classList.toggle('is-on', button === chip));
      return;
    }
    if (event.target.closest('#video-ref')) {
      $('file-input').accept = 'image/*';
      $('file-input').click();
      setTimeout(() => { $('file-input').accept = ''; }, 1500);
    }
  });

  // ----- Menu « Utilisation » (façon Claude) -----
  const USAGE_KINDS = [['chat', 'Messages'], ['image', 'Images'], ['video', 'Vidéos']];
  const LIMIT_KINDS = [...USAGE_KINDS, ['autopost', 'Publications auto']];   // réglables dans l'Admin seulement
  function formatReset(seconds) {
    const ms = seconds * 1000 - Date.now();
    if (ms <= 0) return 'maintenant';
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    if (hours < 24) return hours ? `dans ${hours} h ${String(minutes).padStart(2, '0')}` : `dans ${minutes} min`;
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date(seconds * 1000));
  }
  function usageRow(label, info) {
    if (!info) return '';
    const used = Number(info.used) || 0;
    if (info.unlimited) {
      return `<div class="usage-row"><div class="usage-row-head"><span>${label}</span><span class="usage-num">Illimité</span></div><div class="usage-bar is-unlimited"><span></span></div><small>${used} utilisé${used > 1 ? 's' : ''}</small></div>`;
    }
    const limit = Number(info.limit) || 0;
    const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100;
    const tone = pct >= 100 ? 'bad' : (pct >= 80 ? 'busy' : '');
    return `<div class="usage-row"><div class="usage-row-head"><span>${label}</span><span class="usage-num">${used} / ${limit}</span></div><div class="usage-bar ${tone}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="transform:scaleX(${pct / 100})"></span></div><small>${pct} % utilisés · remise à zéro ${escapeHtml(formatReset(info.reset))}</small></div>`;
  }
  function ticketLine(info) {
    const n = Number(info?.tickets) || 0;
    return n > 0 ? `<p class="usage-tickets">${icon('gauge', 14)} ${n} ticket${n > 1 ? 's' : ''} en plus · utilisé${n > 1 ? 's' : ''} quand la limite est atteinte</p>` : '';
  }
  function renderUsageDialog(data) {
    const usage = data?.usage || {};
    $('usage-body').innerHTML = USAGE_KINDS.map(([kind, label]) => `<section class="usage-kind"><h3>${label}</h3>${usageRow('Aujourd’hui', usage[kind]?.jour)}${usageRow('Cette semaine', usage[kind]?.semaine)}${ticketLine(usage[kind]?.jour)}</section>`).join('')
      + '<p class="usage-note">Chaque tranche de 10 s compte pour une vidéo : 40 s = 4 vidéos. Les vidéos sont gardées 1 h et les images 4 h.</p>';
  }
  async function openUsage() {
    closeMenu();
    $('usage-body').innerHTML = '<p class="admin-empty">Chargement…</p>';
    $('usage-dialog').showModal();
    try { renderUsageDialog(await api('/api/usage')); }
    catch (error) { $('usage-body').innerHTML = `<p class="admin-empty">${escapeHtml(error.message)}</p>`; }
  }
  $('usage-button').addEventListener('click', openUsage);

  // ----- Galerie « Mes créations » -----
  let galleryItems = [];
  let galleryFilter = 'all';
  let galleryTimer = null;
  function formatLeft(expires) {
    const ms = expires * 1000 - Date.now();
    if (ms <= 0) return 'supprimée';
    const total = Math.max(1, Math.ceil(ms / 60000));
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    return hours ? `supprimée dans ${hours} h ${String(minutes).padStart(2, '0')}` : `supprimée dans ${minutes} min`;
  }
  function renderGallery() {
    const now = Date.now() / 1000;
    const items = galleryItems.filter((item) => item.expires > now && (galleryFilter === 'all' || item.kind === galleryFilter));
    if (!items.length) {
      $('gallery-grid').innerHTML = `<p class="admin-empty gallery-empty">${galleryItems.length ? 'Rien dans ce filtre' : 'Rien pour l’instant : tes images et vidéos apparaîtront ici'}</p>`;
      return;
    }
    $('gallery-grid').innerHTML = items.map((item) => {
      const url = escapeHtml(item.url);
      const media = item.kind === 'video'
        ? `<video src="${url}#t=0.5" muted playsinline preload="metadata" controls></video>`
        : `<img src="${url}" alt="${escapeHtml(item.prompt || 'Image générée')}" loading="lazy">`;
      const urgent = item.expires - now < 15 * 60;
      const hasChat = item.conversation_id && chats.some((chat) => chat.id === item.conversation_id);
      return `<figure class="gallery-item">${media}<figcaption>
        <span class="gallery-kind">${item.kind === 'video' ? 'Vidéo' : 'Image'}</span>
        <p>${escapeHtml(item.prompt || 'Sans description')}</p>
        <small class="gallery-left${urgent ? ' is-urgent' : ''}" data-expires="${Number(item.expires)}">${formatLeft(item.expires)}</small>
        <div class="gallery-actions"><a href="${url}" download>Télécharger</a>${hasChat ? `<button type="button" data-gallery-chat="${escapeHtml(item.conversation_id)}" title="Ouvrir la conversation">Ouvrir</button>` : ''}</div>
      </figcaption></figure>`;
    }).join('');
  }
  function tickGallery() {
    const now = Date.now() / 1000;
    let expired = false;
    $('gallery-grid').querySelectorAll('[data-expires]').forEach((node) => {
      const expires = Number(node.dataset.expires);
      node.textContent = formatLeft(expires);
      node.classList.toggle('is-urgent', expires - now < 15 * 60);
      if (expires <= now) expired = true;
    });
    if (expired) renderGallery();
  }
  async function openGallery() {
    closeMenu();
    $('gallery-grid').innerHTML = '<p class="admin-empty gallery-empty">Chargement…</p>';
    $('gallery-dialog').showModal();
    try {
      galleryItems = (await api('/api/gallery')).items || [];
      renderGallery();
    } catch (error) { $('gallery-grid').innerHTML = `<p class="admin-empty gallery-empty">${escapeHtml(error.message)}</p>`; }
    clearInterval(galleryTimer);
    galleryTimer = setInterval(tickGallery, 30000);
  }
  $('gallery-button').addEventListener('click', openGallery);
  $('gallery-close').addEventListener('click', () => $('gallery-dialog').close());
  $('gallery-dialog').addEventListener('close', () => { clearInterval(galleryTimer); $('gallery-grid').querySelectorAll('video').forEach((video) => video.pause()); });
  $('gallery-dialog').addEventListener('click', (event) => {
    if (event.target === $('gallery-dialog')) { $('gallery-dialog').close(); return; }
    const chip = event.target.closest('[data-filter]');
    if (chip) {
      galleryFilter = chip.dataset.filter;
      $('gallery-filter').querySelectorAll('[data-filter]').forEach((button) => button.classList.toggle('is-on', button === chip));
      renderGallery();
      return;
    }
    const chatButton = event.target.closest('[data-gallery-chat]');
    if (chatButton && chats.some((chat) => chat.id === chatButton.dataset.galleryChat)) {
      $('gallery-dialog').close();
      activeId = chatButton.dataset.galleryChat;
      renderAll();
    }
  });
  $('usage-close').addEventListener('click', () => $('usage-dialog').close());
  $('usage-dialog').addEventListener('click', (event) => { if (event.target === $('usage-dialog')) $('usage-dialog').close(); });
  // « Modifier » sous une image : le prochain message décrit la modification à appliquer.
  function startImageEdit(button) {
    setMode('Agent');
    editingImage = true;
    const figure = button.closest('.generated-image');
    editingImageUrl = figure?.querySelector('[data-image-open]')?.dataset.imageOpen || null;
    document.querySelectorAll('.generated-image.is-editing').forEach((figure) => figure.classList.remove('is-editing'));
    button.closest('.generated-image')?.classList.add('is-editing');
    $('edit-banner').hidden = false;
    $('message-input').placeholder = 'Décris la modification (ex. « mets le fond en bleu »)…';
    $('message-input').focus();
  }
  function stopImageEdit(focus = true) {
    editingImage = false;
    editingImageUrl = null;
    $('edit-banner').hidden = true;
    document.querySelectorAll('.generated-image.is-editing').forEach((figure) => figure.classList.remove('is-editing'));
    $('message-input').placeholder = mode === 'Image' ? 'Décris l’image à créer…' : (mode === 'Video' ? videoPlaceholder() : 'Écris à NathGPT…');
    if (focus) $('message-input').focus();
  }
  $('edit-cancel').addEventListener('click', () => stopImageEdit());
  document.querySelector('.suggestions')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-suggest]');
    if (!button) return;
    const input = $('message-input');
    input.value = button.dataset.suggest;
    input.dispatchEvent(new Event('input'));
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });
  function toggleMenu(name) { const next = openMenu === name ? '' : name; closeMenu(); closeUsageInfo(); if (next) { openMenu = next; $(`${next}-menu`).hidden = false; $(`${next}-button`).setAttribute('aria-expanded', 'true'); } }
  for (const name of ['profile']) $(`${name}-button`).addEventListener('click', () => toggleMenu(name));
  document.addEventListener('pointerdown', (event) => { if (openMenu && !event.target.closest('[data-menu]')) closeMenu(); });
  $('logout-button').addEventListener('click', () => {
    pendingRequest?.abort();
    hideModeWarning();
    closeUsageInfo();
    clearTimeout(syncTimer);
    if (dirtyChats.size) flushChats();
    api('/api/session/logout', { method: 'POST' }).catch(() => {});
    closeAdmin();
    closeCricut();
    cricutJob = null;
    account = null; chats = []; activeId = null; dirtyChats.clear(); closeMenu(); showAuth();
  });

  // Administration : écran de la VM, état, logs et relance de NathGPT (comptes is_admin uniquement).
  let adminTimer = 0;
  let adminShot = '';
  let adminRestartArmed = 0;
  function formatDuration(seconds) {
    const days = Math.floor(seconds / 86400), hours = Math.floor(seconds % 86400 / 3600), minutes = Math.floor(seconds % 3600 / 60);
    return days ? `${days} j ${hours} h` : hours ? `${hours} h ${minutes} min` : `${minutes} min`;
  }
  function adminMessage(text, tone = '') {
    $('admin-message').textContent = text;
    $('admin-message').className = `admin-message ${tone}`;
    $('admin-message').hidden = !text;
  }
  function renderAdminStatus(data) {
    const vm = data.vm || {};
    const memory = vm.memory?.total ? `${((vm.memory.total - vm.memory.available) / 1073741824).toFixed(1)} / ${(vm.memory.total / 1073741824).toFixed(1)} Go` : '—';
    const chips = data.online ? [
      ['API', 'En ligne', 'ok'],
      ['Chromium', vm.chromium ? 'Ouvert' : 'Arrêté', vm.chromium ? 'ok' : 'bad'],
      ['État', vm.busy ? `Génère ${vm.current?.kind === 'cricut' ? '(Cricut) ' : ''}depuis ${formatDuration(Number(vm.current?.since) || 0)}` : 'Libre', vm.busy ? 'busy' : 'ok'],
      ['Actif depuis', formatDuration(Number(vm.uptime) || 0), ''],
      ['Mémoire', memory, ''],
      ['Charge', Array.isArray(vm.load) ? vm.load.join(' · ') : '—', ''],
    ] : [['API', data.message || 'Hors ligne', 'bad']];
    if (vm.disk?.total) {
      // Espace disque de la VM : rouge sous 2 Go libres, orange sous 5 Go.
      const gb = (bytes) => (bytes / 1073741824).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
      const tone = vm.disk.free < 2 * 1073741824 ? 'bad' : vm.disk.free < 5 * 1073741824 ? 'busy' : 'ok';
      chips.push(['Disque VM libre', `${gb(vm.disk.free)} Go sur ${gb(vm.disk.total)} Go`, tone]);
      chips.push(['Images (4 h)', `${(vm.disk.images / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`, '']);
    }
    $('admin-release').hidden = !(data.online && vm.busy);
    $('admin-status').innerHTML = chips.map(([label, value, tone]) => `<div class="admin-chip ${tone}"><small>${escapeHtml(label)}</small><strong>${escapeHtml(value)}</strong></div>`).join('');
    return Boolean(data.online);
  }
  async function refreshAdminStatus() {
    try { return renderAdminStatus(await api('/api/admin/status')); }
    catch (error) { renderAdminStatus({ online: false, message: error.message }); return false; }
  }
  async function refreshAdminScreen() {
    try {
      const response = await fetch('/api/admin/screenshot', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(serverError(response.status, (await response.json().catch(() => ({}))).detail));
      const url = URL.createObjectURL(await response.blob());
      if (adminShot) URL.revokeObjectURL(adminShot);
      adminShot = url;
      $('admin-screen').src = url;
      $('admin-screen').hidden = false;
      $('admin-screen-caption').textContent = `Écran de la VM · ${new Date().toLocaleTimeString('fr-FR')}`;
    } catch (error) {
      $('admin-screen-caption').textContent = `Écran indisponible : ${error.message}`;
    }
  }
  async function refreshAdminLogs() {
    if (!$('admin-logs-box').open) return;
    try {
      const { lines } = await api('/api/admin/logs');
      const box = $('admin-logs');
      const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 30;
      box.textContent = lines.length ? lines.join('\n') : 'Aucun log.';
      if (atBottom) box.scrollTop = box.scrollHeight;
    } catch (error) { $('admin-logs').textContent = error.message; }
  }
  function formatAgo(seconds) {
    if (!seconds) return 'jamais utilisé';
    const diff = Math.max(0, Date.now() / 1000 - seconds);
    return diff < 60 ? 'à l’instant' : `il y a ${formatDuration(diff)}`;
  }
  function renderMuse(data) {
    const accounts = data.accounts || [];
    const pinned = data.pinned || null;
    $('muse-pin').innerHTML = [['', 'Auto'], ...accounts.filter((item) => (item.valide !== false && !item.pause) || item.nom === pinned).map((item) => [item.nom, item.nom])]
      .map(([name, label]) => `<button type="button" data-muse-pin="${escapeHtml(name)}" class="${(pinned || '') === name ? 'is-active' : ''}">${escapeHtml(label)}</button>`).join('');
    $('muse-meta').textContent = `Modèle ${data.model || 'NGT2'} · ${data.rotation === 'intelligent' ? 'choix intelligent du compte' : data.rotation === 'requete' ? 'alternance à chaque message' : data.rotation === 'aucune' ? 'alternance désactivée' : 'alternance par conversation'}`;
    if (!accounts.length) {
      $('muse-accounts').innerHTML = '<p class="admin-empty">Aucun compte Muse. Ajoute-en un avec <strong>08_CONNEXION_MUSE.bat</strong> sur ton PC.</p>';
      return;
    }
    const clampPct = (value) => (typeof value === 'number' ? Math.max(0, Math.min(100, value)) : null);
    const pctLabel = (value) => (value > 0 && value < 1 ? '< 1' : String(Math.round(value)));
    const toneOf = (value) => (value < 15 ? 'bad' : value < 40 ? 'busy' : 'ok');
    // Une barre : la semaine (remise à zéro chaque semaine) ou les tokens en plus (ne reviennent pas).
    const bar = (label, value, note) => value === null ? '' : `<div class="muse-bar"><div class="muse-bar-head"><span>${label}</span><strong>${pctLabel(value)} % restant</strong></div><div class="muse-gauge ${toneOf(value)}"><span style="width:${value > 0 ? Math.max(value, 1) : 0}%"></span></div>${note ? `<small>${note}</small>` : ''}</div>`;
    const when = (seconds) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date(seconds * 1000));
    const day = (seconds) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(new Date(seconds * 1000));
    // Estimation : au rythme des dernières heures, les comptes tiendront-ils jusqu'à leur remise à zéro ?
    const estimate = data.estimate || {};
    const rate = typeof estimate.vitesse_h === 'number' ? estimate.vitesse_h.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '';
    const estimateText = {
      insuffisant: ['bad', `Les comptes ne suffiront pas : au rythme actuel (${rate} % par heure), ils seront vides vers ${estimate.vide_le ? when(estimate.vide_le) : '?'}${estimate.prochain_reset ? `, avant la remise à zéro du ${day(estimate.prochain_reset)}` : ''}. Ajoute un compte ou ralentis les vidéos.`],
      suffit: ['ok', `Ça tiendra : au rythme actuel (${rate} % par heure), les comptes arriveront à la remise à zéro du ${estimate.prochain_reset ? day(estimate.prochain_reset) : '?'}${typeof estimate.reste_moyen_pct === 'number' ? ` avec environ ${Math.round(estimate.reste_moyen_pct)} % restant chacun` : ''}.`],
      relais: ['busy', `Le quota de la semaine sera vide vers ${estimate.vide_le ? when(estimate.vide_le) : '?'}${estimate.prochain_reset ? `, avant la remise à zéro du ${day(estimate.prochain_reset)}` : ''} (${rate} % par heure) : les tokens en plus prendront le relais.`],
      large: ['ok', 'Ça tiendra largement : presque rien n’a été consommé ces dernières heures.'],
      attente: ['', 'Estimation dans quelques heures : il faut au moins deux lectures de la jauge à une heure d’écart.'],
    }[estimate.etat];
    const read = accounts.filter((item) => item.valide !== false && !item.pause && typeof item.restant_semaine_pct === 'number');
    const avg = (values) => (values.length ? values.reduce((total, value) => total + value, 0) / values.length : null);
    const weekAll = avg(read.map((item) => clampPct(item.restant_semaine_pct)));
    const bonusAll = avg(read.map((item) => clampPct(item.bonus_restant_pct)).filter((value) => value !== null));
    const summary = weekAll === null ? '' : `<article class="muse-card muse-total">
        <header><strong>Tous les comptes</strong><span class="admin-chip ${toneOf(weekAll)} muse-state"><strong>${100 - Math.round(weekAll)} % utilisés cette semaine</strong></span></header>
        ${bar('Quota de la semaine', weekAll, `${read.length} compte${read.length > 1 ? 's' : ''} lu${read.length > 1 ? 's' : ''} sur ${accounts.length}`)}
        ${bar('Tokens en plus', bonusAll, 'Ne reviennent pas à la remise à zéro')}
        ${estimateText ? `<p class="muse-estimate ${estimateText[0]}">${icon('gauge', 14)} ${escapeHtml(estimateText[1])}</p>` : ''}
        <small>${data.next ? `Prochaine conversation sur <b>${escapeHtml(data.next)}</b>${data.next === data.active ? ' (déjà ouvert, pas de changement)' : ''} · ` : ''}lu seulement avec le bouton « Actualiser »${data.read_all_at ? ` · dernière lecture ${formatAgo(data.read_all_at)}` : ''}</small>
      </article>`;
    $('muse-accounts').innerHTML = summary + accounts.map((item) => {
      const week = clampPct(item.restant_semaine_pct);
      const bonus = clampPct(item.bonus_restant_pct);
      const pct = clampPct(item.restant_pct);
      const state = item.pause ? ['En pause', 'busy'] : item.valide === false ? ['Session expirée', 'bad'] : item.limite_atteinte ? ['Quota épuisé', 'bad'] : pct !== null && pct < 15 ? ['Presque épuisé', 'busy'] : ['Disponible', 'ok'];
      const reset = item.reset_le ? `remise à zéro le ${day(item.reset_le)}` : (item.reset ? escapeHtml(item.reset.replace(/^Weekly limit resets on/i, 'remise à zéro le')) : '');
      const forecast = (estimate.comptes || []).find((entry) => entry.nom === item.nom);
      const forecastText = forecast && forecast.vitesse_h ? (forecast.suffit === false ? `<p class="muse-estimate ${forecast.bonus ? 'busy' : 'bad'}">Semaine vide vers ${when(forecast.vide_le)}, avant sa remise à zéro${forecast.bonus ? ' : les tokens en plus prendront le relais' : ''}</p>` : `<p class="muse-estimate ok">Tiendra jusqu’à sa remise à zéro</p>`) : '';
      const gauge = week === null
        ? '<div class="muse-gauge is-unknown"><span style="width:100%"></span></div><small>Jauge pas encore lue dans Muse</small>'
        : `${bar('Semaine', week, [item.plan ? escapeHtml(item.plan) : '', reset, item.restant_le ? 'lu ' + formatAgo(item.restant_le) : ''].filter(Boolean).join(' · '))}${bar('Tokens en plus', bonus, item.bonus_restant ? escapeHtml(item.bonus_restant.replace(/tokens? left/i, 'restants')) : '')}${forecastText}`;
      return `<article class="muse-card">
        <header><strong>${escapeHtml(item.nom)}</strong>${item.epingle ? '<span class="muse-tag">épinglé</span>' : (item.actif ? '<span class="muse-tag">actif</span>' : '')}<span class="admin-chip ${state[1]} muse-state"><strong>${state[0]}</strong></span></header>
        ${gauge}
        <dl><div><dt>Aujourd’hui</dt><dd>${item.messages_jour} msg · ${item.images_jour} img</dd></div><div><dt>Semaine</dt><dd>${item.messages_semaine} msg · ${item.images_semaine} img</dd></div><div><dt>Total</dt><dd>${item.messages_total} msg</dd></div><div><dt>Dernier usage</dt><dd>${escapeHtml(formatAgo(item.dernier))}</dd></div></dl>
        <button type="button" class="muse-reset" data-muse-pause="${escapeHtml(item.nom)}" data-pause="${item.pause ? '0' : '1'}">${item.pause ? 'Réactiver ce compte' : 'Mettre en pause'}</button>
        ${item.limite_atteinte ? `<p class="muse-limit">${escapeHtml(item.limite?.texte || 'Muse a signalé une limite atteinte.')}</p><button type="button" class="muse-reset" data-muse-reset="${escapeHtml(item.nom)}">Remettre dans la rotation</button>` : ''}
        ${item.valide === false ? `<p class="muse-limit">${escapeHtml(item.erreur || 'Session expirée')} : reconnecte ce compte avec 08_CONNEXION_MUSE.bat (choix 1).</p>` : ''}
        ${item.valide !== false && (item.doublon || []).length ? `<p class="muse-limit">Même jauge exactement que ${escapeHtml(item.doublon.join(', '))} : c’est sans doute la même session Muse. Reconnecte le compte qui n’est pas le bon avec 08_CONNEXION_MUSE.bat (choix 1).</p>` : ''}
      </article>`;
    }).join('');
  }
  // ----- Statistiques (Admin) -----
  let statsDays = 7;
  function statBars(values, labels, title, unit) {
    const max = Math.max(1, ...values);
    const peak = values.indexOf(Math.max(...values));
    return `<div class="stat-chart" role="img" aria-label="${escapeHtml(title)}">${values.map((value, index) => `<div class="stat-col${value && index === peak ? ' is-peak' : ''}" tabindex="0" data-tip="${escapeHtml(`${labels[index]} : ${value} ${unit}`)}"><span style="transform:scaleY(${value / max})"></span></div>`).join('')}</div>`;
  }
  function renderStats(data) {
    const days = data.days || [];
    const sum = (kind) => days.reduce((total, day) => total + (Number(day[kind]) || 0), 0);
    const people = data.people || [];
    const hours = Array.from({ length: 24 }, (_, hour) => ['chat', 'image', 'video'].reduce((total, kind) => total + (Number(data.hours?.[kind]?.[hour]) || 0), 0));
    const peakHour = hours.indexOf(Math.max(...hours));
    const perDay = days.map((day) => (Number(day.chat) || 0) + (Number(day.image) || 0) + (Number(day.video) || 0));
    const dayLabels = days.map((day) => new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day.day}T12:00:00Z`)));
    const top = people.slice(0, 10);
    const topMax = Math.max(1, ...top.map((person) => person.total));
    const muse = Object.entries(data.muse || {}).sort((a, b) => b[1] - a[1]);
    const museMax = Math.max(1, ...muse.map(([, n]) => n));
    const fmt = (n) => Number(n).toLocaleString('fr-FR');
    $('stats-body').innerHTML = `
      <div class="stat-tiles">
        <div class="stat-tile"><span>Messages</span><strong>${fmt(sum('chat'))}</strong></div>
        <div class="stat-tile"><span>Images</span><strong>${fmt(sum('image'))}</strong></div>
        <div class="stat-tile"><span>Vidéos (10 s)</span><strong>${fmt(sum('video'))}</strong></div>
        <div class="stat-tile"><span>Personnes actives</span><strong>${fmt(people.filter((person) => person.total).length)}</strong></div>
      </div>
      <div class="stat-block"><h4>Qui génère le plus</h4>${top.length ? `<ol class="stat-rank">${top.map((person) => `<li><span class="stat-name">${escapeHtml(person.pseudo)}</span><span class="stat-track"><span style="transform:scaleX(${person.total / topMax})"></span></span><code>${fmt(person.chat)} msg · ${fmt(person.image)} img · ${fmt(person.video)} vid</code></li>`).join('')}</ol>` : '<p class="admin-empty">Aucune génération sur la période</p>'}</div>
      <div class="stat-block"><h4>Heures de pointe <small>${Math.max(...hours) ? `pic à ${peakHour} h` : ''}</small></h4>${statBars(hours, hours.map((_, hour) => `${hour} h`), 'Générations par heure', 'générations')}<div class="stat-axis"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>23 h</span></div></div>
      <div class="stat-block"><h4>Activité par jour</h4>${statBars(perDay, dayLabels, 'Générations par jour', 'générations')}<div class="stat-axis"><span>${escapeHtml(dayLabels[0] || '')}</span><span>${escapeHtml(dayLabels[dayLabels.length - 1] || '')}</span></div></div>
      <div class="stat-block"><h4>Demandes par compte Muse</h4>${muse.length ? `<ol class="stat-rank">${muse.map(([name, n]) => `<li><span class="stat-name">${escapeHtml(name)}</span><span class="stat-track"><span style="transform:scaleX(${n / museMax})"></span></span><code>${fmt(n)}</code></li>`).join('')}</ol>` : '<p class="admin-empty">Aucune demande sur la période</p>'}</div>
      <p class="usage-note">Une vidéo compte par tranche de 10 s · heures de Paris · le quota restant de chaque compte est dans « Quota Muse »</p>`;
  }
  async function refreshStats() {
    try { renderStats(await api(`/api/admin/stats?days=${statsDays}`)); }
    catch (error) { $('stats-body').innerHTML = `<p class="admin-empty">${escapeHtml(error.message)}</p>`; }
  }
  $('stats-range').addEventListener('click', (event) => {
    const button = event.target.closest('[data-days]');
    if (!button || button.classList.contains('is-active')) return;
    statsDays = Number(button.dataset.days) === 30 ? 30 : 7;
    $('stats-range').querySelectorAll('[data-days]').forEach((item) => item.classList.toggle('is-active', item === button));
    refreshStats();
  });

  async function refreshMuse() {
    refreshStats();
    if (!limitData) refreshLimits();
    try { renderMuse(await api('/api/admin/muse')); }
    catch (error) { $('muse-accounts').innerHTML = `<p class="admin-empty">Quota indisponible : ${escapeHtml(error.message)}</p>`; }
  }
  $('muse-accounts').addEventListener('click', async (event) => {
    const pauseButton = event.target.closest('[data-muse-pause]');
    if (pauseButton) {
      pauseButton.disabled = true;
      const pause = pauseButton.dataset.pause === '1';
      try {
        await api(`/api/admin/muse/${encodeURIComponent(pauseButton.dataset.musePause)}/pause`, { method: 'POST', body: JSON.stringify({ pause }) });
        adminMessage(pause ? `${pauseButton.dataset.musePause} est en pause : il ne sera plus utilisé.` : `${pauseButton.dataset.musePause} est de retour dans l’alternance.`, '');
        await refreshMuse();
      } catch (error) { adminMessage(error.message, 'is-error'); pauseButton.disabled = false; }
      return;
    }
    const button = event.target.closest('[data-muse-reset]');
    if (!button) return;
    button.disabled = true;
    try { await api(`/api/admin/muse/${encodeURIComponent(button.dataset.museReset)}/reset`, { method: 'POST' }); await refreshMuse(); }
    catch (error) { adminMessage(error.message, 'is-error'); button.disabled = false; }
  });
  $('muse-pin').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-muse-pin]');
    if (!button || button.classList.contains('is-active')) return;
    const name = button.dataset.musePin || null;
    $('muse-pin').querySelectorAll('button').forEach((item) => item.classList.toggle('is-active', item === button));
    try {
      await api('/api/admin/muse/pin', { method: 'POST', body: JSON.stringify({ name }) });
      adminMessage(name ? `Toutes les demandes passent maintenant par ${name}.` : 'Alternance automatique entre les comptes Muse.', '');
      await refreshMuse();
    } catch (error) { adminMessage(error.message, 'is-error'); await refreshMuse(); }
  });

  // ----- Limites par personne : messages, images, vidéos ; par jour et par semaine -----
  let limitData = null;
  const LIMIT_WINDOWS = [['jour', 'Par jour'], ['semaine', 'Par semaine']];
  function limitCell(kind, window, info, fallback, isDefault) {
    const unlimited = isDefault ? info < 0 : Boolean(info?.custom && info.unlimited);
    const value = isDefault ? (info < 0 ? '' : String(info)) : (info?.custom && !info.unlimited ? String(info.limit) : '');
    const placeholder = fallback < 0 ? '∞' : String(fallback ?? '');
    const used = isDefault ? '' : `<small>${Number(info?.used) || 0} utilisé${(Number(info?.used) || 0) > 1 ? 's' : ''}</small>`;
    return `<td><div class="limit-cell"><input type="number" min="0" max="100000" step="1" inputmode="numeric" data-k="${kind}" data-w="${window}" value="${value}" placeholder="${escapeHtml(placeholder)}"${unlimited ? ' disabled' : ''} aria-label="${kind} ${window}"><button type="button" class="limit-inf${unlimited ? ' is-on' : ''}" data-inf aria-pressed="${unlimited}" title="Illimité">∞</button></div>${used}</td>`;
  }
  function renderLimits() {
    if (!limitData) return;
    const person = limitData.accounts.find((item) => item.key === $('limit-account').value);
    const isDefault = !person;
    $('limit-table').innerHTML = `<thead><tr><th></th>${LIMIT_WINDOWS.map(([, label]) => `<th>${label}</th>`).join('')}</tr></thead><tbody>${LIMIT_KINDS.map(([kind, label]) => `<tr><th>${label}</th>${LIMIT_WINDOWS.map(([window]) => limitCell(kind, window,
      isDefault ? limitData.defaults?.[kind]?.[window] : person.usage?.[kind]?.[window],
      isDefault ? limitData.builtin?.[kind]?.[window] : limitData.defaults?.[kind]?.[window], isDefault)).join('')}</tr>`).join('')}</tbody>`;
    $('limit-hint').textContent = isDefault ? 'Limites de tout le monde · en gris : valeur d’origine · ∞ = illimité' : 'En gris : limite par défaut · ∞ = illimité';
    const custom = limitData.accounts.filter((item) => LIMIT_KINDS.some(([kind]) => LIMIT_WINDOWS.some(([window]) => item.usage?.[kind]?.[window]?.custom)));
    $('limit-custom').innerHTML = custom.length
      ? custom.map((item) => `<li><span>${escapeHtml(item.pseudo)}</span><code>${escapeHtml(LIMIT_KINDS.flatMap(([kind, label]) => LIMIT_WINDOWS
        .filter(([window]) => item.usage[kind][window].custom)
        .map(([window]) => `${label.toLowerCase()} ${window === 'jour' ? '/jour' : '/sem.'} ${item.usage[kind][window].unlimited ? '∞' : item.usage[kind][window].limit}`)).join(' · '))}</code></li>`).join('')
      : '<li class="admin-empty">Personne n’a de limite spéciale</li>';
  }
  async function refreshLimits() {
    try {
      limitData = await api('/api/admin/usage');
      const current = $('limit-account').value;
      $('limit-account').innerHTML = '<option value="">Tout le monde (par défaut)</option>' + limitData.accounts.map((item) => `<option value="${escapeHtml(item.key)}">${escapeHtml(item.pseudo)}</option>`).join('');
      $('limit-account').value = limitData.accounts.some((item) => item.key === current) ? current : '';
      renderLimits();
    } catch (error) { showLimitMessage(error.message, 'is-error'); }
  }
  $('limit-account').addEventListener('change', renderLimits);
  $('limit-table').addEventListener('click', (event) => {
    const button = event.target.closest('[data-inf]');
    if (!button) return;
    const on = !button.classList.contains('is-on');
    button.classList.toggle('is-on', on);
    button.setAttribute('aria-pressed', String(on));
    const input = button.parentElement.querySelector('input');
    input.disabled = on;
    if (!on) input.focus();
  });
  $('limit-save').addEventListener('click', async () => {
    const key = $('limit-account').value || null;
    const changes = [];
    for (const input of $('limit-table').querySelectorAll('input[data-k]')) {
      let limit = null;
      if (input.parentElement.querySelector('[data-inf]').classList.contains('is-on')) limit = -1;
      else if (input.value.trim() !== '') {
        limit = Number.parseInt(input.value, 10);
        if (!Number.isInteger(limit) || limit < 0 || limit > 100000) { showLimitMessage('Entre des nombres entre 0 et 100000.', 'is-error'); input.focus(); return; }
      }
      changes.push({ kind: input.dataset.k, window: input.dataset.w, limit });
    }
    $('limit-save').disabled = true;
    try {
      for (const change of changes) await api('/api/admin/usage', { method: 'POST', body: JSON.stringify({ account_key: key, ...change }) });
      const pseudo = key ? (limitData.accounts.find((item) => item.key === key)?.pseudo || 'Ce compte') : 'Tout le monde';
      showLimitMessage(`${pseudo} : limites enregistrées`, '');
      await refreshLimits();
    } catch (error) { showLimitMessage(error.message, 'is-error'); }
    finally { $('limit-save').disabled = false; }
  });
  function showLimitMessage(text, tone) {
    const box = $('limit-message');
    box.hidden = false;
    box.textContent = text;
    box.className = `admin-message ${tone}`;
  }

  $('muse-refresh').addEventListener('click', async () => {
    const button = $('muse-refresh');
    button.disabled = true;
    adminMessage('Lecture de la jauge de chaque compte dans Muse (environ 20 s par compte)…', '');
    try {
      const result = await api('/api/admin/muse/refresh', { method: 'POST' });
      const names = result.accounts_read || [];
      adminMessage(result.read ? `Jauge mise à jour : ${names.join(', ')}.` : 'Jauge introuvable dans Muse.', result.read ? '' : 'is-error');
      await refreshMuse();
    } catch (error) { adminMessage(error.message, 'is-error'); }
    finally { button.disabled = false; }
  });
  let museRefreshedAt = 0;
  function refreshAdmin() {
    const muse = Date.now() - museRefreshedAt > 15000 ? (museRefreshedAt = Date.now(), refreshMuse()) : null;
    return Promise.all([refreshAdminStatus(), refreshAdminScreen(), refreshAdminLogs(), muse]);
  }
  function scheduleAdmin(delay = adminControl ? 1500 : 3000) {
    clearTimeout(adminTimer);
    adminTimer = setTimeout(async () => {
      if ($('admin-panel').hidden) return;
      if (document.visibilityState === 'visible') await refreshAdmin();
      scheduleAdmin();
    }, delay);
  }
  // ----- TikTok : compte du staff et publications automatiques -----
  const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const DAY_NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const STEPS = [['idee', 'Idée'], ['video', 'Vidéo'], ['publication', 'Publication']];
  const TIKTOK_LABELS = { connecte: 'Connecté', deconnecte: 'Non connecté', connexion: 'Connexion…', code: 'Code demandé', captcha: 'Puzzle à résoudre', attente: 'En attente de TikTok', erreur: 'Échec de connexion' };
  let tiktok = { statut: 'deconnecte', saved: false };
  let autopost = { automations: [], running: null, usage: {} };
  let tiktokBusy = false;
  let selectedDays = new Set([0, 1, 2, 3, 4, 5, 6]);
  function renderDays() {
    $('autopost-days').innerHTML = DAY_LETTERS.map((letter, day) => `<button type="button" data-day="${day}" aria-label="${DAY_NAMES[day]}" aria-pressed="${selectedDays.has(day)}">${letter}</button>`).join('');
  }
  function daysText(days) {
    const list = [...(days || [])].sort();
    if (list.length === 7) return 'Tous les jours';
    if (list.join() === '0,1,2,3,4') return 'En semaine';
    if (list.join() === '5,6') return 'Le week-end';
    return list.map((day) => DAY_NAMES[day].slice(0, 3)).join(', ');
  }
  function nextRunText(item) {
    const [h, m] = String(item.heure).split(':').map(Number);
    const now = new Date();
    for (let add = 0; add < 8; add += 1) {
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add, h, m);
      const pyDay = (at.getDay() + 6) % 7;
      const doneToday = add === 0 && item.dernier_jour === `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
      if ((item.jours || []).includes(pyDay) && at > now && !doneToday) {
        const when = add === 0 ? 'aujourd’hui' : add === 1 ? 'demain' : DAY_NAMES[pyDay];
        return `prochaine ${when} ${item.heure}`;
      }
    }
    return '';
  }
  function syncDurations() {
    const value = $('autopost-seconds').value;
    $('autopost-durations').querySelectorAll('[data-sec]').forEach((node) => node.setAttribute('aria-checked', String(node.dataset.sec === value)));
  }
  $('autopost-durations').addEventListener('click', (event) => {
    const button = event.target.closest('[data-sec]');
    if (!button) return;
    $('autopost-seconds').value = button.dataset.sec;
    syncDurations();
  });
  function renderTikTok() {
    const state = tiktok.statut || 'deconnecte';
    const box = $('tiktok-account');
    box.dataset.state = state;
    box.classList.toggle('is-busy', tiktokBusy);
    $('tiktok-status-text').textContent = state === 'connecte' ? (tiktok.pseudo ? `@${tiktok.pseudo}` : 'Compte connecté') : 'Ton compte TikTok';
    $('tiktok-state-label').textContent = tiktokBusy ? 'TikTok répond…' : (TIKTOK_LABELS[state] || state);
    $('tiktok-avatar').textContent = state === 'connecte' && tiktok.pseudo ? tiktok.pseudo[0].toUpperCase() : '♪';
    const message = state === 'connecte' ? '' : (tiktok.message || '');
    $('tiktok-message').hidden = !message;
    $('tiktok-message').textContent = message;
    $('tiktok-message').classList.toggle('is-bad', state === 'erreur');
    $('tiktok-login').hidden = !['deconnecte', 'erreur'].includes(state);
    $('tiktok-code-form').hidden = state !== 'code';
    $('tiktok-check').hidden = !['captcha', 'attente', 'connexion'].includes(state);
    $('tiktok-retry').hidden = !(tiktok.saved && ['deconnecte', 'erreur'].includes(state));
    $('tiktok-logout').hidden = state === 'deconnecte';
    box.querySelectorAll('button, input').forEach((node) => { node.disabled = tiktokBusy; });
    if (state === 'code' && !tiktokBusy) setTimeout(() => $('tiktok-code').focus(), 60);
  }
  function renderAutopost() {
    const usage = autopost.usage || {};
    const day = usage.jour || {}, week = usage.semaine || {};
    const meter = (label, w) => {
      const limit = Number(w.limit), used = Number(w.used) || 0;
      const pct = w.unlimited || !limit ? 0 : Math.min(100, (used / limit) * 100);
      return `<div class="tik-meter${pct >= 100 ? ' is-full' : ''}"><div><span>${label}</span><b>${w.unlimited ? '∞' : `${used}<small>/${Number.isFinite(limit) ? limit : '–'}</small>`}</b></div><i><span style="transform:scaleX(${pct / 100})"></span></i></div>`;
    };
    $('tiktok-credit').innerHTML = meter('Aujourd’hui', day) + meter('Cette semaine', week);
    const running = autopost.running;
    const known = new Set([...$('autopost-list').querySelectorAll('[data-autopost]')].map((node) => node.dataset.autopost));
    $('autopost-list').innerHTML = autopost.automations.length ? autopost.automations.map((item) => {
      const live = running && running.id === item.id;
      const stepIndex = live ? STEPS.findIndex(([key]) => key === running.etape) : -1;
      const history = (item.historique || []).filter((entry) => entry.statut !== 'en_cours').slice(0, 3);
      return `<article class="autopost-card${live ? ' is-running' : ''}${item.actif ? '' : ' is-off'}${known.has(item.id) ? '' : ' is-new'}" data-autopost="${escapeHtml(item.id)}">
        <header><div><strong>${escapeHtml(item.nom || item.theme)}</strong><small>${escapeHtml(daysText(item.jours))} · ${escapeHtml(item.heure)} · ${Number(item.seconds)} s${item.actif && !live ? ` · <em class="autopost-next">${escapeHtml(nextRunText(item))}</em>` : ''}</small></div>
        <label class="admin-switch" title="${item.actif ? 'Active' : 'En pause'}"><input type="checkbox" data-autopost-toggle ${item.actif ? 'checked' : ''} aria-label="Automatisation active"><span></span></label></header>
        <p class="autopost-theme">${escapeHtml(item.theme)}${(item.hashtags || []).length ? ` <span>${escapeHtml(item.hashtags.map((tag) => '#' + tag).join(' '))}</span>` : ''}</p>
        ${live ? `<div class="autopost-progress"><ol>${STEPS.map(([key, label], index) => `<li class="${index < stepIndex ? 'is-done' : index === stepIndex ? 'is-active' : ''}">${label}</li>`).join('')}</ol><div class="autopost-bar"><span></span></div>${running.titre ? `<small>${escapeHtml(running.titre)}</small>` : ''}</div>` : ''}
        ${history.length ? `<ul class="autopost-history">${history.map((entry) => `<li class="is-${escapeHtml(entry.statut)}"><span class="autopost-state"></span><span>${escapeHtml(entry.titre || (entry.statut === 'publiee' ? 'Vidéo' : 'Échec'))}</span><time>${formatAgo(entry.fin || entry.at)}</time>${entry.statut === 'ratee' ? `<em>${escapeHtml(entry.message || '')}</em>` : ''}</li>`).join('')}</ul>` : '<p class="tik-fine">Pas encore de publication.</p>'}
        <footer><button type="button" class="tik-primary tik-small" data-autopost-run ${running ? 'disabled' : ''}>Publier maintenant</button><button type="button" class="tik-ghost tik-small" data-autopost-edit>Modifier</button><button type="button" class="tik-ghost tik-small is-danger" data-autopost-delete>Supprimer</button></footer>
      </article>`;
    }).join('') : '<div class="tik-empty"><span data-icon="film" data-size="22"></span><p>Aucune automatisation pour l’instant.</p><small>Choisis un thème et une heure ci-dessous : chaque jour, une nouvelle vidéo part toute seule.</small></div>';
    $('autopost-list').querySelectorAll('.tik-empty [data-icon]').forEach((node) => { node.innerHTML = icon(node.dataset.icon, Number(node.dataset.size) || 18); });
  }
  function tiktokMessage(text, tone = '') {
    $('tiktok-panel-message').textContent = text;
    $('tiktok-panel-message').className = `tik-toast ${tone}`;
    $('tiktok-panel-message').hidden = !text;
  }
  function openTikTok() {
    if (!(account?.tiktok || account?.isAdmin)) return;
    closeMenu(); closeSidebar();
    tiktokMessage('');
    $('tiktok-panel').hidden = false;
    refreshTikTok();
  }
  $('tiktok-button').addEventListener('click', openTikTok);
  $('tiktok-close').addEventListener('click', () => { $('tiktok-panel').hidden = true; });
  async function refreshTikTok() {
    if (!(account?.tiktok || account?.isAdmin) || $('tiktok-panel').hidden) return;
    try {
      const [state, list] = await Promise.all([tiktokBusy ? null : api('/api/tiktok'), api('/api/tiktok/autopost')]);
      if (state) tiktok = state;
      autopost = list;
    } catch (error) { if (!tiktokBusy) { tiktok = { ...tiktok, message: error.message }; } }
    if (!tiktokBusy) renderTikTok();
    renderAutopost();
  }
  async function tiktokAction(path, body = {}) {
    tiktokBusy = true;
    renderTikTok();
    try { tiktok = await api(path, { method: 'POST', body: JSON.stringify(body) }); }
    catch (error) { tiktok = { ...tiktok, statut: tiktok.statut === 'connecte' ? 'connecte' : 'erreur', message: error.message }; }
    finally { tiktokBusy = false; renderTikTok(); }
  }
  $('tiktok-login').addEventListener('submit', async (event) => {
    event.preventDefault();
    const username = $('tiktok-user').value.trim(), password = $('tiktok-pass').value;
    if (!username || !password) return;
    if (!$('tiktok-risk').checked) { tiktokMessage('Coche la case : tu acceptes que TikTok puisse bloquer ou bannir ton compte.', 'bad'); return; }
    tiktokMessage('');
    await tiktokAction('/api/tiktok/connect', { username, password, accept_risks: true });
    $('tiktok-pass').value = '';
  });
  $('tiktok-code-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = $('tiktok-code').value.replace(/\s/g, '');
    if (!code) return;
    await tiktokAction('/api/tiktok/code', { code });
    $('tiktok-code').value = '';
  });
  $('tiktok-check').addEventListener('click', () => tiktokAction('/api/tiktok/check'));
  $('tiktok-retry').addEventListener('click', () => {
    if (!$('tiktok-risk').checked) { tiktokMessage('Coche la case : tu acceptes que TikTok puisse bloquer ou bannir ton compte.', 'bad'); return; }
    tiktokAction('/api/tiktok/retry', { accept_risks: true });
  });
  $('tiktok-logout').addEventListener('click', () => tiktokAction('/api/tiktok/logout'));
  $('autopost-days').addEventListener('click', (event) => {
    const button = event.target.closest('[data-day]');
    if (!button) return;
    const day = Number(button.dataset.day);
    if (selectedDays.has(day) && selectedDays.size > 1) selectedDays.delete(day); else selectedDays.add(day);
    renderDays();
  });
  function resetAutopostForm() {
    $('autopost-form').reset();
    $('autopost-form').dataset.id = '';
    $('autopost-form-title').textContent = 'Nouvelle automatisation';
    $('autopost-submit').textContent = 'Créer l’automatisation';
    $('autopost-cancel').hidden = true;
    $('autopost-seconds').value = '30';
    syncDurations();
    selectedDays = new Set([0, 1, 2, 3, 4, 5, 6]);
    renderDays();
  }
  $('autopost-cancel').addEventListener('click', resetAutopostForm);
  $('autopost-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const id = $('autopost-form').dataset.id;
    const item = autopost.automations.find((entry) => entry.id === id);
    const body = { theme: $('autopost-theme').value.trim(), heure: $('autopost-time').value, seconds: Number($('autopost-seconds').value),
      jours: [...selectedDays].sort(), hashtags: $('autopost-tags').value, actif: item ? item.actif : true, ...(id ? { id } : {}) };
    $('autopost-submit').disabled = true;
    try {
      await api('/api/tiktok/autopost', { method: 'POST', body: JSON.stringify(body) });
      tiktokMessage(id ? 'Automatisation modifiée.' : `Automatisation créée : ${daysText(body.jours).toLowerCase()} à ${body.heure}.`, 'ok');
      resetAutopostForm();
      await refreshTikTok();
    } catch (error) { tiktokMessage(error.message, 'bad'); }
    finally { $('autopost-submit').disabled = false; }
  });
  $('autopost-list').addEventListener('click', async (event) => {
    const card = event.target.closest('[data-autopost]');
    if (!card) return;
    const item = autopost.automations.find((entry) => entry.id === card.dataset.autopost);
    if (!item) return;
    if (event.target.closest('[data-autopost-edit]')) {
      $('autopost-form').dataset.id = item.id;
      $('autopost-theme').value = item.theme;
      $('autopost-time').value = item.heure;
      $('autopost-seconds').value = String(item.seconds);
      syncDurations();
      $('autopost-tags').value = (item.hashtags || []).map((tag) => '#' + tag).join(' ');
      selectedDays = new Set(item.jours);
      renderDays();
      $('autopost-form-title').textContent = 'Modifier l’automatisation';
      $('autopost-submit').textContent = 'Enregistrer';
      $('autopost-cancel').hidden = false;
      $('autopost-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const button = event.target.closest('[data-autopost-run], [data-autopost-delete]');
    if (!button) return;
    if (button.hasAttribute('data-autopost-delete') && button.dataset.armed !== '1') {
      button.dataset.armed = '1';
      button.textContent = 'Confirmer';
      setTimeout(() => { if (button.isConnected) { button.dataset.armed = ''; button.textContent = 'Supprimer'; } }, 4000);
      return;
    }
    button.disabled = true;
    try {
      if (button.hasAttribute('data-autopost-run')) {
        await api(`/api/tiktok/autopost/${item.id}/run`, { method: 'POST' });
        tiktokMessage('C’est parti : Muse invente le sujet, tourne la vidéo, puis NathGPT la publie (quelques minutes).', 'ok');
      } else {
        await api(`/api/tiktok/autopost/${item.id}`, { method: 'DELETE' });
      }
      await refreshTikTok();
    } catch (error) { tiktokMessage(error.message, 'bad'); button.disabled = false; }
  });
  $('autopost-list').addEventListener('change', async (event) => {
    const toggle = event.target.closest('[data-autopost-toggle]');
    const card = event.target.closest('[data-autopost]');
    const item = card && autopost.automations.find((entry) => entry.id === card.dataset.autopost);
    if (!toggle || !item) return;
    try {
      await api('/api/tiktok/autopost', { method: 'POST', body: JSON.stringify({ ...item, actif: toggle.checked, hashtags: item.hashtags }) });
      await refreshTikTok();
    } catch (error) { tiktokMessage(error.message, 'bad'); toggle.checked = !toggle.checked; }
  });
  renderDays();
  setInterval(() => { if (!$('tiktok-panel').hidden) refreshTikTok(); }, 8000);

  // Navigation de l'Admin : saut doux vers une section, la section visible est surlignée.
  function moveAdminPill(button) {
    const pill = $('admin-nav').querySelector('.admin-nav-pill');
    if (!button || !pill) return;
    pill.style.transform = `translateX(${button.offsetLeft}px)`;
    pill.style.width = `${button.offsetWidth}px`;
    $('admin-nav').querySelectorAll('[data-jump]').forEach((item) => item.classList.toggle('is-active', item === button));
    const nav = $('admin-nav');
    if (button.offsetLeft < nav.scrollLeft || button.offsetLeft + button.offsetWidth > nav.scrollLeft + nav.clientWidth) nav.scrollTo({ left: button.offsetLeft - 16, behavior: 'smooth' });
  }
  let adminJumping = 0;
  $('admin-nav').addEventListener('click', (event) => {
    const button = event.target.closest('[data-jump]');
    const target = button && $(button.dataset.jump);
    if (!target) return;
    if (target.tagName === 'DETAILS') target.open = true;
    moveAdminPill(button);
    adminJumping = 1;   // la section cliquée reste surlignée jusqu'au prochain défilement à la main
    const top = target.getBoundingClientRect().top - $('admin-panel').getBoundingClientRect().top + $('admin-panel').scrollTop - 72;
    $('admin-panel').scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  $('admin-panel').addEventListener('scroll', () => {
    if (adminJumping) return;
    const panel = $('admin-panel');
    const panelTop = panel.getBoundingClientRect().top;
    const atBottom = panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 4;
    const shown = $($('admin-nav').querySelector('.is-active')?.dataset.jump || '');
    // En bas de page, plusieurs sections tiennent à l'écran : on garde celle choisie si elle est visible.
    if (atBottom && shown && shown.getBoundingClientRect().top - panelTop < panel.clientHeight - 60) return;
    let current = null;
    for (const button of $('admin-nav').querySelectorAll('[data-jump]')) {
      const target = $(button.dataset.jump);
      const top = target ? target.getBoundingClientRect().top - panelTop : Infinity;
      if (top < 140 || (atBottom && top < panel.clientHeight - 60)) current = button;
    }
    if (current && !current.classList.contains('is-active')) moveAdminPill(current);
  }, { passive: true });
  for (const type of ['wheel', 'touchstart', 'keydown']) $('admin-panel').addEventListener(type, (event) => {
    if (!event.target.closest?.('#admin-nav')) adminJumping = 0;
  }, { passive: true });
  function openAdmin() {
    if (!account?.isAdmin) return;
    requestAnimationFrame(() => moveAdminPill($('admin-nav').querySelector('.is-active')));
    closeMenu(); closeSidebar();
    adminMessage('');
    $('admin-panel').hidden = false;
    roleMessage('');
    refreshRoles();
    museRefreshedAt = 0;
    refreshAdmin().finally(() => scheduleAdmin());
  }
  function closeAdmin() {
    clearTimeout(adminTimer);
    $('admin-panel').hidden = true;
    disarmRestart();
  }
  function disarmRestart() {
    clearTimeout(adminRestartArmed);
    adminRestartArmed = 0;
    $('admin-restart').classList.remove('is-armed');
    $('admin-restart-label').textContent = 'Relancer NathGPT';
  }
  async function restartNathGPT() {
    if (!adminRestartArmed) {
      // Deux touchers : évite une relance accidentelle pendant une réponse.
      $('admin-restart').classList.add('is-armed');
      $('admin-restart-label').textContent = 'Toucher pour confirmer';
      adminRestartArmed = setTimeout(disarmRestart, 4000);
      return;
    }
    disarmRestart();
    $('admin-restart').disabled = true;
    adminMessage('Relance en cours… NathGPT redémarre, ça prend environ 30 secondes.', 'busy');
    try {
      await api('/api/admin/restart', { method: 'POST' });
      const deadline = Date.now() + 120000;
      await wait(5000);
      let back = false;
      while (!back && Date.now() < deadline && !$('admin-panel').hidden) {
        back = await refreshAdminStatus();
        if (!back) await wait(3000);
      }
      if (back) { adminMessage('NathGPT est relancé.', 'ok'); refreshAdminScreen(); }
      else if (!$('admin-panel').hidden) adminMessage('NathGPT ne répond toujours pas après 2 minutes. Regarde les logs.', 'bad');
    } catch (error) {
      adminMessage(`Relance impossible : ${error.message}`, 'bad');
    } finally {
      $('admin-restart').disabled = false;
    }
  }
  $('admin-button').addEventListener('click', openAdmin);
  $('admin-close').addEventListener('click', closeAdmin);
  $('admin-refresh').addEventListener('click', () => { refreshAdmin(); scheduleAdmin(); });
  $('admin-restart').addEventListener('click', restartNathGPT);
  $('admin-logs-box').addEventListener('toggle', refreshAdminLogs);
  // Contrôle à distance : toucher l'écran = cliquer sur la VM au même endroit.
  let adminControl = false;
  let adminClickKind = 'left';
  let adminPointer = { x: 640, y: 400 };
  async function sendAdminInput(action) {
    try {
      await api('/api/admin/input', { method: 'POST', body: JSON.stringify(action) });
      setTimeout(refreshAdminScreen, 450);
      setTimeout(refreshAdminScreen, 1500);
    } catch (error) {
      adminMessage(`Action impossible : ${error.message}`, 'bad');
    }
  }
  $('admin-control').addEventListener('change', (event) => {
    adminControl = event.target.checked;
    $('admin-remote').hidden = !adminControl;
    $('admin-click-kind').hidden = !adminControl;
    document.querySelector('.admin-screen').classList.toggle('is-control', adminControl);
    if (adminControl) adminMessage('Mode contrôle : touche l’écran pour cliquer sur la VM. Évite pendant qu’une réponse est en cours.', '');
    else adminMessage('');
    scheduleAdmin(300);
  });
  $('admin-click-kind').addEventListener('click', (event) => {
    const button = event.target.closest('[data-click]');
    if (!button) return;
    adminClickKind = button.dataset.click;
    for (const item of $('admin-click-kind').children) item.classList.toggle('is-active', item === button);
  });
  $('admin-screen').addEventListener('click', (event) => {
    const image = event.currentTarget;
    if (!adminControl) { if (adminShot) openViewer(adminShot, ''); return; }
    const box = image.getBoundingClientRect();
    const x = Math.round((event.clientX - box.left) * image.naturalWidth / box.width);
    const y = Math.round((event.clientY - box.top) * image.naturalHeight / box.height);
    adminPointer = { x, y };
    const tap = $('admin-tap');
    tap.style.left = `${event.clientX - box.left}px`;
    tap.style.top = `${event.clientY - box.top}px`;
    tap.hidden = false;
    restartAnimation(tap, 'is-on');
    sendAdminInput({ action: 'click', x, y, button: adminClickKind === 'right' ? 'right' : 'left', double: adminClickKind === 'double' });
  });
  $('admin-type-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = $('admin-type-text').value;
    if (!text) return;
    $('admin-type-text').value = '';
    sendAdminInput({ action: 'text', text });
  });
  $('admin-remote').addEventListener('click', (event) => {
    const key = event.target.closest('[data-key]')?.dataset.key;
    const scroll = Number(event.target.closest('[data-scroll]')?.dataset.scroll);
    if (key) sendAdminInput({ action: 'key', key });
    else if (scroll) sendAdminInput({ action: 'scroll', x: adminPointer.x, y: adminPointer.y, steps: scroll });
  });
  // Mode Cricut : Cricutastrophe découpe une planche de stickers en un PNG par sticker (travail fait sur la VM).
  const CRICUT_ACTIVE = ['waiting', 'numbering', 'counting', 'stickers'];
  const CRICUT_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
  let cricutJob = null;
  let cricutFile = null;
  let cricutNote = '';
  let cricutWantsNew = false;
  let cricutTimer = 0;
  let cricutBot = null;
  let cricutBotLoading = null;
  let cricutGridKey = '';
  function loadCricutBot() {
    if (window.NathGPTBot) return Promise.resolve(window.NathGPTBot);
    cricutBotLoading ||= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/cricut-bot.bundle.js';
      script.onload = () => resolve(window.NathGPTBot);
      script.onerror = () => { cricutBotLoading = null; reject(new Error('bot indisponible')); };
      document.head.append(script);
    });
    return cricutBotLoading;
  }
  // Cricutastrophe : accessoires et petites animations selon ce qu'il est en train de faire.
  const CRICUT_BASE = { type: 'droid', face: 'mouth', size: 84, theme: 'dark' };
  const CRICUT_LOOKS = {
    idle: { state: 'default', hat: 'beret', glasses: 'none', headphones: false, bowTie: false },
    ready: { state: 'default', hat: 'beret', glasses: 'none', headphones: false, bowTie: true },
    waiting: { state: 'default', hat: 'beanie', glasses: 'none', headphones: false, bowTie: false },
    numbering: { state: 'working', hat: 'beret', glasses: 'round', headphones: false, bowTie: false },
    counting: { state: 'working', hat: 'none', glasses: 'square', headphones: false, bowTie: false },
    counted: { state: 'default', hat: 'none', glasses: 'square', headphones: false, bowTie: false },
    stickers: { state: 'working', hat: 'none', glasses: 'none', headphones: true, bowTie: false },
    finished: { state: 'default', hat: 'party', glasses: 'none', headphones: false, bowTie: true },
    error: { state: 'default', hat: 'none', glasses: 'none', headphones: false, bowTie: false },
    deleted: { state: 'sleeping', hat: 'beanie', glasses: 'none', headphones: false, bowTie: false },
  };
  let cricutMoodKey = '';
  let cricutCalcTimer = 0;
  let cricutCelebration = null;
  let cricutPreviousPhase = '';
  let cricutTypeTimer = 0;
  let cricutSaid = '';
  // Accessoires en vraie 3D (CSS 3D) : chaque objet est construit avec des faces placées dans l'espace.
  const f3 = (style, cls = '', inner = '') => `<i class="f3${cls ? ` ${cls}` : ''}" style="${style}">${inner}</i>`;
  // Prisme (ou pointe en pyramide) couché le long de l'axe X, à partir de x = from.
  function prism3d({ sides, radius, from, length, colors, tip = false }) {
    const step = 360 / sides;
    const apothem = radius * Math.cos(Math.PI / sides);
    const side = 2 * radius * Math.sin(Math.PI / sides);
    const width = tip ? Math.hypot(length, apothem) : length;
    const slope = tip ? Math.atan2(apothem, length) * 180 / Math.PI : 0;
    return Array.from({ length: sides }, (_, index) => f3(
      `left:${from}px;width:${width.toFixed(2)}px;height:${side.toFixed(2)}px;margin-top:${(-side / 2).toFixed(2)}px;background:${colors[index % colors.length]};transform:rotateX(${index * step}deg) translateZ(${apothem.toFixed(2)}px)${tip ? ` rotateY(${slope.toFixed(2)}deg)` : ''}`,
      `prism-face${tip ? ' is-tip' : ''}`)).join('');
  }
  function pencil3d() {
    const radius = 4.6;
    const wood = 'linear-gradient(90deg,#f6dcb4 0 66%,#2f3038 66%)';
    return `<div class="p3d pencil3d"><div class="p3d pencil-roll">
      ${prism3d({ sides: 6, radius, from: 0, length: 6, colors: ['#ff9db5', '#f07a98', '#c95272', '#a83d5c', '#d9607f', '#ffb3c6'] })}
      ${prism3d({ sides: 6, radius, from: 6, length: 4, colors: ['#eef1f6', '#c9ced8', '#9aa1ae', '#7f8794', '#b3bac6', '#ffffff'] })}
      ${prism3d({ sides: 6, radius, from: 10, length: 24, colors: ['#ffd84d', '#ffc933', '#e0a91f', '#b8860b', '#d39b17', '#ffe27a'] })}
      ${prism3d({ sides: 6, radius, from: 34, length: 11, colors: [wood, wood, wood, wood, wood, wood], tip: true })}
      ${f3(`width:${radius * 2}px;height:${radius * 2}px;left:${-radius}px;top:${-radius}px;transform:rotateY(90deg)`, 'pencil-cap')}
    </div></div>`;
  }
  function calculator3d() {
    const [w, h, d] = [34, 46, 7];
    const keys = Array.from({ length: 12 }, (_, index) => `<b class="ck k${index}${index % 3 === 2 ? ' is-op' : ''}"></b>`).join('');
    const box = (width, height, transform, cls, inner = '') => f3(`width:${width}px;height:${height}px;left:${-width / 2}px;top:${-height / 2}px;transform:${transform}`, cls, inner);
    return `<div class="p3d calc3d"><div class="p3d calc-body">
      ${box(w, h, `translateZ(${d / 2}px)`, 'calc-front', `<span class="calc-screen"><span id="cricut-calc">0</span></span><span class="calc-keys">${keys}</span>`)}
      ${box(w, h, `rotateY(180deg) translateZ(${d / 2}px)`, 'calc-back')}
      ${box(d, h, `rotateY(90deg) translateZ(${w / 2}px)`, 'calc-side')}
      ${box(d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, 'calc-side is-dark')}
      ${box(w, d, `rotateX(90deg) translateZ(${h / 2}px)`, 'calc-side is-light')}
      ${box(w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, 'calc-side is-dark')}
    </div></div>`;
  }
  function scissors3d() {
    // Chaque lame est faite de 4 couches empilées en profondeur : de l'épaisseur quand elle tourne.
    const blade = (tipY, handleY, ringY) => [-1.6, -0.5, 0.6, 1.6].map((z, layer) => {
      const steel = ['#6f7686', '#a2a9b6', '#c9ced8', '#f4f6fa'][layer];
      const handle = ['#8f2742', '#c93d61', '#ff6b8b', '#ff9fb6'][layer];
      return `<svg class="sc-layer" viewBox="0 0 44 44" style="transform:translateZ(${z}px)"><path d="M22 22 41 ${tipY}" stroke="${steel}" stroke-width="3.4" stroke-linecap="round"/><path d="M22 22 14 ${handleY}" stroke="${handle}" stroke-width="3.6" stroke-linecap="round"/><circle cx="9" cy="${ringY}" r="5.6" fill="none" stroke="${handle}" stroke-width="3.2"/></svg>`;
    }).join('');
    return `<div class="p3d sc3d"><div class="p3d sc-blade blade-a">${blade(13, 26, 28.5)}</div><div class="p3d sc-blade blade-b">${blade(31, 18, 15.5)}</div>${f3('', 'sc-pivot')}</div>`;
  }
  function hourglass3d() {
    const plane = (angle) => `<svg class="hg-plane" viewBox="0 0 30 40" style="transform:rotateY(${angle}deg)"><path d="M7 4c0 9 8 11 8 16s-8 7-8 16h16c0-9-8-11-8-16s8-7 8-16Z" fill="#c4b5fd1c" stroke="#c4b5fd" stroke-width="1"/><path class="sand-top" d="M10 9h10c-1 4-4 6-5 8-1-2-4-4-5-8Z" fill="#ffd166"/><path class="sand-bottom" d="M9 35c1-5 4-7 6-9 2 2 5 4 6 9Z" fill="#ffd166"/></svg>`;
    const disc = (y) => f3(`width:22px;height:22px;left:-11px;top:${y - 11}px;transform:rotateX(90deg)`, 'hg-disc');
    return `<div class="p3d hg3d"><div class="p3d hg-spin">${[0, 60, 120].map(plane).join('')}${disc(-18.5)}${disc(18.5)}</div></div>`;
  }
  function cube3d(size, cls, faces) {
    const half = size / 2;
    const turns = ['', 'rotateY(180deg)', 'rotateY(90deg)', 'rotateY(-90deg)', 'rotateX(90deg)', 'rotateX(-90deg)'];
    return `<div class="p3d ${cls}"><div class="p3d cube-spin">${turns.map((turn, index) => f3(`width:${size}px;height:${size}px;left:${-half}px;top:${-half}px;transform:${turn} translateZ(${half}px)`, `cube-face c${index}`, faces[index] || '')).join('')}</div></div>`;
  }
  // Symbole en relief (cœur, étoile, Z) : plusieurs copies décalées en profondeur.
  const glyph3d = (char, cls, front, back, delay = 0) => `<span class="p3d g3d ${cls}" style="--d:${delay}s"><span class="p3d g-spin">${[-2.4, -1.6, -0.8, 0].map((z, layer) => `<b style="transform:translate(-50%,-50%) translateZ(${z}px);color:${layer === 3 ? front : back}">${char}</b>`).join('')}</span></span>`;
  const thought = (content, extra = '') => `<div class="prop-think ${extra}"><i class="think-dot d1"></i><i class="think-dot d2"></i><div class="think-cloud">${content}</div></div>`;
  const shadow = (cls) => `<i class="prop-shadow ${cls}"></i>`;
  function confetti(count) {
    const colors = ['#ff6b8b', '#ffd166', '#7dd3fc', '#a78bfa', '#30d158', '#ff9f43'];
    return Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2 + Math.random() * 0.5;
      const distance = 38 + Math.random() * 34;
      return `<i class="confetto" style="--x:${Math.cos(angle) * distance}px;--y:${Math.sin(angle) * distance - 18}px;--r:${Math.round(360 + Math.random() * 720)}deg;--d:${(Math.random() * 0.25).toFixed(2)}s;background:${colors[index % colors.length]}"></i>`;
    }).join('');
  }
  function cricutMood(job) {
    if (cricutCelebration) return cricutCelebration;
    if (!job || cricutWantsNew) return { key: cricutFile ? 'ready' : 'idle', look: cricutFile ? 'ready' : 'idle' };
    if (job.phase === 'stickers') return { key: `stickers:${job.current}`, look: 'stickers', current: job.current };
    return { key: job.phase, look: job.phase };
  }
  const sparkles3d = () => glyph3d('✦', 'sparkle s1', '#ffd166', '#b07a00') + glyph3d('✦', 'sparkle s2', '#c4b5fd', '#5b21b6', 0.6) + glyph3d('✧', 'sparkle s3', '#7dd3fc', '#0369a1', 1.1);
  function cricutPropsHtml(mood) {
    switch (mood.key.split(':')[0]) {
      case 'idle': return sparkles3d();
      case 'ready': return glyph3d('♥', 'heart h1', '#ff6b8b', '#9f1239') + glyph3d('♥', 'heart h2', '#ff8fab', '#9f1239', 0.7) + glyph3d('♥', 'heart h3', '#ff6b8b', '#9f1239', 1.3);
      case 'waiting': return `${shadow('under-hg')}${hourglass3d()}${thought('<span class="think-dots"><b>.</b><b>.</b><b>.</b></span>')}`;
      case 'numbering': return `${shadow('under-pencil')}${pencil3d()}${thought('<span class="think-numbers"><b>1</b><b>2</b><b>3</b></span>')}`;
      case 'counting': return `${shadow('under-calc')}${calculator3d()}${thought('<span class="think-q">?</span>', 'is-small')}`;
      case 'counted': return `${shadow('under-calc')}${calculator3d()}<i class="calc-pop">= ${mood.total}</i>`;
      case 'stickers': return `${shadow('under-sc')}${scissors3d()}<i class="paper p1"></i><i class="paper p2"></i><i class="paper p3"></i>${thought(`<span class="think-sticker">n°${mood.current}</span>`)}`;
      case 'finished': return `<div class="confetti">${confetti(18)}</div>${sparkles3d()}`;
      case 'error': return `${shadow('under-err')}${cube3d(20, 'err3d', ['!', '!', '!', '!', '', ''])}`;
      case 'deleted': return glyph3d('z', 'zzz z1', '#c4b5fd', '#4c1d95') + glyph3d('z', 'zzz z2', '#c4b5fd', '#4c1d95', 0.8) + glyph3d('Z', 'zzz z3', '#ddd6fe', '#4c1d95', 1.6);
      default: return '';
    }
  }
  async function applyCricutMood(job) {
    // Transitions spéciales : résultat du comptage, puis confettis à la fin.
    const phase = job && !cricutWantsNew ? job.phase : '';
    if (cricutPreviousPhase === 'counting' && phase === 'stickers' && job.total) {
      cricutCelebration = { key: 'counted', look: 'counted', total: job.total };
      setTimeout(() => { cricutCelebration = null; renderCricut(); }, 2600);
    }
    cricutPreviousPhase = phase;
    const mood = cricutMood(job);
    if (mood.key !== cricutMoodKey) {
      cricutMoodKey = mood.key;
      const props = $('cricut-props');
      props.className = `cricut-props mood-${mood.key.split(':')[0]}`;
      props.innerHTML = cricutPropsHtml(mood);
      $('cricut-bot-wrap').classList.toggle('is-shaking', mood.key === 'error');
      clearInterval(cricutCalcTimer);
      if (mood.key === 'counting') {
        // La calculatrice « calcule » : chiffres qui défilent.
        cricutCalcTimer = setInterval(() => { const digits = $('cricut-calc'); if (digits) digits.textContent = String(Math.floor(Math.random() * 99)); }, 140);
      } else if (mood.key === 'counted') {
        const digits = $('cricut-calc');
        if (digits) digits.textContent = String(mood.total);
      }
    }
    try {
      const library = await loadCricutBot();
      const look = { ...CRICUT_BASE, ...CRICUT_LOOKS[mood.look] };
      if (!cricutBot) cricutBot = library.mount($('cricut-bot'), look);
      else cricutBot.update(look);
    } catch { $('cricut-bot').classList.add('is-fallback'); }
  }
  function sayCricut(text) {
    if (text === cricutSaid) return;
    cricutSaid = text;
    clearInterval(cricutTypeTimer);
    const bubble = $('cricut-say');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { bubble.textContent = text; return; }
    // Le texte s'écrit lettre par lettre, comme s'il parlait.
    let shown = 0;
    bubble.textContent = '';
    cricutTypeTimer = setInterval(() => {
      shown = Math.min(text.length, shown + 2);
      bubble.textContent = text.slice(0, shown);
      if (shown >= text.length) clearInterval(cricutTypeTimer);
    }, 22);
  }
  function cricutSays(job) {
    if (cricutNote) return cricutNote;
    if (!job || cricutWantsNew) {
      return cricutFile ? 'Jolie planche ! Appuie sur « Lancer Cricutastrophe » et je découpe chaque sticker.'
        : 'Salut, moi c’est Cricutastrophe ! Choisis une planche de stickers dans ta galerie : je la découpe en un PNG par sticker.';
    }
    const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;
    switch (job.phase) {
      case 'waiting': return 'Je fais la queue… je commence dès que NathGPT est libre.';
      case 'numbering': return 'Je redessine ta planche avec un numéro autour de chaque sticker…';
      case 'counting': return 'Planche numérotée ! Je compte les stickers…';
      case 'stickers': return `J’ai trouvé ${job.total} stickers ! Je découpe le n°${job.current}/${job.total}… (une nouvelle conversation par sticker)`;
      case 'finished': {
        if (job.delete_at) {
          const minutes = Math.max(0, Math.ceil((job.delete_at * 1000 - Date.now()) / 60000));
          return `Tout est téléchargé, merci ! Je supprime les fichiers de la VM dans ${minutes} min.`;
        }
        const missing = job.failed.length ? ` (${plural(job.failed.length, 'raté')})` : '';
        return `Terminé ! ${plural(job.completed, 'sticker')} sur ${job.total}${missing}. Télécharge-les : je les supprime de la VM 10 minutes après.`;
      }
      case 'error': return `Oups… ${job.error || 'je me suis arrêté.'}`;
      case 'deleted': return 'Fichiers supprimés de la VM. On recommence avec une nouvelle planche ?';
      default: return '';
    }
  }
  const cricutUrl = (name, download = false) => `/api/cricut/jobs/${cricutJob.id}/files/${name}${download ? '?download=1' : ''}`;
  function renderCricutStickers(job) {
    const visible = job && !cricutWantsNew && job.phase !== 'deleted' && (job.total || job.files.length);
    const key = visible ? JSON.stringify([job.id, job.total, job.files, job.failed, job.downloaded, job.phase]) : '';
    if (key === cricutGridKey) return;
    cricutGridKey = key;
    if (!visible) { $('cricut-stickers').replaceChildren(); return; }
    const tiles = [];
    for (let index = 1; index <= Math.max(job.total, job.files.length); index += 1) {
      const name = `sticker_${String(index).padStart(2, '0')}.png`;
      if (job.files.includes(name)) {
        const done = job.downloaded.includes(name);
        tiles.push(`<figure class="cricut-sticker ${done ? 'is-done' : ''}"><img src="${cricutUrl(name)}" alt="Sticker ${index}" loading="lazy" data-sticker-open="${name}"><figcaption>n°${index}</figcaption><button type="button" class="cricut-dl" data-sticker-save="${name}" aria-label="Télécharger le sticker ${index}">${done ? icon('check', 15) : icon('arrow-up', 15)}</button></figure>`);
      } else if (job.failed.includes(index)) {
        tiles.push(`<figure class="cricut-sticker is-failed"><span>Raté</span><figcaption>n°${index}</figcaption></figure>`);
      } else {
        tiles.push(`<figure class="cricut-sticker is-pending ${job.phase === 'stickers' && job.current === index ? 'is-current' : ''}"><span>${index}</span><figcaption>n°${index}</figcaption></figure>`);
      }
    }
    $('cricut-stickers').innerHTML = tiles.join('');
  }
  function renderCricut() {
    const job = cricutWantsNew ? null : cricutJob;
    const active = Boolean(job && CRICUT_ACTIVE.includes(job.phase));
    sayCricut(cricutSays(job));
    applyCricutMood(job);
    const steps = (job?.total || 0) + 2;
    const done = job ? Number(job.numbered) + Number(job.total > 0) + job.completed + job.failed.length : 0;
    const percent = !job ? 0 : ['finished', 'deleted'].includes(job.phase) ? 100 : Math.round(done / Math.max(steps, 3) * 100);
    $('cricut-progress').hidden = !job || job.phase === 'error';
    $('cricut-bar').style.width = `${percent}%`;
    $('cricut-progress-text').textContent = job?.total ? `${job.completed} / ${job.total} stickers` : (active ? 'Préparation…' : '');
    $('cricut-upload').hidden = Boolean(job) && !['error', 'deleted'].includes(job.phase);
    $('cricut-start').disabled = !cricutFile;
    const showPlanche = Boolean(job?.numbered) && job.phase !== 'deleted';
    $('cricut-planche-box').hidden = !showPlanche;
    if (showPlanche && $('cricut-planche').dataset.job !== job.id) {
      $('cricut-planche').dataset.job = job.id;
      $('cricut-planche').src = cricutUrl('planche_numerotee.png');
    }
    renderCricutStickers(job);
    const finished = job?.phase === 'finished' && job.files.length > 0;
    $('cricut-actions').hidden = !job || active;
    $('cricut-zip').hidden = !finished;
    $('cricut-all').hidden = !finished;
    if (finished) {
      $('cricut-all').textContent = `Tout télécharger (${job.files.length} images)`;
      prefetchCricutFiles(job);
    }
    $('cricut-delete').hidden = !job || job.phase === 'deleted';
  }
  async function refreshCricut() {
    try {
      if (cricutJob) cricutJob = (await api(`/api/cricut/jobs/${cricutJob.id}`)).job;
      else cricutJob = (await api('/api/cricut/jobs')).jobs[0] || null;
    } catch (error) {
      if (error.status === 404) cricutJob = null;
      else cricutNote = error.message;
    }
    renderCricut();
  }
  function scheduleCricut(delay) {
    clearTimeout(cricutTimer);
    if ($('cricut-panel').hidden) return;
    const active = cricutJob && CRICUT_ACTIVE.includes(cricutJob.phase);
    cricutTimer = setTimeout(async () => {
      const before = cricutJob?.phase;
      if (document.visibilityState === 'visible' || active) await refreshCricut();
      if (before && CRICUT_ACTIVE.includes(before) && ['finished', 'error'].includes(cricutJob?.phase)) {
        if (cricutJob.phase === 'finished') notifyIfHidden('Tes stickers sont prêts ✂️', `${cricutJob.completed} stickers à télécharger.`, '');
        // Les images Cricut comptent dans le compteur : on récupère le nouveau total.
        setTimeout(() => api('/api/auth/me').then(({ account: fresh }) => {
          if (account?.key === fresh.key) { account.tokensUsed = Number(fresh.tokens_used) || 0; renderUsageCost(); }
        }).catch(() => {}), 2500);
      }
      scheduleCricut();
    }, delay ?? (active ? 4000 : 15000));
  }
  function openCricut() {
    if (!account?.cricut) return;
    closeMenu(); closeSidebar(); closeAdmin();
    cricutNote = '';
    $('cricut-panel').hidden = false;
    renderCricut();
    refreshCricut().finally(() => scheduleCricut());
  }
  function closeCricut() {
    clearTimeout(cricutTimer);
    $('cricut-panel').hidden = true;
  }
  async function prepareCricutImage(file) {
    if (CRICUT_TYPES.includes(file.type) && file.size <= 20 * 1024 * 1024) return { blob: file, type: file.type };
    // HEIC ou image trop lourde : convertie dans le navigateur (PNG pour garder la transparence).
    const url = URL.createObjectURL(file);
    try {
      const image = await new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error('Image illisible : choisis une photo PNG ou JPEG.')); img.src = url; });
      const scale = Math.min(1, 4096 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      let blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob && blob.size <= 20 * 1024 * 1024) return { blob, type: 'image/png' };
      blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
      if (!blob) throw new Error('Conversion de l’image impossible.');
      return { blob, type: 'image/jpeg' };
    } finally { URL.revokeObjectURL(url); }
  }
  function useCricutFile(file) {
    if (!file.type.startsWith('image/')) { cricutNote = 'Il me faut une image (photo de ta planche de stickers).'; renderCricut(); return; }
    cricutFile = file;
    cricutNote = '';
    const preview = $('cricut-preview');
    if (preview.src) URL.revokeObjectURL(preview.src);
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
    $('cricut-drop-text').hidden = true;
    renderCricut();
  }
  $('cricut-input').addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) useCricutFile(file);
  });
  // Image générée (ex. planche Muse) → mode Cricut, prête à être découpée.
  async function sendImageToCricut(url, filename) {
    openCricut();
    cricutWantsNew = true;
    try {
      const response = await fetch(url, { credentials: 'same-origin' });
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      useCricutFile(new File([blob], filename || 'planche.png', { type: blob.type || 'image/png' }));
    } catch {
      cricutNote = 'Impossible de récupérer cette image (elle n’est gardée que 4 h).';
      renderCricut();
    }
  }
  // Envoi à la VM : Cricutastrophe sort de sa case, se glisse sous la planche et la pousse vers le haut.
  // La planche (en taille réelle) se transforme en 0 et 1 aux couleurs de l'image, qui filent dans
  // un Dynamic Island en haut de l'écran : il les avale, affiche la progression, puis « Planche reçue ».
  async function playCricutLaunch() {
    const preview = $('cricut-preview');
    if (!preview.src || preview.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const image = new Image();
    image.src = preview.src;
    try { await image.decode(); } catch { return; }
    const wrap = $('cricut-bot-wrap');
    wrap.scrollIntoView({ block: 'nearest' });
    const botBox = $('cricut-bot').getBoundingClientRect();
    const photo = preview.getBoundingClientRect();
    if (!botBox.width || !photo.width) return;

    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const at = (x, y, extra = '') => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) ${extra}`;
    const start = { x: botBox.left + botBox.width / 2, y: botBox.top + botBox.height / 2 };
    const center = { x: photo.left + photo.width / 2, y: photo.top + photo.height / 2 };
    const under = { x: center.x, y: Math.min(innerHeight - 50, photo.bottom + 18) };
    const lift = 34;  // la planche monte de 34 px quand il la pousse

    const layer = document.createElement('div');
    layer.className = 'cricut-launch';
    const card = document.createElement('div');
    card.className = 'launch-card';
    card.style.cssText = `left:${photo.left}px;top:${photo.top}px;width:${photo.width}px;height:${photo.height}px`;
    card.append(image);
    const island = document.createElement('div');
    island.className = 'launch-island';
    island.innerHTML = '<span class="island-ring"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle class="island-arc" cx="12" cy="12" r="9" pathLength="100"/><path class="island-check" d="m7.5 12.3 3 3 6-6.3"/></svg></span><span class="island-text"><b>Envoi à la VM</b><small>0 %</small></span>';
    const flyer = document.createElement('div');
    flyer.className = 'launch-flyer';
    // Le bot est dessiné dans un canvas : on fait voler le vrai (une copie serait vide), puis il retourne dans sa case.
    const bot = $('cricut-bot');
    flyer.append(bot);
    layer.append(card, flyer, island);
    document.body.append(layer);
    wrap.classList.add('is-away');
    preview.classList.add('is-taken');
    requestAnimationFrame(() => island.classList.add('is-open'));

    const comeBack = () => {
      if (!wrap.contains(bot)) wrap.prepend(bot);
      wrap.classList.remove('is-away');
    };
    try {
      // 1) Il sort de sa case, file sous la planche et la pousse vers le haut, puis rentre chez lui.
      const side = { x: (start.x + under.x) / 2 + 60, y: (start.y + under.y) / 2 };
      flyer.animate([
        { offset: 0, transform: at(start.x, start.y) },
        { offset: 0.06, transform: at(start.x, start.y + 4, 'scale(1.12,.86)') },
        { offset: 0.14, transform: at(start.x, start.y - 38, 'scale(.94,1.08)') },
        { offset: 0.26, transform: at(side.x, side.y, 'rotate(10deg)') },
        { offset: 0.4, transform: at(under.x, under.y, 'rotate(-4deg)') },
        { offset: 0.45, transform: at(under.x, under.y + 8, 'scale(1.12,.86)') },
        { offset: 0.5, transform: at(under.x, under.y - 18, 'scale(.92,1.1)') },
        { offset: 0.56, transform: at(under.x, under.y) },
        { offset: 0.8, transform: at(start.x, start.y - 30, 'rotate(-8deg)') },
        { offset: 0.92, transform: at(start.x, start.y + 3, 'scale(1.08,.92)') },
        { offset: 1, transform: at(start.x, start.y) },
      ], { duration: 2600, easing: 'ease-in-out', fill: 'both' });
      card.animate([
        { offset: 0, transform: 'translateY(0)' },
        { offset: 0.45, transform: 'translateY(0)' },
        { offset: 0.54, transform: `translateY(${-lift}px) perspective(700px) rotateX(10deg)`, easing: 'cubic-bezier(.2,1.6,.4,1)' },
        { offset: 1, transform: `translateY(${-lift}px) perspective(700px) rotateX(0)` },
      ], { duration: 2600, fill: 'both' });
      setTimeout(comeBack, 2650);
      await wait(1450);

      // 2) La planche se change en 0 et 1, de haut en bas, chaque chiffre de la couleur de son morceau d'image.
      let cell = Math.max(9, photo.width / 32);
      while ((photo.width / cell) * (photo.height / cell) > 900) cell += 1;
      const cols = Math.max(4, Math.round(photo.width / cell));
      const rows = Math.max(4, Math.round(photo.height / cell));
      const canvas = document.createElement('canvas');
      canvas.width = cols; canvas.height = rows;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0, cols, rows);
      let pixels = null;
      try { pixels = context.getImageData(0, 0, cols, rows).data; } catch { /* image illisible : chiffres violets */ }
      const target = island.getBoundingClientRect();
      const mouth = { x: target.left + target.width / 2, y: target.top + 18 };
      const sweep = 650;
      card.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)' }], { duration: sweep, easing: 'linear', fill: 'forwards' });
      const cellW = photo.width / cols, cellH = photo.height / rows;
      const bits = [];
      let firstArrival = Infinity, lastArrival = 0;
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const bit = document.createElement('i');
          bit.className = 'launch-bit';
          bit.textContent = Math.random() < 0.5 ? '0' : '1';
          let color = '#c4b5fd';
          if (pixels) {
            const k = (row * cols + col) * 4;
            let [r, g, b] = [pixels[k], pixels[k + 1], pixels[k + 2]];
            if (pixels[k + 3] < 40) [r, g, b] = [196, 181, 253];  // zone transparente
            else if (0.299 * r + 0.587 * g + 0.114 * b < 80) [r, g, b] = [r, g, b].map((v, i) => Math.round(v + ([196, 181, 253][i] - v) * 0.5));
            color = `rgb(${r},${g},${b})`;
          }
          bit.style.cssText = `color:${color};font-size:${(Math.min(cellW, cellH) * 1.15).toFixed(1)}px`;
          const x = photo.left + (col + 0.5) * cellW;
          const y = photo.top - lift + (row + 0.5) * cellH;
          const appear = (row / rows) * sweep;
          const hold = 160 + Math.random() * 260;
          const travel = 650 + Math.random() * 450;
          const total = hold + travel;
          firstArrival = Math.min(firstArrival, appear + total);
          lastArrival = Math.max(lastArrival, appear + total);
          // Petit écart sur le côté puis aspiration vers l'île, en rétrécissant.
          const curveX = x + (mouth.x - x) * 0.35 + (Math.random() - 0.5) * 60;
          const curveY = y + (mouth.y - y) * 0.45;
          bit.animate([
            { transform: at(x, y, 'scale(.4)'), opacity: 0 },
            { offset: 0.08, transform: at(x, y, 'scale(1.15)'), opacity: 1 },
            { offset: hold / total, transform: at(x, y, 'scale(1)'), opacity: 1 },
            { offset: hold / total + (1 - hold / total) * 0.55, transform: at(curveX, curveY, `scale(.8) rotate(${Math.round((Math.random() - 0.5) * 120)}deg)`), opacity: 1 },
            { transform: at(mouth.x + (Math.random() - 0.5) * 30, mouth.y, 'scale(.25)'), opacity: 0.2 },
          ], { duration: total, delay: appear, easing: 'cubic-bezier(.55,0,.75,.4)', fill: 'both' });
          bits.push(bit);
        }
      }
      for (const bit of bits) layer.insertBefore(bit, island);  // les chiffres passent sous l'île
      const flicker = setInterval(() => { for (const bit of bits) if (Math.random() < 0.15) bit.textContent = bit.textContent === '0' ? '1' : '0'; }, 90);

      // 3) L'île avale les chiffres : elle s'élargit, pulse et affiche la progression, puis « Planche reçue ».
      const label = island.querySelector('small');
      const began = performance.now();
      await wait(Math.max(0, firstArrival - 60));
      island.classList.add('is-eating');
      await new Promise((resolve) => {
        const tick = () => {
          const elapsed = performance.now() - began;
          const percent = Math.min(100, Math.max(0, Math.round((elapsed - firstArrival) / Math.max(1, lastArrival - firstArrival) * 100)));
          label.textContent = `${percent} %`;
          island.style.setProperty('--progress', percent);
          if (elapsed >= lastArrival) resolve(); else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      clearInterval(flicker);
      for (const bit of bits) bit.remove();
      island.classList.remove('is-eating');
      island.classList.add('is-done');
      island.querySelector('b').textContent = 'Planche reçue';
      label.textContent = 'VM NathGPT';
      await wait(1300);
      island.classList.remove('is-done', 'is-open');
      island.classList.add('is-closing');
      await wait(450);
    } finally {
      comeBack();
      preview.classList.remove('is-taken');
      layer.remove();
    }
  }
  $('cricut-start').addEventListener('click', async () => {
    if (!cricutFile) return;
    playCricutLaunch().catch(() => {
      if (!$('cricut-bot-wrap').contains($('cricut-bot'))) $('cricut-bot-wrap').prepend($('cricut-bot'));
      $('cricut-bot-wrap').classList.remove('is-away');
      $('cricut-preview').classList.remove('is-taken');
      document.querySelector('.cricut-launch')?.remove();
    });
    $('cricut-start').disabled = true;
    cricutNote = 'J’envoie ta planche à la VM…';
    renderCricut();
    try {
      const { blob, type } = await prepareCricutImage(cricutFile);
      const image = await readAsBase64(blob);
      const data = await api('/api/cricut/jobs', { method: 'POST', body: JSON.stringify({ image, type, name: cricutFile.name }) });
      cricutJob = data.job;
      cricutFile = null;
      cricutWantsNew = false;
      cricutNote = '';
      $('cricut-preview').hidden = true;
      $('cricut-drop-text').hidden = false;
      if ('Notification' in window && Notification.permission === 'default') askForNotifications(true);
      else ensurePushSubscription();
    } catch (error) {
      cricutNote = `Oups… ${error.message}`;
    }
    renderCricut();
    scheduleCricut(1500);
  });
  // « Tout télécharger » : sur iPhone, menu de partage (« Enregistrer N images » dans Photos) ;
  // ailleurs, un téléchargement par PNG. Les images sont préchargées pour que le partage parte
  // directement dans le toucher (iOS refuse un partage lancé après une longue attente).
  let cricutCache = { id: '', files: [] };
  async function prefetchCricutFiles(job) {
    const key = `${job.id}:${job.files.join(',')}`;
    if (cricutCache.key === key) return cricutCache.ready;
    cricutCache = { key, id: job.id, files: [] };
    cricutCache.ready = Promise.all(job.files.map(async (name) => {
      const response = await fetch(cricutUrl(name), { credentials: 'same-origin' });
      if (!response.ok) throw new Error('Image indisponible');
      return new File([await response.blob()], name, { type: 'image/png' });
    })).then((files) => { if (cricutCache.key === key) cricutCache.files = files; return files; }).catch(() => []);
    return cricutCache.ready;
  }
  function markCricutDownloaded(job) {
    // Le ZIP marque toutes les images comme téléchargées (et lance la suppression dans 10 min).
    fetch(`/api/cricut/jobs/${job.id}/zip`, { credentials: 'same-origin' }).catch(() => {}).finally(() => setTimeout(refreshCricut, 800));
  }
  $('cricut-all').addEventListener('click', async () => {
    const job = cricutJob;
    if (!job?.files.length) return;
    let files = cricutCache.id === job.id ? cricutCache.files : [];
    const canShareFiles = (list) => list.length && navigator.canShare?.({ files: list });
    if (canShareFiles(files)) {
      try {
        await navigator.share({ files, title: 'Stickers Cricut' });
        markCricutDownloaded(job);
      } catch (error) {
        if (error.name !== 'AbortError') cricutNote = 'Le partage a échoué : essaie « Télécharger en ZIP ».';
        renderCricut();
      }
      return;
    }
    if (!files.length && navigator.canShare) {
      cricutNote = 'Je prépare tes images… touche encore « Tout télécharger » dans un instant.';
      renderCricut();
      files = await prefetchCricutFiles(job);
      cricutNote = files.length ? 'Images prêtes : touche « Tout télécharger » pour les enregistrer.' : 'Images indisponibles : essaie « Télécharger en ZIP ».';
      renderCricut();
      if (canShareFiles(files)) return;
    }
    // Ordinateur : un téléchargement par image, espacés pour que le navigateur les accepte tous.
    for (const name of job.files) {
      const link = document.createElement('a');
      link.href = cricutUrl(name, true);
      link.download = name;
      document.body.append(link);
      link.click();
      link.remove();
      await wait(350);
    }
    setTimeout(refreshCricut, 1500);
  });
  $('cricut-new').addEventListener('click', () => { cricutWantsNew = true; cricutNote = ''; renderCricut(); });
  $('cricut-delete').addEventListener('click', async () => {
    if (!cricutJob || !window.confirm('Supprimer cette planche et ses stickers de la VM ?')) return;
    try { await api(`/api/cricut/jobs/${cricutJob.id}`, { method: 'DELETE' }); } catch (error) { cricutNote = error.message; }
    await refreshCricut();
  });
  // Après un téléchargement, on met à jour les coches et le compte à rebours de suppression.
  $('cricut-panel').addEventListener('click', (event) => {
    const save = event.target.closest('[data-sticker-save]')?.dataset.stickerSave;
    const open = event.target.closest('[data-sticker-open]')?.dataset.stickerOpen;
    if (save) saveFile(cricutUrl(save, true), save).catch(() => {}).finally(() => setTimeout(refreshCricut, 800));
    else if (open) openViewer(cricutUrl(open), open, cricutUrl(open, true));
    else if (event.target.closest('#cricut-zip')) saveFile(`/api/cricut/jobs/${cricutJob.id}/zip`, 'stickers-cricut.zip').catch(() => {}).finally(() => setTimeout(refreshCricut, 800));
  });
  $('cricut-button').addEventListener('click', openCricut);
  $('cricut-close').addEventListener('click', closeCricut);

  // Notifications push : abonne l'appareil pour être prévenu même app fermée.
  function base64UrlBytes(value) {
    const text = atob(value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4));
    return Uint8Array.from(text, (character) => character.charCodeAt(0));
  }
  async function ensurePushSubscription() {
    if (!account || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const { key } = await api('/api/push/key');
      if (!key) return;
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      const options = { userVisibleOnly: true, applicationServerKey: base64UrlBytes(key) };
      if (!subscription) {
        subscription = await registration.pushManager.subscribe(options);
      }
      await api('/api/push/subscribe', { method: 'POST', body: JSON.stringify(subscription.toJSON()) });
    } catch { /* notifications push indisponibles sur cet appareil */ }
  }
  // Rôles : donner un accès tout de suite ou le programmer à une date et une heure.
  let roleAccounts = [];
  let roleKind = 'cricut';
  let roleWhen = 'now';
  const ROLE_NAMES = { cricut: 'Cricut', tiktok: 'Compte Tik', is_admin: 'Admin' };
  function roleMessage(text, tone = '') {
    $('role-message').textContent = text;
    $('role-message').className = `admin-message ${tone}`;
    $('role-message').hidden = !text;
  }
  function renderRoleCurrent() {
    const selected = roleAccounts.find((item) => item.key === $('role-account').value);
    if (!selected) { $('role-current').replaceChildren(); return; }
    const chips = Object.keys(ROLE_NAMES).map((role) => `<span class="role-chip ${selected[role] ? 'on' : ''}">${ROLE_NAMES[role]} ${selected[role] ? '✓' : '—'}</span>`);
    $('role-current').innerHTML = chips.join('');
    $('role-revoke').disabled = !selected[roleKind];
  }
  function formatGrantDate(ms) {
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
  }
  async function refreshRoles() {
    try {
      const [{ accounts }, { grants }] = await Promise.all([api('/api/admin/accounts'), api('/api/admin/grants')]);
      const current = $('role-account').value;
      roleAccounts = accounts;
      $('role-account').innerHTML = accounts.map((item) => `<option value="${escapeHtml(item.key)}">${escapeHtml(item.pseudo)}</option>`).join('');
      if (accounts.some((item) => item.key === current)) $('role-account').value = current;
      renderRoleCurrent();
      $('role-grants').innerHTML = grants.length
        ? `<strong>Accès programmés</strong>${grants.map((grant) => `<div class="role-grant"><span><b>${escapeHtml(grant.pseudo)}</b> · ${ROLE_NAMES[grant.role] || grant.role}<small>${escapeHtml(formatGrantDate(grant.grant_at))}</small></span><button type="button" data-cancel-grant="${grant.id}">Annuler</button></div>`).join('')}`
        : '';
    } catch (error) { roleMessage(error.message, 'bad'); }
  }
  function pickSegment(container, attribute, value) {
    for (const item of container.children) item.classList.toggle('is-active', item.dataset[attribute] === value);
  }
  $('role-kind').addEventListener('click', (event) => {
    const button = event.target.closest('[data-role]');
    if (!button) return;
    roleKind = button.dataset.role;
    pickSegment($('role-kind'), 'role', roleKind);
    renderRoleCurrent();
  });
  $('role-when').addEventListener('click', (event) => {
    const button = event.target.closest('[data-when]');
    if (!button) return;
    roleWhen = button.dataset.when;
    pickSegment($('role-when'), 'when', roleWhen);
    $('role-date-field').hidden = roleWhen !== 'later';
    $('role-give').textContent = roleWhen === 'later' ? 'Programmer l’accès' : 'Donner l’accès';
    if (roleWhen === 'later' && !$('role-date').value) {
      // Par défaut : dans une heure, à la minute près (heure locale du téléphone).
      const soon = new Date(Date.now() + 3600000);
      soon.setSeconds(0, 0);
      $('role-date').value = new Date(soon.getTime() - soon.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }
  });
  $('role-account').addEventListener('change', renderRoleCurrent);
  $('role-give').addEventListener('click', async () => {
    const key = $('role-account').value;
    const pseudo = roleAccounts.find((item) => item.key === key)?.pseudo || key;
    if (!key) return;
    let grantAt = null;
    if (roleWhen === 'later') {
      const date = new Date($('role-date').value);
      if (!$('role-date').value || Number.isNaN(date.getTime())) { roleMessage('Choisis une date et une heure.', 'bad'); return; }
      grantAt = date.getTime();
    }
    $('role-give').disabled = true;
    try {
      const result = await api('/api/admin/grants', { method: 'POST', body: JSON.stringify({ account_key: key, role: roleKind, grant_at: grantAt }) });
      roleMessage(result.applied ? `${pseudo} a reçu l’accès ${ROLE_NAMES[roleKind]} et a été prévenu(e).`
        : `Accès ${ROLE_NAMES[roleKind]} programmé pour ${pseudo} : ${formatGrantDate(result.grant.grant_at)}.`, 'ok');
      await refreshRoles();
    } catch (error) { roleMessage(error.message, 'bad'); }
    finally { $('role-give').disabled = false; }
  });
  $('role-revoke').addEventListener('click', async () => {
    const key = $('role-account').value;
    const pseudo = roleAccounts.find((item) => item.key === key)?.pseudo || key;
    if (!key || !window.confirm(`Retirer l’accès ${ROLE_NAMES[roleKind]} à ${pseudo} ?`)) return;
    try {
      await api('/api/admin/roles/revoke', { method: 'POST', body: JSON.stringify({ account_key: key, role: roleKind }) });
      roleMessage(`Accès ${ROLE_NAMES[roleKind]} retiré à ${pseudo}.`, 'ok');
      await refreshRoles();
    } catch (error) { roleMessage(error.message, 'bad'); }
  });
  $('role-grants').addEventListener('click', async (event) => {
    const id = event.target.closest('[data-cancel-grant]')?.dataset.cancelGrant;
    if (!id) return;
    try { await api(`/api/admin/grants/${id}`, { method: 'DELETE' }); roleMessage('Programmation annulée.', 'ok'); }
    catch (error) { roleMessage(error.message, 'bad'); }
    await refreshRoles();
  });

  // Accès reçus : bannière dans l'app (en plus de la notification push) et menu mis à jour.
  let noticesShowing = false;
  async function refreshAccountFlags() {
    try {
      const { account: fresh } = await api('/api/auth/me');
      if (account?.key !== fresh.key) return;
      account.isAdmin = fresh.is_admin === true;
      account.cricut = fresh.cricut === true;
      $('admin-button').hidden = !account.isAdmin;
      $('cricut-button').hidden = !account.cricut;
    $('tiktok-button').hidden = !(account.tiktok || account.isAdmin);
    } catch { /* hors ligne */ }
  }
  async function checkNotices() {
    if (!account || noticesShowing) return;
    let items = [];
    try { ({ notices: items } = await api('/api/notices')); } catch { return; }
    if (!items.length) return;
    noticesShowing = true;
    await refreshAccountFlags();
    const notice = items[0];
    const done = () => { noticesShowing = false; api(`/api/notices/${notice.id}/seen`, { method: 'POST' }).catch(() => {}).finally(() => setTimeout(checkNotices, 400)); };
    notificationBanner('Nouvel accès 🎉', `Tu viens de recevoir ${notice.label} !`, [
      { label: 'Plus tard', onSelect: done },
      { label: 'Ouvrir', primary: true, onSelect: () => { done(); if (notice.role === 'cricut') openCricut(); else openAdmin(); } },
    ]);
  }
  setInterval(() => { if (document.visibilityState === 'visible') checkNotices(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkNotices(); });
  // Images et fichiers : sur iPhone (app installée), ouvrir un fichier l'affiche en plein écran sans
  // bouton retour. On montre donc les images dans une visionneuse de la page, et « Enregistrer »
  // passe par le menu de partage d'iOS (Enregistrer l'image / Enregistrer dans Fichiers).
  const isStandaloneApple = () => isAppleDevice && (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches);
  async function fetchFile(url, filename) {
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) throw new Error('Fichier indisponible (peut-être expiré).');
    const blob = await response.blob();
    return new File([blob], filename, { type: blob.type || 'application/octet-stream' });
  }
  async function saveFile(url, filename) {
    const canShareFiles = (file) => Boolean(navigator.canShare?.({ files: [file] }));
    if (isAppleDevice && navigator.canShare) {
      const file = await fetchFile(url, filename);
      if (canShareFiles(file)) {
        try { await navigator.share({ files: [file] }); }
        catch (error) {
          // Partage refusé faute de toucher récent : le fichier est prêt, on redemande un toucher.
          if (error.name === 'NotAllowedError') {
            notificationBanner('Fichier prêt', `Touche « Enregistrer » pour garder ${filename}.`, [
              { label: 'Annuler', onSelect: () => {} },
              { label: 'Enregistrer', primary: true, onSelect: () => { navigator.share({ files: [file] }).catch(() => {}); } },
            ]);
          }
        }
        return;
      }
    }
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
  }
  function openViewer(src, filename, saveUrl = src) {
    closeViewer();
    const viewer = document.createElement('div');
    viewer.className = 'image-viewer';
    viewer.setAttribute('role', 'dialog');
    viewer.setAttribute('aria-label', 'Image');
    viewer.innerHTML = `<img src="${escapeHtml(src)}" alt=""><div class="image-viewer-bar"><button type="button" data-viewer-close>${icon('x', 18)} Fermer</button>${filename ? `<button type="button" class="is-primary" data-viewer-save>${icon('arrow-up', 16)} Enregistrer</button>` : ''}</div>`;
    viewer.addEventListener('click', (event) => {
      if (event.target.closest('[data-viewer-save]')) saveFile(saveUrl, filename).catch((error) => notificationBanner('Enregistrement impossible', error.message, [{ label: 'OK', primary: true, onSelect: () => {} }]));
      else if (event.target.closest('[data-viewer-close]') || event.target === viewer) closeViewer();
    });
    document.body.append(viewer);
  }
  function closeViewer() { document.querySelector('.image-viewer')?.remove(); }
  $('messages').addEventListener('click', (event) => {
    const open = event.target.closest('[data-image-open]');
    const save = event.target.closest('[data-image-save]');
    const toCricut = event.target.closest('[data-image-cricut]');
    const edit = event.target.closest('[data-image-edit]');
    if (edit) { event.preventDefault(); startImageEdit(edit); return; }
    if (toCricut) { event.preventDefault(); sendImageToCricut(toCricut.dataset.imageCricut, toCricut.dataset.filename); return; }
    if (save) { event.preventDefault(); saveFile(save.dataset.imageSave, save.dataset.filename).catch(() => {}); }
    else if (open) { event.preventDefault(); openViewer(open.dataset.imageOpen, open.dataset.filename); }
  });

  // Libérer : quand NathGPT reste bloqué sur « Génère une réponse ».
  $('admin-release').addEventListener('click', async () => {
    if (!window.confirm('Arrêter la génération en cours et libérer NathGPT ?')) return;
    $('admin-release').disabled = true;
    adminMessage('Libération en cours…', 'busy');
    try {
      const result = await api('/api/admin/release', { method: 'POST' });
      adminMessage(result.released ? 'NathGPT est libéré.' : 'NathGPT est toujours bloqué : utilise « Relancer NathGPT ».', result.released ? 'ok' : 'bad');
    } catch (error) { adminMessage(`Libération impossible : ${error.message}`, 'bad'); }
    finally { $('admin-release').disabled = false; refreshAdminStatus(); }
  });
  // Quitter l'app ne coupe plus rien : la génération continue sur le serveur et revient à la réouverture.
  let leavingPage = false;
  window.addEventListener('pagehide', (event) => { if (!event.persisted) leavingPage = true; });
  window.addEventListener('pageshow', () => { leavingPage = false; });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && account) { event.preventDefault(); newChat(); }
    if (event.key === 'Escape') {
      if (!$('voice-panel').hidden) { event.preventDefault(); cancelVoice(); }
      else if (!$('admin-panel').hidden) closeAdmin();
      else if (!$('cricut-panel').hidden) closeCricut();
      else { closeMenu(); closeUsageInfo(); closeSidebar(); }
    }
  });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && !$('voice-panel').hidden) cancelVoice();
  });

  // Téléphone : on demande d'installer NathGPT sur l'écran d'accueil (obligatoire sur iPhone/iPad, proposé sur Android).
  const deviceUA = navigator.userAgent;
  const isAppleMobile = /iPhone|iPad|iPod/.test(deviceUA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const INSTALL_SKIP_KEY = 'nathgpt-install-skip';
  const glyphs = {
    share: '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2"/>',
    add: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
    more: '<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>',
    phone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/>',
  };
  const glyph = (name) => `<span class="install-glyph"><svg viewBox="0 0 24 24" aria-hidden="true">${glyphs[name]}</svg></span>`;
  function inAppBrowser() {
    const match = deviceUA.match(/Instagram|FBAN|FBAV|Snapchat|TikTok|musical_ly|BytedanceWebview|Discord|LinkedInApp|Line\/|Twitter|GSA\//);
    if (!match) return '';
    return { FBAN: 'Facebook', FBAV: 'Facebook', musical_ly: 'TikTok', BytedanceWebview: 'TikTok', LinkedInApp: 'LinkedIn', 'Line/': 'LINE', 'GSA/': 'Google' }[match[0]] || match[0];
  }
  // iPhone / iPad : NathGPT ne s'utilise que depuis l'écran d'accueil (seul moyen d'y recevoir les notifications).
  function requiresHomeScreen(nav = navigator, standaloneMedia = matchMedia('(display-mode: standalone)').matches) {
    const ios = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    return ios && nav.standalone !== true && !standaloneMedia;
  }
  // Android : l'installation est proposée, et peut être repoussée d'une semaine.
  function suggestsInstall(nav = navigator, standaloneMedia = matchMedia('(display-mode: standalone)').matches, skippedAt = 0, now = Date.now()) {
    if (!/Android/.test(nav.userAgent) || standaloneMedia) return false;
    return !(skippedAt && now - skippedAt < 7 * 24 * 60 * 60 * 1000);
  }
  function renderInstallPage(installed = false) {
    const inApp = inAppBrowser();
    const otherIOSBrowser = isAppleMobile && /CriOS|FxiOS|EdgiOS/.test(deviceUA);
    const iphoneSafari = isAppleMobile && /iPhone|iPod/.test(deviceUA) && !otherIOSBrowser && !inApp;
    let steps = [];
    let warning = '';
    if (installed) {
      $('install-title').textContent = 'NathGPT est installé';
      $('install-lead').textContent = 'Ferme cette page et ouvre NathGPT depuis son icône sur ton écran d’accueil.';
    } else if (isAppleMobile) {
      if (inApp) warning = `Tu es dans ${inApp} : l’installation n’y est pas possible. Ouvre ce lien dans Safari (menu ••• › Ouvrir dans Safari).`;
      steps = [
        [`Touche ${glyph('share')} <strong>Partager</strong>`, otherIOSBrowser ? 'Dans la barre d’adresse, en haut.' : 'En bas de Safari, ou dans le menu •••.'],
        [`Choisis ${glyph('add')} <strong>Sur l’écran d’accueil</strong>`, 'Fais défiler la liste si tu ne le vois pas.'],
        ['Touche <strong>Ajouter</strong>, puis ouvre <strong>NathGPT</strong> depuis son icône', 'Tu te connecteras dans l’app avec ton pseudo.'],
      ];
    } else {
      if (inApp) warning = `Tu es dans ${inApp} : l’installation n’y est pas possible. Ouvre ce lien dans Chrome (menu ⋮ › Ouvrir dans Chrome).`;
      steps = installPromptEvent ? [] : [
        [`Ouvre le menu ${glyph('more')} du navigateur`, 'En haut à droite dans Chrome, en bas dans Samsung Internet.'],
        [`Touche ${glyph('phone')} <strong>Installer l’application</strong>`, 'Parfois appelé « Ajouter à l’écran d’accueil ».'],
        ['Ouvre <strong>NathGPT</strong> depuis sa nouvelle icône', 'Tu te connecteras dans l’app avec ton pseudo.'],
      ];
    }
    $('install-warning').textContent = warning;
    $('install-warning').hidden = !warning;
    $('install-native').hidden = installed || !installPromptEvent || Boolean(inApp);
    $('install-steps').hidden = installed || !steps.length;
    $('install-steps').innerHTML = steps.map(([text, hint], index) => `<li><span class="install-step-num">${index + 1}</span><span class="install-step-text">${text}<small>${hint}</small></span></li>`).join('');
    $('install-skip').hidden = isAppleMobile;
    $('install-skip').textContent = installed ? 'Continuer ici' : 'Continuer dans le navigateur';
    $('install-pointer').hidden = installed || !iphoneSafari;
  }
  function showInstallPage() {
    renderInstallPage();
    $('auth-page').hidden = true;
    $('app-shell').hidden = true;
    $('install-page').hidden = false;
  }
  $('install-native').addEventListener('click', async () => {
    if (!installPromptEvent) return;
    const prompt = installPromptEvent;
    installPromptEvent = null;
    prompt.prompt();
    const choice = await prompt.userChoice.catch(() => null);
    renderInstallPage(choice?.outcome === 'accepted');
  });
  $('install-skip').addEventListener('click', () => {
    localStorage.setItem(INSTALL_SKIP_KEY, String(Date.now()));
    $('install-page').hidden = true;
    boot();
  });
  function boot() {
    // La session est un cookie httpOnly : on demande au serveur quel compte est connecté.
    api('/api/auth/me')
      .then((data) => {
        startSession(data.account);
      })
      .catch(() => showAuth());
  }

  if (requiresHomeScreen() || suggestsInstall(navigator, undefined, Number(localStorage.getItem(INSTALL_SKIP_KEY) || 0))) showInstallPage();
  else boot();
})();
