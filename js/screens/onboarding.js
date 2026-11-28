// Premier lancement : prénom, objectif personnel, et comment marche l'appli.

import { esc, toast } from '../ui.js';
import { todayKey, mondayOf } from '../dates.js';
import { requestPersistence } from '../store.js';

export const title = 'Bienvenue – Pas à pas';

const EXEMPLES = [
  'Monter les escaliers sans être essoufflée',
  'Me sentir plus légère et pleine d’énergie',
  'Marcher une heure sans avoir mal aux jambes',
  'Atteindre le poids fixé avec mon médecin',
];

export function render(app) {
  const step = app.ui.onb || 0;
  const draft = app.ui.onbDraft || (app.ui.onbDraft = { prenom: '', objectif: '' });
  const dots = `<div class="onb-dots" aria-hidden="true">${[0, 1, 2].map((i) => `<span class="${i === step ? 'on' : ''}"></span>`).join('')}</div>`;

  if (step === 0) {
    return `
    <div class="onb">
      ${dots}
      <div class="onb-art" aria-hidden="true"><img src="icons/icon.svg" alt="" width="112" height="112"></div>
      <h1>Bienvenue dans <span class="brand">Pas à pas</span></h1>
      <p class="onb-lead">Ton appli pour bouger un peu chaque jour, à ton rythme. Chaque action te rapporte des points, et les points te font monter de niveau… avec de vraies récompenses à la clé.</p>
      <label class="field"><span>Comment tu t’appelles ?</span>
        <input type="text" id="onb-prenom" maxlength="30" autocomplete="given-name" value="${esc(draft.prenom)}" placeholder="Ton prénom">
      </label>
      <button type="button" class="btn btn-big btn-primary" data-action="next">Continuer</button>
    </div>`;
  }

  if (step === 1) {
    return `
    <div class="onb">
      ${dots}
      <div class="onb-art onb-emoji" aria-hidden="true">🎯</div>
      <h1>Quel est ton objectif ?</h1>
      <p class="onb-lead">Il s’affichera en haut de l’accueil pour te rappeler pourquoi tu le fais.</p>
      <label class="field"><span>Mon objectif</span>
        <textarea id="onb-objectif" rows="3" maxlength="160" placeholder="Écris-le avec tes mots">${esc(draft.objectif)}</textarea>
      </label>
      <p class="muted small">Ou choisis une idée :</p>
      <div class="chips-wrap">${EXEMPLES.map((e, i) => `<button type="button" class="chip-btn" data-action="exemple" data-i="${i}">${esc(e)}</button>`).join('')}</div>
      <button type="button" class="btn btn-big btn-primary" data-action="next">Continuer</button>
      <button type="button" class="btn btn-link" data-action="prev">Retour</button>
    </div>`;
  }

  return `
  <div class="onb">
    ${dots}
    <div class="onb-art onb-emoji" aria-hidden="true">💛</div>
    <h1>Comment ça marche</h1>
    <ul class="onb-list">
      <li><span>✅</span><p><b>Chaque action rapporte des points</b> : une séance, une marche, un repas équilibré, un verre d’eau…</p></li>
      <li><span>⚖️</span><p><b>On récompense tes actions, jamais la balance.</b> Avec les hormones, le poids peut stagner : ce n’est pas grave.</p></li>
      <li><span>🌿</span><p><b>Un jour raté ne fait perdre aucun point.</b> Jamais. On reprend simplement le lendemain.</p></li>
      <li><span>🦵</span><p><b>Tes jambes te font mal ?</b> Un bouton te propose une séance assise, avec les mêmes points.</p></li>
      <li><span>❤️</span><p><b>Pendant l’effort, tu dois pouvoir parler.</b> Si une douleur est vive, arrête-toi : tes points sont gardés.</p></li>
    </ul>
    <button type="button" class="btn btn-big btn-primary" data-action="finish">C’est parti !</button>
    <button type="button" class="btn btn-link" data-action="prev">Retour</button>
  </div>`;
}

function keepDraft(app) {
  const d = app.ui.onbDraft;
  const p = document.getElementById('onb-prenom');
  const o = document.getElementById('onb-objectif');
  if (p) d.prenom = p.value.trim();
  if (o) d.objectif = o.value.trim();
}

export const actions = {
  next(el, app) {
    keepDraft(app);
    if ((app.ui.onb || 0) === 1 && !app.ui.onbDraft.objectif) {
      toast('Écris ton objectif, ou choisis une idée 😊', { tone: 'warn' });
      return;
    }
    app.ui.onb = (app.ui.onb || 0) + 1;
    app.rerender();
  },
  prev(el, app) {
    keepDraft(app);
    app.ui.onb = Math.max(0, (app.ui.onb || 0) - 1);
    app.rerender();
  },
  exemple(el, app) {
    const t = EXEMPLES[Number(el.dataset.i)];
    const o = document.getElementById('onb-objectif');
    if (o) o.value = t;
    app.ui.onbDraft.objectif = t;
  },
  finish(el, app) {
    const d = app.ui.onbDraft;
    app.commit((s) => {
      s.profil.prenom = d.prenom;
      s.profil.objectif = d.objectif;
      s.startDate = todayKey();
      s.startMonday = mondayOf(s.startDate);
      s.onboarded = true;
    }, { silent: true });
    requestPersistence();
    location.hash = '#accueil';
    app.rerender();
  },
};
