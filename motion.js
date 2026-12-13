// Animations de l'interface (inspirées des primitives d'animate-ui.com) :
// ressorts courts en ease-out, sorties plus rapides que les entrées,
// uniquement transform/opacity, et rien si l'utilisateur réduit les animations.
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (id) => document.getElementById(id);

  // 1) Messages : seuls les NOUVEAUX messages entrent (le fil est re-rendu à chaque mot).
  const seen = new Set();
  let lastTitle = '';
  function keyOf(row, index) {
    return row.dataset.messageId || `u${index}:${(row.textContent || '').slice(0, 40)}`;
  }
  function markMessages() {
    const box = $('messages');
    if (!box) return;
    const rows = [...box.querySelectorAll('.message-row')];
    const title = $('topbar-title-text')?.textContent || '';
    const switched = title !== lastTitle;
    lastTitle = title;
    rows.forEach((row, index) => {
      const key = keyOf(row, index);
      if (seen.has(key)) return;
      seen.add(key);
      if (reduced.matches) return;
      // Ouverture d'une conversation : seuls les 4 derniers messages glissent, en cascade.
      if (switched && index < rows.length - 4) return;
      row.style.setProperty('--enter-delay', switched ? `${(index - Math.max(0, rows.length - 4)) * 60}ms` : '0ms');
      row.classList.add('is-entering');
      row.addEventListener('animationend', () => row.classList.remove('is-entering'), { once: true });
    });
  }

  // 2) Pastille glissante des sélecteurs (onglets / segments / puces du formulaire stickers).
  const SEGMENTS = '.admin-segment, .sticker-chips';
  function placePill(group) {
    const active = group.querySelector('.is-active, .is-on');
    let pill = group.querySelector(':scope > .seg-pill');
    if (!active) { if (pill) pill.style.opacity = '0'; return; }
    if (!pill) {
      pill = document.createElement('span');
      pill.className = 'seg-pill';
      pill.setAttribute('aria-hidden', 'true');
      group.prepend(pill);
      group.classList.add('has-pill');
    }
    pill.style.opacity = '1';
    // Taille posée sans animation ; seul le déplacement (transform) est animé.
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.height = `${active.offsetHeight}px`;
    pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
  }
  const placeAll = () => document.querySelectorAll(SEGMENTS).forEach(placePill);

  // 3) Chiffres qui changent (état de la VM) : petit glissement vers le haut.
  function tickValues(mutations) {
    if (reduced.matches) return;
    for (const mutation of mutations) {
      const target = mutation.target.nodeType === 3 ? mutation.target.parentElement : mutation.target;
      const value = target?.closest?.('.admin-chip strong');
      if (!value) continue;
      value.classList.remove('is-ticking');
      void value.offsetWidth;
      value.classList.add('is-ticking');
    }
  }

  function start() {
    const messages = $('messages');
    if (messages) new MutationObserver(markMessages).observe(messages, { childList: true });
    markMessages();
    new MutationObserver((mutations) => {
      // Un panneau qui s'ouvre (hidden/open) ou un segment qui change : on remesure.
      if (mutations.some((m) => m.attributeName !== 'class' || m.target.closest?.(SEGMENTS))) requestAnimationFrame(placeAll);
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] });
    const status = $('admin-status');
    if (status) new MutationObserver(tickValues).observe(status, { subtree: true, childList: true, characterData: true });
    addEventListener('resize', () => requestAnimationFrame(placeAll));
    requestAnimationFrame(placeAll);
    document.documentElement.classList.add('motion-ready');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
