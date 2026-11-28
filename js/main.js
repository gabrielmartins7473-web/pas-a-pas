// Démarrage de l'appli : navigation, sauvegarde, célébrations, mises à jour.

import { load, save, loadSeance, clearSeance, requestPersistence } from './store.js';
import { addEntry, removeEntry, pendingLevelUp, levelInfo } from './rules.js';
import { todayKey, daysBetween } from './dates.js';
import { toast, sheet, confetti, esc, fmt, ICONS, bravo, ptsTxt } from './ui.js';
import { openPlayer, isPlayerOpen } from './player.js';
import { seanceInfo, buildPlan } from './seances.js';
import { bindChartTips } from './charts.js';

import * as accueil from './screens/accueil.js';
import * as seances from './screens/seances.js';
import * as missions from './screens/missions.js';
import * as progres from './screens/progres.js';
import * as reglages from './screens/reglages.js';
import * as sante from './screens/sante.js';
import * as onboarding from './screens/onboarding.js';
import * as installation from './screens/installation.js';

const SCREENS = { accueil, seances, seance: seances, missions, progres, reglages, sante };
const NAV = [
  ['accueil', 'Accueil'],
  ['seances', 'Séances'],
  ['missions', 'Missions'],
  ['progres', 'Progrès'],
  ['reglages', 'Réglages'],
];
const PARENT = { seance: 'seances', sante: 'accueil' };

const params = new URLSearchParams(location.search);

const app = {
  state: load(),
  ui: { day: todayKey() },
  route: 'accueil',
  param: null,
  testSpeed: Math.max(1, Math.min(120, Number(params.get('vitesse')) || 1)),

  /** Modifie les données, sauvegarde, puis redessine l'écran. */
  commit(fn, { silent = false, celebrate = true } = {}) {
    const r = fn(app.state);
    if (!save(app.state)) toast('Impossible d’enregistrer sur ce téléphone (stockage plein ?)', { tone: 'warn', duration: 5000 });
    if (!silent) render();
    if (celebrate && !isPlayerOpen()) setTimeout(checkLevelUp, 350);
    return r;
  },

  go(route) {
    if (location.hash === `#${route}`) render();
    else location.hash = `#${route}`;
  },

  rerender: () => render(),

  /** Coche une activité et félicite. */
  addActivity(key, type, opts = {}) {
    let res = null;
    app.commit((s) => { res = addEntry(s, key, type, opts); });
    if (!res) {
      toast('C’est déjà noté 😊');
      return null;
    }
    const pts = res.entry.points;
    if (res.capped && pts === 0) toast('Objectif du jour atteint, repose-toi ! 🌿', { tone: 'rest', duration: 3500 });
    else if (res.capped) toast(`+${ptsTxt(pts)} · Objectif du jour atteint, repose-toi !`, { tone: 'rest', duration: 3500 });
    else toast(`${bravo()} +${ptsTxt(pts)}`);
    if (res.bonus === 'gagne') setTimeout(celebrateBonus, 700);
    return res;
  },

  removeActivity(key, id) {
    app.commit((s) => removeEntry(s, key, id));
    toast('C’est retiré.');
  },

  startSeance(type, resumeMs = 0) {
    openPlayer(app, { type, level: levelInfo(app.state).level, resumeMs });
  },

  /** Appelé par le lecteur à la fin d'une séance (terminée, arrêtée ou malaise). */
  recordSeance({ type, ratio, minutes, reason }) {
    const full = Number(app.state.settings.bareme[type]) || 0;
    if (reason !== 'fini' && Math.round(full * ratio) <= 0) return null;
    let res = null;
    app.commit((s) => { res = addEntry(s, todayKey(), type, { ratio, minutes, source: 'seance' }); }, { silent: true, celebrate: false });
    if (res?.bonus === 'gagne') app.pendingBonus = true;
    return res;
  },

  afterSeance() {
    render();
    setTimeout(() => {
      if (app.pendingBonus) {
        app.pendingBonus = false;
        celebrateBonus();
      } else checkLevelUp();
    }, 400);
  },
};
window.__app = app; // pratique pour vérifier en développement

/* ---------- Célébrations ---------- */

function checkLevelUp() {
  if (document.querySelector('.sheet-wrap')) return;
  const lvl = pendingLevelUp(app.state);
  if (!lvl) return;
  const prev = app.state.celebrated || 1;
  const levels = app.state.settings.niveaux;
  app.state.celebrated = lvl;
  for (let l = prev + 1; l <= lvl; l++) if (!app.state.levelDates[l]) app.state.levelDates[l] = todayKey();
  save(app.state);
  const gained = levels.slice(prev, lvl);
  const cur = levels[lvl - 1];
  confetti({ duration: 3200, count: 180 });
  sheet({
    className: 'sheet-level',
    icon: `<div class="level-medal"><span>Niveau</span><b>${lvl}</b></div>`,
    title: `Bravo, tu passes au niveau « ${cur.nom} » !`,
    html: `
      ${gained.map((g) => g.recompense ? `<div class="reward"><span class="reward-ico">${ICONS.cadeau}</span><div><small>Ta récompense</small><b>${esc(g.recompense)}</b></div></div>` : '').join('')}
      <div class="unlock"><small>Ce qui se débloque</small><p>${esc(cur.debloque)}</p></div>
      <p class="muted center">Tout ça grâce à tes efforts, jour après jour. 💛</p>`,
    actions: [{ label: 'Merci ! 🎉', kind: 'primary' }],
  });
}

