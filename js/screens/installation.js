// Écran « Installe-moi » : quand le lien est ouvert sur iPhone dans un navigateur
// (et pas depuis l'icône), on montre d'abord comment ajouter l'appli à l'écran d'accueil.
// Sur iPhone, l'appli installée garde ses données à part du navigateur : il vaut mieux
// installer avant de remplir le prénom et l'objectif.

import { ICONS, isIOS, isStandalone, toast, esc } from '../ui.js';

export const title = 'Installer – Pas à pas';

const SKIP_KEY = 'pasapas.installation-ignoree';
const params = new URLSearchParams(location.search);

const appUrl = () => `${location.origin}${location.pathname}`;
const shortUrl = () => appUrl().replace(/^https?:\/\//, '').replace(/\/$/, '');

/** Quel navigateur ? 'safari', 'chrome', 'firefox', 'edge', ou 'appli' (WhatsApp, Facebook…). */
function navigateur() {
  const force = params.get('installation');
  if (['safari', 'chrome', 'firefox', 'edge', 'appli'].includes(force)) return force;
  if (force === 'autre') return 'firefox';
  const ua = navigator.userAgent;
  if (/CriOS/i.test(ua)) return 'chrome';
  if (/FxiOS/i.test(ua)) return 'firefox';
  if (/EdgiOS/i.test(ua)) return 'edge';
  if (/OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\/|Snapchat|WhatsApp/i.test(ua)) return 'appli';
  return 'safari';
}

export function shouldShow(app) {
  if (app.ui.skipInstall || app.state.onboarded) return false;
  if (params.get('installation')) return true; // aperçu pour tester
  if (isStandalone() || !isIOS()) return false;
  try { if (localStorage.getItem(SKIP_KEY)) return false; } catch { /* rien */ }
  return true;
}

const head = '<img class="install-icon" src="icons/icon.svg" alt="" width="96" height="96">';
const partager = `<span class="ios-btn">${ICONS.partager}</span>`;
const ajouter = `<span class="ios-btn">${ICONS.ajouter}</span>`;

function etapesSafari() {
  return `
    <ol class="install-steps">
      <li><span class="install-num">1</span><div>
        <b>Touche le bouton Partager ${partager}</b>
        <small>Il est en bas de l’écran. Tu ne le vois pas ? Touche d’abord <span class="ios-btn ios-dots">•••</span></small></div></li>
      <li><span class="install-num">2</span><div>
        <b>Choisis « Sur l’écran d’accueil » ${ajouter}</b>
        <small>Fais glisser la liste vers le haut si tu ne le vois pas tout de suite.</small></div></li>
      <li><span class="install-num">3</span><div>
        <b>Touche « Ajouter »</b>
        <small>Puis ouvre l’appli depuis sa nouvelle icône sur ton écran d’accueil.</small></div></li>
    </ol>`;
}

function etapesAutre(nav) {
  const ouPartager = {
    chrome: `Touche le bouton Partager ${partager} en haut à droite, dans la barre d’adresse (ou dans le menu <span class="ios-btn ios-dots">•••</span>).`,
    firefox: 'Touche le menu <span class="ios-btn">☰</span> (en bas ou en haut à droite), puis « Partager ».',
    edge: 'Touche le menu <span class="ios-btn ios-dots">•••</span> en bas, puis « Partager ».',
  }[nav];
  return `
    <ol class="install-steps">
      <li><span class="install-num">1</span><div><b>Ouvre le partage</b><small>${ouPartager}</small></div></li>
      <li><span class="install-num">2</span><div><b>Choisis « Sur l’écran d’accueil » ${ajouter}</b>
        <small>Fais glisser la liste vers le haut si tu ne le vois pas tout de suite.</small></div></li>
      <li><span class="install-num">3</span><div><b>Touche « Ajouter »</b>
        <small>Puis ouvre l’appli depuis sa nouvelle icône sur ton écran d’accueil.</small></div></li>
    </ol>`;
}

function blocSafari() {
  return `
    <section class="install-alt">
      <h2>Ou avec Safari</h2>
      <a class="btn btn-secondary" href="x-safari-${esc(appUrl())}">🧭 <span>Ouvrir dans Safari</span></a>
      <button type="button" class="btn btn-secondary" data-action="copier">Copier le lien</button>
      <p class="install-addr">Ou tape cette adresse dans Safari :<br><b>${esc(shortUrl())}</b></p>
    </section>`;
}

export function render() {
  const nav = navigateur();

  if (nav === 'safari') {
    return `
    <div class="install">
      ${head}
      <h1>Installe d’abord l’appli</h1>
      <p class="install-lead">3 petits gestes, et <b>Pas à pas</b> sera sur ton écran d’accueil, comme une vraie appli.</p>
      ${etapesSafari()}
      <button type="button" class="btn btn-link" data-action="ignorer">Continuer sans installer</button>
      <div class="install-arrow" aria-hidden="true">${ICONS.flecheBas}</div>
    </div>`;
  }

  if (nav === 'appli') {
    return `
    <div class="install">
      ${head}
      <h1>Ouvre d’abord le lien dans ton navigateur</h1>
      <p class="install-lead">Ce lien s’est ouvert à l’intérieur d’une autre appli (WhatsApp, Facebook…). Pour installer Pas à pas, il faut l’ouvrir dans Safari.</p>
      <ol class="install-steps">
        <li><span class="install-num">1</span><div><b>Cherche le bouton <span class="ios-btn ios-dots">•••</span> ou la boussole 🧭</b>
          <small>En haut ou en bas de l’écran.</small></div></li>
        <li><span class="install-num">2</span><div><b>Touche « Ouvrir dans Safari »</b>
          <small>ou « Ouvrir dans le navigateur ». Les étapes d’installation s’afficheront.</small></div></li>
      </ol>
      ${blocSafari()}
      <button type="button" class="btn btn-link" data-action="ignorer">Continuer sans installer</button>
    </div>`;
  }

  const nom = { chrome: 'Chrome', firefox: 'Firefox', edge: 'Edge' }[nav];
  return `
  <div class="install">
    ${head}
    <h1>Installe d’abord l’appli</h1>
    <p class="install-lead">Tu peux l’installer directement depuis <b>${nom}</b>, en 3 petits gestes.</p>
    ${etapesAutre(nav)}
    <p class="muted small center">Tu ne trouves pas « Sur l’écran d’accueil » ? Passe par Safari, juste en dessous.</p>
    ${blocSafari()}
    <button type="button" class="btn btn-link" data-action="ignorer">Continuer sans installer</button>
  </div>`;
}

/** Copie compatible iPhone, même quand le presse-papiers « moderne » est refusé. */
function copierTexte(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px;';
  document.body.appendChild(ta);
  ta.contentEditable = 'true';
  ta.readOnly = false;
  const range = document.createRange();
  range.selectNodeContents(ta);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  sel.removeAllRanges();
  ta.remove();
  return ok;
}

export const actions = {
  copier() {
    const url = appUrl();
    // D'abord la méthode qui marche partout sur iPhone, pendant l'appui.
    if (copierTexte(url)) {
      toast('Lien copié ✓ Ouvre Safari, touche la barre d’adresse, puis « Coller et aller ».', { duration: 5000 });
      return;
    }
    navigator.clipboard?.writeText(url)
      .then(() => toast('Lien copié ✓ Ouvre Safari, touche la barre d’adresse, puis « Coller et aller ».', { duration: 5000 }))
      .catch(() => toast('La copie n’a pas marché : tape l’adresse affichée juste au-dessus.', { tone: 'warn', duration: 5000 }));
  },
  ignorer(el, app) {
    try { localStorage.setItem(SKIP_KEY, '1'); } catch { /* rien */ }
    app.ui.skipInstall = true;
    app.rerender();
  },
};
