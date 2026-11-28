// Lecteur de séance guidée : minuteur géant, voix, bips, pause, « J'arrête », « Je me sens mal ».
// Le temps est calculé à partir de l'horloge (pas en comptant les secondes) pour rester juste.

import { buildPlan, stepAt, nextExercise, seanceInfo } from './seances.js';
import { esc, ICONS, confetti, fmt, sheet, ptsTxt } from './ui.js';
import { saveSeance, clearSeance } from './store.js';
import { todayKey } from './dates.js';

const PHASES = {
  echauffement: { label: 'Échauffement', tone: 'warm' },
  effort: { label: 'Exercice', tone: 'effort' },
  repos: { label: 'Repos', tone: 'rest' },
  eau: { label: 'Pause eau', tone: 'rest' },
  retour: { label: 'Retour au calme', tone: 'calm' },
  etirement: { label: 'Étirement', tone: 'calm' },
};

const RAPPEL = 'Tu dois pouvoir parler pendant l’effort. Si une douleur est vive, arrête-toi.';

const mmss = (s) => {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

/* ---------- Son et voix ---------- */

let audioCtx = null;
function unlockAudio() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const b = audioCtx.createBuffer(1, 1, 22050);
    const src = audioCtx.createBufferSource();
    src.buffer = b;
    src.connect(audioCtx.destination);
    src.start(0);
  } catch { /* pas de son, tant pis */ }
}

function beep(freq = 880, dur = 0.16, vol = 0.22, delay = 0) {
  if (!audioCtx) return;
  try {
    const t = audioCtx.currentTime + delay;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  } catch { /* rien */ }
}

function pickVoice() {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  return voices.find((v) => v.lang === 'fr-FR' && /amélie|audrey|marie|thomas/i.test(v.name))
    || voices.find((v) => v.lang === 'fr-FR')
    || voices.find((v) => v.lang?.toLowerCase().startsWith('fr'));
}

function say(text) {
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = 0.95;
    speechSynthesis.speak(u);
  } catch { /* rien */ }
}

/* ---------- Maintien de l'écran allumé ---------- */

let wakeLock = null;
async function keepAwake() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener?.('release', () => { wakeLock = null; });
    }
  } catch { wakeLock = null; }
}
function releaseAwake() {
  try { wakeLock?.release(); } catch { /* rien */ }
  wakeLock = null;
}

/* ---------- Lecteur ---------- */

let active = null;
export const isPlayerOpen = () => !!active;

/**
 * app : { state, commit, recordSeance, go, testSpeed }
 * Doit être appelé directement depuis un appui (pour autoriser le son sur iPhone).
 */
