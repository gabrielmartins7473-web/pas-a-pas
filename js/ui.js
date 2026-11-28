// Petits outils d'interface : échappement, toasts, feuilles du bas, confettis, icônes.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

/** 1200 → « 1 200 » (espace fine insécable, à la française). */
export const fmt = (n) => Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export const fmtKg = (n) => (Math.round(n * 10) / 10).toString().replace('.', ',');

export const plural = (n, one, many) => `${fmt(n)} ${n > 1 ? many : one}`;

export const ptsTxt = (n) => `${fmt(n)} point${n > 1 ? "s" : ""}`;

export function parseNumber(v) {
  const n = parseFloat(String(v).replace(',', '.').replace(/\s/g, ''));
  return Number.isFinite(n) ? n : null;
}

/* ---------- Toast ---------- */

let toastTimer;
export function toast(message, { tone = 'ok', duration = 2600 } = {}) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.className = `toast toast-${tone}`;
  el.innerHTML = esc(message);
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

/* ---------- Feuille du bas (modale) ---------- */

/**
 * sheet({ title, icon, html, actions: [{ label, kind: 'primary'|'secondary'|'danger'|'link', onClick, href }] })
 * onClick peut retourner false pour garder la feuille ouverte.
 */
export function sheet({ title = '', icon = '', html = '', actions = [], onOpen, onClose, dismissible = true, className = '' }) {
  const wrap = document.createElement('div');
  wrap.className = `sheet-wrap ${className}`;
  wrap.innerHTML = `
    <div class="sheet-backdrop" data-close></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-grip" aria-hidden="true"></div>
      ${icon ? `<div class="sheet-icon" aria-hidden="true">${icon}</div>` : ''}
      ${title ? `<h2 class="sheet-title">${esc(title)}</h2>` : ''}
      <div class="sheet-body">${html}</div>
      <div class="sheet-actions">
        ${actions.map((a, i) => a.href
          ? `<a class="btn btn-${a.kind || 'secondary'}" href="${esc(a.href)}" data-i="${i}">${a.label}</a>`
          : `<button type="button" class="btn btn-${a.kind || 'secondary'}" data-i="${i}">${a.label}</button>`).join('')}
      </div>
    </div>`;
  document.body.appendChild(wrap);
  document.body.classList.add('no-scroll');
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    wrap.classList.remove('open');
    document.body.classList.remove('no-scroll');
    setTimeout(() => wrap.remove(), 250);
    onClose?.();
  };
  wrap.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-close]') && dismissible) return close();
    const btn = ev.target.closest('[data-i]');
    if (!btn) return;
    const a = actions[Number(btn.dataset.i)];
    if (a.href) return; // un lien (ex. appel) laisse la feuille ouverte
    const keep = await a.onClick?.(wrap, ev);
    if (keep !== false) close();
  });
  requestAnimationFrame(() => wrap.classList.add('open'));
  onOpen?.(wrap);
  const focusable = wrap.querySelector('input, textarea');
  if (focusable && !focusable.dataset.nofocus) setTimeout(() => focusable.focus(), 300);
  return close;
}

/* ---------- Confettis ---------- */

export function confetti({ duration = 2600, count = 140 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const resize = () => {
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
  };
  resize();
  const colors = ['#E8704D', '#F2B544', '#5FA777', '#7C9BD6', '#C792D8', '#F59E7A'];
  const parts = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: -Math.random() * canvas.height * 0.5,
    w: (6 + Math.random() * 6) * dpr,
    h: (8 + Math.random() * 8) * dpr,
    vx: (Math.random() - 0.5) * 2 * dpr,
    vy: (2 + Math.random() * 3) * dpr,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.2,
    c: colors[Math.floor(Math.random() * colors.length)],
  }));
  const t0 = performance.now();
  const frame = (t) => {
    const elapsed = t - t0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = elapsed > duration - 600 ? Math.max(0, (duration - elapsed) / 600) : 1;
    for (const p of parts) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.03 * dpr;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (elapsed < duration) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

/* ---------- Icônes (traits simples) ---------- */

const svg = (d, extra = '') => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;

export const ICONS = {
  accueil: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>'),
  seances: svg('<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5-6-3.5Z" fill="currentColor"/>'),
  missions: svg('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
  progres: svg('<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>'),
  reglages: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>'),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 'stroke-width="3"'),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.6"'),
  moins: svg('<path d="M5 12h14"/>', 'stroke-width="2.6"'),
  gauche: svg('<path d="m15 18-6-6 6-6"/>', 'stroke-width="2.6"'),
  droite: svg('<path d="m9 18 6-6-6-6"/>', 'stroke-width="2.6"'),
  retour: svg('<path d="m15 18-6-6 6-6"/>', 'stroke-width="2.6"'),
  play: svg('<path d="M7 4.5v15l12-7.5-12-7.5Z" fill="currentColor"/>'),
  pause: svg('<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/>'),
  phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>'),
  coeur: svg('<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>'),
  son: svg('<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>'),
  muet: svg('<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="m23 9-6 6M17 9l6 6"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>'),
  telecharger: svg('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>'),
  importer: svg('<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 21h14"/>'),
  cadeau: svg('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>'),
  cadenas: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  partager: svg('<path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><rect x="4" y="11" width="16" height="10" rx="2" stroke-dasharray="0"/>'),
  fermer: svg('<path d="M18 6 6 18M6 6l12 12"/>', 'stroke-width="2.6"'),
  ajouter: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>'),
  flecheBas: svg('<path d="M12 4v15"/><path d="m5 13 7 7 7-7"/>', 'stroke-width="3"'),
};

/* ---------- Phrases douces ---------- */

const PHRASES = [
  'Chaque petit pas compte.',
  'Tu avances à ton rythme, et c’est parfait.',
  'Bouger un peu, c’est déjà beaucoup.',
  'Ton corps te remercie pour chaque effort.',
  'Aujourd’hui, sois douce avec toi-même.',
  'La régularité vaut mieux que l’intensité.',
  'Ce qui compte, ce sont tes actions, pas la balance.',
  'Un jour après l’autre.',
  'Le repos fait aussi partie du progrès.',
  'Tu es plus forte que tu ne le crois.',
  'Chaque séance est une petite victoire.',
  'Respire, souris, avance.',
  'Petit à petit, l’oiseau fait son nid.',
  'Prendre soin de toi, c’est important.',
  'Pas besoin d’aller vite pour aller loin.',
  'Fais de ton mieux, ça suffit largement.',
  'On est fiers de toi, déjà.',
];

export function phraseDuJour(key) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PHRASES[h % PHRASES.length];
}

export const BRAVO = ['Bravo !', 'Super !', 'Bien joué !', 'Génial !', 'Top !', 'Magnifique !'];
export const bravo = () => BRAVO[Math.floor(Math.random() * BRAVO.length)];

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => window.navigator.standalone === true
  || matchMedia('(display-mode: standalone)').matches;
