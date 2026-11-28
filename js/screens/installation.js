// Écran « Installe-moi » : quand le lien est ouvert sur iPhone dans un navigateur
// (et pas depuis l'icône), on montre d'abord comment ajouter l'appli à l'écran d'accueil.
// Sur iPhone, l'appli installée garde ses données à part de Safari : il vaut mieux
// installer avant de remplir le prénom et l'objectif.

import { ICONS, isIOS, isStandalone, toast, esc } from '../ui.js';

export const title = 'Installer – Pas à pas';

const SKIP_KEY = 'pasapas.installation-ignoree';
const params = new URLSearchParams(location.search);

const appUrl = () => `${location.origin}${location.pathname}`;

/** Safari, ou un autre navigateur / une appli (Chrome, WhatsApp, Facebook…) ? */
function navigateur() {
  const force = params.get('installation');
  if (force === 'autre' || force === 'safari') return force;
  const ua = navigator.userAgent;
  return /CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\/|Snapchat|WhatsApp/i.test(ua) ? 'autre' : 'safari';
}

export function shouldShow(app) {
  if (app.ui.skipInstall || app.state.onboarded) return false;
  if (params.get('installation')) return true; // aperçu pour tester
  if (isStandalone() || !isIOS()) return false;
  try { if (localStorage.getItem(SKIP_KEY)) return false; } catch { /* rien */ }
  return true;
}

export function render() {
  const head = `
    <img class="install-icon" src="icons/icon.svg" alt="" width="96" height="96">`;

  if (navigateur() === 'autre') {
    return `
    <div class="install">
      ${head}
      <h1>Ouvre ce lien dans Safari</h1>
      <p class="install-lead">Pour installer l’appli sur ton iPhone, il faut passer par <b>Safari</b>, la boussole bleue 🧭</p>
      <ol class="install-steps">
        <li><span class="install-num">1</span><div><b>Copie le lien</b>
          <button type="button" class="btn btn-primary install-copy" data-action="copier">Copier le lien</button>
          <input class="install-url" type="text" readonly value="${esc(appUrl())}" aria-label="Adresse de l’appli"></div></li>
        <li><span class="install-num">2</span><div><b>Ouvre Safari</b><small>Touche la barre d’adresse, colle le lien, puis touche « Aller ».</small></div></li>
        <li><span class="install-num">3</span><div><b>Suis les étapes qui s’affichent</b><small>Il n’y en a que trois, promis 💛</small></div></li>
      </ol>
      <p class="muted center">Tu peux aussi chercher un bouton « Ouvrir dans Safari » en haut ou en bas de l’écran.</p>
      <button type="button" class="btn btn-link" data-action="ignorer">Continuer sans installer</button>
    </div>`;
  }

  return `
  <div class="install">
    ${head}
    <h1>Installe d’abord l’appli</h1>
    <p class="install-lead">3 petits gestes, et <b>Pas à pas</b> sera sur ton écran d’accueil, comme une vraie appli.</p>
    <ol class="install-steps">
      <li><span class="install-num">1</span><div>
        <b>Touche le bouton Partager <span class="ios-btn">${ICONS.partager}</span></b>
        <small>Il est en bas de l’écran. Tu ne le vois pas ? Touche d’abord <span class="ios-btn ios-dots">•••</span></small></div></li>
      <li><span class="install-num">2</span><div>
        <b>Choisis « Sur l’écran d’accueil » <span class="ios-btn">${ICONS.ajouter}</span></b>
        <small>Fais glisser la liste vers le haut si tu ne le vois pas tout de suite.</small></div></li>
      <li><span class="install-num">3</span><div>
        <b>Touche « Ajouter »</b>
        <small>Puis ouvre l’appli depuis sa nouvelle icône sur ton écran d’accueil.</small></div></li>
    </ol>
    <button type="button" class="btn btn-link" data-action="ignorer">Continuer sans installer</button>
    <div class="install-arrow" aria-hidden="true">${ICONS.flecheBas}</div>
  </div>`;
}

export const actions = {
  async copier(el) {
    const url = appUrl();
    try {
      await navigator.clipboard.writeText(url);
      toast('Lien copié ! Colle-le dans Safari.');
    } catch {
      const input = document.querySelector('.install-url');
      input?.select();
      toast('Appuie longuement sur le lien pour le copier.', { tone: 'warn' });
    }
  },
  ignorer(el, app) {
    try { localStorage.setItem(SKIP_KEY, '1'); } catch { /* rien */ }
    app.ui.skipInstall = true;
    app.rerender();
  },
};
