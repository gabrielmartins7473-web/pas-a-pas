// Écran Séances : choix Step / Maison / Assise (+ étirements), puis préparation avant de lancer.

import { levelInfo, seanceParams, entriesOf, dayStats } from '../rules.js';
import { SEANCES, ETIREMENTS, SEANCE_TYPES, circuitFor, buildPlan } from '../seances.js';
import { todayKey } from '../dates.js';
import { esc, fmt, ICONS } from '../ui.js';

export const title = 'Séances – Pas à pas';

const TONES = { step: 'coral', maison: 'sun', assise: 'calm', etirements: 'sage' };

export function render(app, param) {
  if (param && (SEANCES[param] || param === 'etirements')) return detail(app, param);
  const s = app.state;
  const lv = levelInfo(s).level;
  const p = seanceParams(lv);
  const today = todayKey();
  const card = (type) => {
    const info = type === 'etirements' ? ETIREMENTS : SEANCES[type];
    const done = entriesOf(s, today, type).length > 0;
    const duree = type === 'etirements' ? 10 : p.duree;
    return `
      <button type="button" class="seance-card tone-${TONES[type]}" data-action="go" data-to="seance/${type}">
        <span class="seance-emoji" aria-hidden="true">${info.icon}</span>
        <span class="seance-body">
          <b>${type === 'etirements' ? 'Étirements guidés' : `Séance ${esc(info.nom.toLowerCase())}`}</b>
          ${info.sousTitre ? `<span class="seance-tag">${esc(info.sousTitre)}</span>` : ''}
          <small>${esc(info.resume)}</small>
          <span class="chips">
            <span class="chip">${duree} min</span>
            <span class="chip chip-pts">+${fmt(s.settings.bareme[type])} pts</span>
            ${done ? '<span class="chip chip-done">✓ Faite aujourd’hui</span>' : ''}
          </span>
        </span>
        <span class="chev" aria-hidden="true">${ICONS.droite}</span>
      </button>`;
  };

  return `
  <header class="screen-head">
    <h1>Séances</h1>
    <p>Niveau ${lv} · ${p.duree} min · ${p.effort} s d’effort, ${p.repos} s de repos · sans aucun saut</p>
  </header>
  <div class="seance-list">
    ${SEANCE_TYPES.map(card).join('')}
  </div>
  <h2 class="group-title">En douceur</h2>
  <div class="seance-list">${card('etirements')}</div>

  <section class="card soft-card">
    <h2 class="card-title">Comment se passe une séance</h2>
    <ol class="steps-mini">
      <li><b>3 min</b> d’échauffement</li>
      <li><b>Le circuit</b>, répété : ${p.effort} s d’effort, ${p.repos} s de repos</li>
      <li><b>3 min</b> de retour au calme</li>
    </ol>
    <p class="muted">Le coach te parle à chaque changement d’exercice. Tu peux faire une pause ou arrêter quand tu veux : tes points sont gardés au prorata du temps fait.</p>
  </section>`;
}

function detail(app, type) {
  const s = app.state;
  const lv = levelInfo(s).level;
  const p = seanceParams(lv);
  const st = dayStats(s, todayKey());
  const isEt = type === 'etirements';
  const info = isEt ? ETIREMENTS : SEANCES[type];
  const plan = buildPlan(type, lv);
  const pts = s.settings.bareme[type];

  let deroule = '';
  if (isEt) {
    deroule = `
      <ol class="ex-list">${ETIREMENTS.exercices.map((e) => `<li><b>${esc(e.nom)}</b><span>${esc(e.explication)}</span></li>`).join('')}</ol>`;
  } else {
    const circuit = circuitFor(type, lv);
    const nbNew = SEANCES[type].nouveaux.map((n) => n.nom);
    const tours = Math.max(...plan.steps.map((x) => x.tour || 0));
    deroule = `
      <ol class="deroule">
        <li><span class="deroule-time">3 min</span><span><b>Échauffement</b><small>${SEANCES[type].echauffement.map((e) => esc(e.nom)).join(' · ')}</small></span></li>
        <li><span class="deroule-time">${p.duree - 6} min</span><span><b>Le circuit, ${tours} tours</b><small>${p.effort} s d’effort, ${p.repos} s de repos, une pause eau entre deux tours</small></span></li>
        <li><span class="deroule-time">3 min</span><span><b>Retour au calme</b><small>${SEANCES[type].retour.map((e) => esc(e.nom)).join(' · ')}</small></span></li>
      </ol>
      <h3 class="sub-title">Les exercices du circuit</h3>
      <ol class="ex-list">${circuit.map((e) => `<li><b>${esc(e.nom)}${nbNew.includes(e.nom) ? ' <span class="chip chip-new">Nouveau</span>' : ''}</b><span>${esc(e.explication)}</span></li>`).join('')}</ol>`;
  }

  return `
  <button type="button" class="back" data-action="go" data-to="seances">${ICONS.retour}<span>Séances</span></button>
  <section class="detail-hero tone-${TONES[type]}">
    <span class="big-emoji" aria-hidden="true">${info.icon}</span>
    <h1>${isEt ? 'Étirements guidés' : `Séance ${esc(info.nom.toLowerCase())}`}</h1>
    ${info.sousTitre ? `<p class="detail-tag">${esc(info.sousTitre)}</p>` : ''}
    <p>${plan.duree} min${isEt ? '' : ` · ${p.effort} s / ${p.repos} s`} · +${fmt(pts)} points</p>
  </section>

  <section class="card rappel-card">
    <h2 class="card-title">Avant de commencer</h2>
    <p class="rappel">« Tu dois pouvoir parler pendant l’effort. Si une douleur est vive, arrête-toi. »</p>
    <ul class="check-list">${info.conseils.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
    ${type === 'step' ? `<p class="muted small">${p.soutenu ? 'Niveau 5 : rythme un peu plus soutenu, mais garde un step bas sauf avis de ton kiné. ' : ''}Les montées de step chargent les genoux : demande à ton médecin ou à ton kiné si elles te conviennent.</p>` : ''}
    ${type === 'step' ? '<p class="muted small">Si descendre au sol pour le pont fessier est difficile, fais-le debout : serre les fesses 3 secondes en te tenant à la chaise.</p>' : ''}
  </section>

  ${st.reached ? `
  <section class="card note-card note-calm">
    <div class="note-ico">🌿</div>
    <div><b>Ton objectif sport du jour est déjà atteint.</b><p>Tu peux faire la séance, mais elle ne rapportera pas de points. Et si tu te reposais aujourd’hui ?</p></div>
  </section>` : ''}

  <section class="card">
    <h2 class="card-title">Le déroulé</h2>
    ${deroule}
  </section>

  <div class="start-bar">
    <button type="button" class="btn btn-big btn-primary" data-action="start" data-type="${type}">${ICONS.play}<span>Je suis prête !</span></button>
    <button type="button" class="voice-toggle" data-action="voix" aria-pressed="${s.settings.voix !== false}">
      ${s.settings.voix !== false ? ICONS.son : ICONS.muet}<span>Voix du coach ${s.settings.voix !== false ? 'activée' : 'coupée'}</span>
    </button>
  </div>`;
}

export const actions = {
  start(el, app) {
    app.startSeance(el.dataset.type);
  },
  voix(el, app) {
    app.commit((s) => { s.settings.voix = s.settings.voix === false; });
  },
};