export function openPlayer(app, { type, level, resumeMs = 0 }) {
  if (active) return;
  const plan = buildPlan(type, level);
  const info = seanceInfo(type);
  const speed = app.testSpeed || 1;
  const sons = () => app.state.settings.sons !== false;
  const voix = () => app.state.settings.voix !== false;

  unlockAudio();
  if (voix()) say(resumeMs ? 'On reprend la séance.' : `C’est parti. ${RAPPEL}`);

  let acc = resumeMs; // ms de séance déjà faites (hors pauses)
  let resumedAt = 0;
  let running = false;
  let ended = false;
  let lastIdx = -1;
  let lastBeep = null;
  let halfDone = -1;
  let lastSave = 0;
  let timer = null;

  const el = document.createElement('div');
  el.className = 'player tone-warm';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', `Séance ${info.nom}`);
  const tours = Math.max(1, ...plan.steps.map((s) => s.tour || 0));
  el.innerHTML = `
    <header class="pl-top">
      <div class="pl-title"><span aria-hidden="true">${info.icon}</span> ${esc(info.nom)} · ${plan.duree} min</div>
      <button type="button" class="pl-mal" data-pl="mal">${ICONS.coeur}<span>Je me sens mal</span></button>
    </header>
    <div class="pl-main">
      <div class="pl-phase"><span class="pl-chip"></span><span class="pl-count"></span></div>
      <h1 class="pl-name"></h1>
      <p class="pl-expl"></p>
      <div class="pl-ring" aria-hidden="true">
        <svg viewBox="0 0 200 200"><circle class="ring-bg" cx="100" cy="100" r="88"/><circle class="ring-fg" cx="100" cy="100" r="88" pathLength="100"/></svg>
        <div class="pl-time"><span class="pl-sec">30</span><small>secondes</small></div>
      </div>
      <div class="pl-paused" hidden>En pause</div>
      <p class="pl-rappel">${esc(RAPPEL)}</p>
      <div class="pl-next"></div>
    </div>
    <footer class="pl-bottom">
      <div class="pl-progress">
        <div class="pl-bar"><span></span></div>
        <div class="pl-elapsed"></div>
      </div>
      <div class="pl-buttons">
        <button type="button" class="btn btn-big btn-white" data-pl="pause"></button>
        <button type="button" class="btn btn-big btn-ghost" data-pl="stop">J’arrête</button>
      </div>
      <button type="button" class="pl-voice" data-pl="voix"></button>
    </footer>`;
  document.body.appendChild(el);
  document.body.classList.add('no-scroll');
  const $ = (sel) => el.querySelector(sel);

  const elapsedMs = () => acc + (running ? (Date.now() - resumedAt) * speed : 0);

  function renderVoice() {
    $('[data-pl="voix"]').innerHTML = voix()
      ? `${ICONS.son}<span>Voix du coach activée</span>`
      : `${ICONS.muet}<span>Voix du coach coupée</span>`;
  }

  function renderPause() {
    $('[data-pl="pause"]').innerHTML = running ? `${ICONS.pause}<span>Pause</span>` : `${ICONS.play}<span>Reprendre</span>`;
    $('[data-pl="pause"]').classList.toggle('btn-white-strong', !running);
    $('.pl-paused').hidden = running;
    el.classList.toggle('is-paused', !running);
  }

  function announce(i) {
    const st = plan.steps[i];
    const next = nextExercise(plan, i);
    if (sons()) {
      if (st.phase === 'effort') { beep(880); beep(1175, 0.18, 0.22, 0.18); }
      else if (st.phase === 'repos' || st.phase === 'eau') beep(523, 0.25);
      else beep(740, 0.18);
    }
    if (!voix() || i === 0) return; // l'intro a déjà été dite au départ
    if (st.phase === 'repos') say(`Repos. Ensuite : ${next ? next.nom : 'retour au calme'}.`);
    else if (st.phase === 'eau') say('Pause eau. Bois quelques gorgées.');
    else if (st.phase === 'retour' && st.numero === 1) say(`Retour au calme. ${st.nom}. ${st.explication}`);
    else say(`${st.nom}. ${st.explication}`);
  }

  function render() {
    const sec = elapsedMs() / 1000;
    if (sec >= plan.total) return end('fini');
    const i = stepAt(plan, sec);
    const st = plan.steps[i];
    const ph = PHASES[st.phase];
    const remaining = st.start + st.duree - sec;

    if (i !== lastIdx) {
      el.className = `player tone-${ph.tone}${running ? '' : ' is-paused'}`;
      $('.pl-chip').textContent = ph.label;
      let count = '';
      if (st.phase === 'effort') count = `Tour ${st.tour} sur ${tours} · ${st.numero}/${st.sur}`;
      else if (st.numero) count = `${st.numero} / ${st.sur}`;
      $('.pl-count').textContent = count;
      $('.pl-name').textContent = st.nom;
      $('.pl-expl').textContent = st.explication;
      const next = nextExercise(plan, i);
      $('.pl-next').innerHTML = next ? `Ensuite : <b>${esc(next.nom)}</b>` : 'Ensuite : <b>c’est fini, bravo !</b>';
      $('.pl-rappel').hidden = st.phase !== 'echauffement';
      if (lastIdx !== -1 || resumeMs === 0) announce(i);
      lastIdx = i;
      halfDone = -1;
    }

    const shown = Math.ceil(remaining - 0.05);
    $('.pl-sec').textContent = String(Math.max(0, shown));
    $('.ring-fg').style.strokeDashoffset = String(100 - (remaining / st.duree) * 100);
    $('.pl-bar span').style.width = `${(sec / plan.total) * 100}%`;
    $('.pl-elapsed').textContent = `${mmss(sec)} / ${mmss(plan.total)}`;

    if (running) {
      // Bips 3, 2, 1 à la fin d'un exercice.
      if (st.phase === 'effort' && shown <= 3 && shown >= 1 && lastBeep !== `${i}-${shown}`) {
        lastBeep = `${i}-${shown}`;
        if (sons()) beep(660, 0.09, 0.18);
      }
      // « On change de côté » à mi-temps quand l'exercice le demande.
      if (/mi-temps/.test(st.explication) && halfDone !== i && remaining <= st.duree / 2) {
        halfDone = i;
        if (sons()) beep(740, 0.14);
        if (voix()) say('On change de côté.');
      }
      if (Date.now() - lastSave > 2000) {
        lastSave = Date.now();
        saveSeance({ type, level, elapsedMs: elapsedMs(), savedAt: Date.now(), date: todayKey() });
      }
    }
  }

  function start() {
    if (running || ended) return;
    running = true;
    resumedAt = Date.now();
    keepAwake();
    renderPause();
    clearInterval(timer);
    timer = setInterval(render, 200);
    render();
  }

  function pause() {
    if (!running) return;
    acc = elapsedMs();
    running = false;
    clearInterval(timer);
    releaseAwake();
    saveSeance({ type, level, elapsedMs: acc, savedAt: Date.now(), date: todayKey() });
    renderPause();
    render();
  }

  function onVisibility() {
    if (document.hidden && running) pause();
  }
  document.addEventListener('visibilitychange', onVisibility);

  function cleanup() {
    clearInterval(timer);
    releaseAwake();
    document.removeEventListener('visibilitychange', onVisibility);
    try { speechSynthesis.cancel(); } catch { /* rien */ }
    clearSeance();
  }

  function close() {
    el.classList.add('closing');
    setTimeout(() => el.remove(), 250);
    document.body.classList.remove('no-scroll');
    active = null;
    app.afterSeance?.();
  }

  function end(reason) {
    if (ended) return;
    if (running) { acc = elapsedMs(); running = false; }
    ended = true;
    const doneSec = Math.min(plan.total, acc / 1000);
    const ratio = reason === 'fini' ? 1 : doneSec / plan.total;
    const minutes = Math.round(doneSec / 60);
    cleanup();
    const result = app.recordSeance({ type, ratio, minutes, reason });
    showResult(reason, result, minutes);
  }

  function showResult(reason, result, minutes) {
    const pts = result?.entry?.points || 0;
    const capped = result?.capped;
    let html = '';
    if (reason === 'fini') {
      if (sons()) { beep(784); beep(988, 0.2, 0.22, 0.15); beep(1175, 0.3, 0.22, 0.3); }
      if (voix()) say('Bravo ! Séance terminée. Tu peux être fière de toi.');
      confetti();
      html = `
        <div class="pl-result-emoji">🎉</div>
        <h1>Bravo !</h1>
        <p class="pl-result-sub">Séance ${esc(info.nom.toLowerCase())} terminée. Tu peux être fière de toi.</p>
        ${pointsLine(pts, capped)}`;
    } else if (reason === 'malaise') {
      html = `
        <div class="pl-result-emoji">💛</div>
        <h1>Prends soin de toi</h1>
        <p class="pl-result-sub">Reste assise et repose-toi. Si ça ne passe pas, appelle le 15 ou ton médecin.</p>
        ${pts > 0 ? `<p class="pl-result-note">${pts > 1 ? `Tes ${fmt(pts)} points sont gardés.` : 'Ton point est gardé.'}</p>` : ''}
        <a class="btn btn-big btn-danger" href="tel:15">${ICONS.phone}<span>Appeler le 15</span></a>`;
    } else {
      html = `
        <div class="pl-result-emoji">💛</div>
        <h1>Tu as bien fait d’écouter ton corps</h1>
        <p class="pl-result-sub">${minutes > 0 ? `${minutes} minute${minutes > 1 ? 's' : ''} de faite${minutes > 1 ? 's' : ''}, c’est autant de gagné.` : 'Ce n’est que partie remise.'}</p>
        ${result ? pointsLine(pts, capped) : ''}`;
    }
    el.className = `player tone-${reason === 'fini' ? 'done' : 'calm'} is-result`;
    el.innerHTML = `
      <div class="pl-result">
        ${html}
        <button type="button" class="btn btn-big btn-white" data-pl="fermer">Retour à l’accueil</button>
        ${reason === 'malaise' ? '<button type="button" class="btn btn-link-light" data-pl="sante">Voir mes numéros utiles</button>' : ''}
      </div>`;
  }

  function pointsLine(pts, capped) {
    if (capped && pts === 0) return '<p class="pl-result-pts small">Objectif du jour atteint, repose-toi !<br><span>La séance est bien notée ✓</span></p>';
    if (capped) return `<p class="pl-result-pts">+${ptsTxt(pts)}</p><p class="pl-result-note">Objectif du jour atteint, repose-toi !</p>`;
    return `<p class="pl-result-pts">+${ptsTxt(pts)}</p>`;
  }

  function askStop() {
    const wasRunning = running;
    pause();
    const doneMin = Math.round(acc / 60000);
    sheet({
      title: 'Arrêter la séance ?',
      icon: '🌿',
      html: `<p>Tu as fait ${doneMin} min sur ${plan.duree}. Tes points sont gardés au prorata du temps fait.</p>`,
      actions: [
        { label: 'Oui, j’arrête', kind: 'primary', onClick: () => end('arret') },
        { label: wasRunning ? 'Non, je reprends' : 'Non, rester en pause', kind: 'secondary', onClick: () => { if (wasRunning) start(); } },
      ],
    });
  }

  function malaise() {
    pause();
    const c = app.state.contacts || {};
    const actions = [{ label: `${ICONS.phone}<span>Appeler le 15</span>`, kind: 'danger', href: 'tel:15' }];
    if (c.medecin?.tel) actions.push({ label: `${ICONS.phone}<span>Appeler mon médecin</span>`, kind: 'secondary', href: `tel:${c.medecin.tel.replace(/[^\d+]/g, '')}` });
    actions.push({ label: 'Terminer la séance', kind: 'secondary', onClick: () => end('malaise') });
    actions.push({ label: 'J’ai appuyé par erreur', kind: 'link', onClick: () => {} });
    if (voix()) say('Arrête-toi et assieds-toi.');
    sheet({
      title: 'Arrête‑toi et assieds‑toi.',
      icon: '❤️',
      className: 'sheet-urgence',
      dismissible: false,
      html: '<p class="urgence-txt">Si tu as une <b>douleur dans la poitrine</b>, un <b>essoufflement anormal</b>, des <b>vertiges</b> ou des <b>palpitations</b>, appelle le 15.</p>',
      actions,
    });
  }

  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-pl]');
    if (!b) return;
    const a = b.dataset.pl;
    if (a === 'pause') running ? pause() : (unlockAudio(), start());
    else if (a === 'stop') askStop();
    else if (a === 'mal') malaise();
    else if (a === 'voix') {
      app.commit((s) => { s.settings.voix = !voix(); }, { silent: true });
      if (!voix()) try { speechSynthesis.cancel(); } catch { /* rien */ }
      renderVoice();
    } else if (a === 'fermer') { close(); app.go('accueil'); }
    else if (a === 'sante') { close(); app.go('sante'); }
  });

  active = { pause, end };
  renderVoice();
  if (resumeMs) {
    // Reprise d'une séance interrompue : on commence en pause.
    renderPause();
    render();
  } else {
    start();
  }
}