function celebrateBonus() {
  if (document.querySelector('.sheet-wrap')) {
    toast(`🎁 Missions réussies : +${fmt(app.state.settings.bareme.bonusMissions)} points bonus !`, { duration: 4000 });
    return;
  }
  confetti();
  sheet({
    icon: '🎁',
    title: 'Les 3 missions de la semaine sont réussies !',
    html: `<p class="center big-pts">+${fmt(app.state.settings.bareme.bonusMissions)} points bonus</p><p class="center muted">Quelle belle semaine. Sois fière de toi !</p>`,
    actions: [{ label: 'Génial !', kind: 'primary' }],
    onClose: () => setTimeout(checkLevelUp, 300),
  });
}

/* ---------- Rendu ---------- */

const root = document.getElementById('app');

function parseHash() {
  const h = decodeURIComponent(location.hash.replace(/^#/, '')) || 'accueil';
  const [route, param] = h.split('/');
  return { route: SCREENS[route] ? route : 'accueil', param: param || null };
}

function renderNav(active) {
  const nav = document.getElementById('nav');
  if (!app.state.onboarded) { nav.hidden = true; return; }
  nav.hidden = false;
  nav.innerHTML = NAV.map(([id, label]) => `
    <a href="#${id}" class="nav-item ${active === id ? 'is-active' : ''}" ${active === id ? 'aria-current="page"' : ''}>
      ${ICONS[id]}<span>${label}</span>
    </a>`).join('');
}

let lastRouteKey = '';
function render() {
  if (!app.state.onboarded) {
    const screen = installation.shouldShow(app) ? installation : onboarding;
    root.innerHTML = screen.render(app);
    renderNav(null);
    window.scrollTo(0, 0);
    lastRouteKey = '';
    document.title = screen.title;
    return;
  }
  const { route, param } = parseHash();
  app.route = route;
  app.param = param;
  const screen = SCREENS[route];
  const y = window.scrollY;
  root.innerHTML = screen.render(app, param);
  screen.mount?.(root, app, param);
  bindChartTips(root);
  renderNav(PARENT[route] || route);
  const key = `${route}/${param || ''}`;
  if (key !== lastRouteKey) window.scrollTo(0, 0);
  else window.scrollTo(0, y);
  lastRouteKey = key;
  document.title = `${screen.title || 'Pas à pas'}`;
}

function currentScreen() {
  if (!app.state.onboarded) return installation.shouldShow(app) ? installation : onboarding;
  return SCREENS[parseHash().route];
}

root.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const name = el.dataset.action;
  if (name === 'go') { app.go(el.dataset.to); return; }
  const fn = currentScreen().actions?.[name];
  if (fn) fn(el, app, ev);
});

root.addEventListener('change', (ev) => {
  const el = ev.target.closest('[data-change]');
  if (!el) return;
  currentScreen().changes?.[el.dataset.change]?.(el, app, ev);
});

window.addEventListener('hashchange', render);

/* ---------- Séance interrompue (appli fermée en cours de route) ---------- */

function offerResume() {
  const snap = loadSeance();
  if (!snap || !app.state.onboarded) return;
  const info = seanceInfo(snap.type);
  const ageH = (Date.now() - (snap.savedAt || 0)) / 3600000;
  const min = Math.floor((snap.elapsedMs || 0) / 60000);
  if (!info || ageH > 48 || min < 1) { clearSeance(); return; }
  const sameDay = snap.date === todayKey();
  sheet({
    icon: info.icon,
    title: `Ta séance ${info.nom.toLowerCase()} s’est interrompue`,
    html: `<p>Tu en étais à <b>${min} min</b>. Tu veux la reprendre, ou garder les minutes déjà faites ?</p>`,
    actions: [
      ...(sameDay ? [{ label: `${ICONS.play}<span>Reprendre la séance</span>`, kind: 'primary', onClick: () => { clearSeance(); app.startSeance(snap.type, snap.elapsedMs); } }] : []),
      { label: `Garder mes ${min} min`, kind: sameDay ? 'secondary' : 'primary', onClick: () => keepPartial(snap) },
      { label: 'Ne rien garder', kind: 'link', onClick: () => clearSeance() },
    ],
  });
}

function keepPartial(snap) {
  const plan = buildPlan(snap.type, snap.level || 1);
  const ratio = Math.min(1, snap.elapsedMs / 1000 / plan.total);
  clearSeance();
  const key = snap.date && daysBetween(snap.date, todayKey()) <= 6 ? snap.date : todayKey();
  app.addActivity(key, snap.type, { ratio, minutes: Math.round(snap.elapsedMs / 60000), source: 'seance' });
}

/* ---------- Mises à jour et changement de jour ---------- */

let lastToday = todayKey();
let updateReady = false;

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const t = todayKey();
  if (t !== lastToday) {
    if (app.ui.day === lastToday) app.ui.day = t;
    lastToday = t;
    if (!isPlayerOpen()) render();
  }
  app.swReg?.update().catch(() => {});
  if (updateReady && !isPlayerOpen() && !document.querySelector('.sheet-wrap')) location.reload();
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) updateReady = true; });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => { app.swReg = reg; }).catch(() => {});
  });
}

/* ---------- Démarrage ---------- */

render();
if (app.state.onboarded) {
  requestPersistence();
  setTimeout(offerResume, 400);
  setTimeout(checkLevelUp, 600);
}
