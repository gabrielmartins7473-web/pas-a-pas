// Écran d'accueil : objectif, niveau, plafond sport du jour, activités à cocher.

import {
  ACTIVITIES, dayStats, levelInfo, entriesOf, weekEntries, missionTargets, weekCapNews,
  jambesDays, JAMBES_SEUIL, ensureDay,
} from '../rules.js';
import { todayKey, addDays, dayLabel, mondayOf, formatLong, capitalize, JOURS, weekday } from '../dates.js';
import { esc, fmt, fmtKg, ICONS, phraseDuJour, sheet, toast, isIOS, isStandalone, parseNumber } from '../ui.js';

export const title = 'Pas à pas';

const SPORT = ['step', 'maison', 'assise', 'marche', 'etirements'];
const SORTIES = ['piscine', 'marche1h'];
const HABITUDES = ['sansSoda', 'pesee', 'repas', 'eau'];
const ENERGIE = [
  [1, '😴', 'Épuisée'],
  [2, '😕', 'Fatiguée'],
  [3, '🙂', 'Ça va'],
  [4, '😊', 'En forme'],
  [5, '🤩', 'Au top'],
];

function selectedDay(app) {
  const today = todayKey();
  const min = [addDays(today, -6), app.state.startDate].sort().pop();
  let d = app.ui.day || today;
  if (d > today) d = today;
  if (d < min) d = min;
  app.ui.day = d;
  return { day: d, today, min };
}

function greeting() {
  const h = new Date().getHours();
  return h >= 18 || h < 4 ? 'Bonsoir' : 'Bonjour';
}

export function render(app) {
  const s = app.state;
  const { day, today, min } = selectedDay(app);
  const isToday = day === today;
  const st = dayStats(s, day);
  const lv = levelInfo(s);
  const monday = mondayOf(day);
  const targets = missionTargets(s, monday);
  const prenom = s.profil.prenom.trim();
  const jambesOn = !!s.days[today]?.jambes;
  const news = isToday ? weekCapNews(s, mondayOf(today)) : null;
  const newsKey = `cap-${mondayOf(today)}`;
  const showInstall = isIOS() && !isStandalone() && !s.dismissed.install;
  const capPct = Math.min(100, (st.sport / st.cap) * 100);

  return `
  <section class="hero">
    <p class="hero-date">${esc(capitalize(formatLong(today)))}</p>
    <h1 class="hero-hello">${greeting()}${prenom ? ` ${esc(prenom)}` : ''} <span aria-hidden="true">☀️</span></h1>
    <p class="hero-phrase">${esc(phraseDuJour(today))}</p>
    <button type="button" class="objectif" data-action="objectif">
      <span class="objectif-label">Mon objectif</span>
      <span class="objectif-txt">${s.profil.objectif ? `« ${esc(s.profil.objectif)} »` : 'Touche ici pour écrire ton objectif'}</span>
    </button>
  </section>

  ${showInstall ? `
  <section class="card note-card">
    <div class="note-ico">📲</div>
    <div>
      <b>Installe l’appli sur ton écran d’accueil</b>
      <p>Dans Safari, touche le bouton <b>Partager</b> ${ICONS.partager} puis <b>« Sur l’écran d’accueil »</b>.</p>
    </div>
    <button type="button" class="note-close" data-action="dismiss" data-key="install" aria-label="Masquer">${ICONS.fermer}</button>
  </section>` : ''}

  ${news && !s.dismissed[newsKey] ? `
  <section class="card note-card ${news.type === 'pause' ? 'note-calm' : 'note-sun'}">
    <div class="note-ico">${news.type === 'pause' ? '🌿' : '🌱'}</div>
    <div>
      ${news.type === 'pause'
        ? '<b>On garde le même rythme cette semaine, ton corps a besoin de récupérer.</b>'
        : `<b>Nouvelle semaine !</b><p>Tu peux maintenant gagner jusqu’à ${news.cap} points de sport par jour.</p>`}
    </div>
    <button type="button" class="note-close" data-action="dismiss" data-key="${newsKey}" aria-label="Masquer">${ICONS.fermer}</button>
  </section>` : ''}

  <button type="button" class="card level-card" data-action="go" data-to="progres">
    <span class="level-badge"><small>Niveau</small><b>${lv.level}</b></span>
    <span class="level-info">
      <span class="level-name">${esc(lv.cur.nom)}</span>
      <span class="bar bar-sun" role="progressbar" aria-valuenow="${Math.round(lv.progress * 100)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${(lv.progress * 100).toFixed(1)}%"></span></span>
      <span class="level-meta">${lv.next
        ? `<b>${fmt(lv.pts)}</b> / ${fmt(lv.next.seuil)} points`
        : `<b>${fmt(lv.pts)}</b> points · niveau maximum atteint 🏆`}</span>
    </span>
  </button>
  ${lv.next ? `<p class="level-next">Encore <b>${fmt(lv.remaining)} points</b> avant « ${esc(lv.next.nom)} »${lv.next.recompense ? ` · 🎁 ${esc(lv.next.recompense)}` : ''}</p>` : ''}

  <section class="card cap-card ${st.reached ? 'is-reached' : ''}">
    <div class="cap-head">
      <span class="cap-title">Sport ${isToday ? 'du jour' : 'ce jour-là'}</span>
      <span class="cap-val"><b>${fmt(Math.min(st.sport, st.cap))}</b> / ${st.cap} points</span>
    </div>
    <div class="bar bar-coral" role="progressbar" aria-valuenow="${Math.round(capPct)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${capPct.toFixed(1)}%"></span></div>
    <p class="cap-msg">${st.reached
      ? 'Objectif du jour atteint, repose-toi ! 🌿'
      : `Encore ${st.cap - st.sport} points de sport possibles${isToday ? ' aujourd’hui' : ''}. Les habitudes, elles, comptent toujours.`}</p>
  </section>

  ${isToday ? `
  <button type="button" class="jambes-btn ${jambesOn ? 'is-on' : ''}" data-action="jambes">
    <span class="jambes-ico" aria-hidden="true">🦵</span>
    <span class="jambes-txt">
      <b>Mes jambes me font mal aujourd’hui</b>
      <small>${jambesOn ? 'C’est noté 💛 Touche ici pour la séance assise' : 'On passe à la séance assise, mêmes points'}</small>
    </span>
  </button>` : ''}

  <div class="day-nav">
    <button type="button" class="round-btn" data-action="day" data-delta="-1" ${day <= min ? 'disabled' : ''} aria-label="Jour précédent">${ICONS.gauche}</button>
    <div class="day-nav-label">
      <b>${esc(dayLabel(day, today))}</b>
      <span>${fmt(st.total)} point${st.total > 1 ? 's' : ''} gagné${st.total > 1 ? 's' : ''}</span>
    </div>
    <button type="button" class="round-btn" data-action="day" data-delta="1" ${isToday ? 'disabled' : ''} aria-label="Jour suivant">${ICONS.droite}</button>
  </div>
  ${!isToday ? '<p class="past-note">Tu complètes une journée passée : pas de souci, ça compte pareil 😊</p>' : ''}

  <h2 class="group-title">Bouger <small>plafond ${st.cap} pts / jour</small></h2>
  <div class="act-list">${SPORT.map((t) => row(app, day, t, monday, targets, lv.level)).join('')}</div>

  <h2 class="group-title">Grandes sorties <small>une par jour</small></h2>
  <div class="act-list">${SORTIES.map((t) => row(app, day, t, monday, targets, lv.level)).join('')}</div>

  <h2 class="group-title">Bonnes habitudes <small>sans plafond</small></h2>
  <div class="act-list">${HABITUDES.map((t) => (t === 'repas' ? repasRow(app, day) : row(app, day, t, monday, targets, lv.level))).join('')}</div>

  <section class="card energy-card">
    <h2 class="card-title">Ton énergie ${isToday ? 'aujourd’hui' : 'ce jour-là'}</h2>
    <div class="energy" role="group" aria-label="Note d’énergie de 1 à 5">
      ${ENERGIE.map(([n, emo, lbl]) => `
        <button type="button" class="energy-btn ${s.days[day]?.energie === n ? 'is-on' : ''}" data-action="energie" data-n="${n}" aria-pressed="${s.days[day]?.energie === n}">
          <span aria-hidden="true">${emo}</span><small>${lbl}</small>
        </button>`).join('')}
    </div>
  </section>

  <button type="button" class="link-card" data-action="go" data-to="sante">
    <span aria-hidden="true">❤️</span><span><b>Info santé</b><small>Mes numéros utiles et les signes qui doivent faire arrêter</small></span>${ICONS.droite}
  </button>`;
}

function row(app, day, type, monday, targets, level) {
  const s = app.state;
  const act = ACTIVITIES[type];
  const pts = s.settings.bareme[type];
  let list = entriesOf(s, day, type);
  let label = act.label;
  let sub = `+${fmt(pts)} pts`;
  let done = list.length > 0;
  let extra = '';

  if (act.seance) {
    const duree = level >= 6 ? 30 : level >= 3 ? 25 : 20;
    sub = `${duree} min · +${fmt(pts)} pts`;
    if (type === 'assise') sub = `Jambes douloureuses · ${sub}`;
  }
  if (type === 'marche') label = `Marche de ${targets.walkMin} min`;
  if (type === 'etirements') { label = 'Étirements'; sub = `10 min · +${fmt(pts)} pts`; }
  if (act.cat === 'sortie') sub = `+${fmt(pts)} pts · hors plafond`;
  if (type === 'sansSoda') sub = `+${fmt(pts)} pts`;
  if (type === 'pesee') {
    const week = weekEntries(s, monday, 'pesee');
    done = week.length > 0;
    const poids = s.weeks[monday]?.poids;
    sub = done ? '' : `+${fmt(pts)} pts · une fois par semaine`;
    if (done) list = week;
    if (poids) extra = `${fmtKg(poids)} kg`;
  }

  if (done) {
    const earned = list.reduce((a, e) => a + (e.points || 0), 0);
    const partial = list.find((e) => e.ratio < 1);
    if (type === 'pesee' && !entriesOf(s, day, 'pesee').length) {
      const d = list[0];
      const jour = Object.keys(s.days).find((k) => s.days[k].entries?.includes(d));
      sub = `Faite ${jour ? `${JOURS[weekday(jour)]}` : 'cette semaine'} ✓${extra ? ` · ${extra}` : ''}`;
    } else if (earned === 0) {
      sub = 'Noté ✓ · objectif du jour déjà atteint';
    } else {
      sub = `${list.length > 1 ? `×${list.length} · ` : ''}+${fmt(earned)} pts${partial ? ` · ${partial.minutes} min` : ''}${extra ? ` · ${extra}` : ''}`;
    }
  }

  return `
    <button type="button" class="act ${done ? 'is-done' : ''} act-${act.cat}" data-action="toggle" data-type="${type}" aria-pressed="${done}">
      <span class="act-ico" aria-hidden="true">${act.icon}</span>
      <span class="act-txt"><span class="act-name">${esc(label)}</span><span class="act-sub">${esc(sub)}</span></span>
      <span class="check" aria-hidden="true">${ICONS.check}</span>
    </button>`;
}

function repasRow(app, day) {
  const s = app.state;
  const n = entriesOf(s, day, 'repas').length;
  return `
    <div class="act act-habitude act-stepper ${n > 0 ? 'is-done' : ''}">
      <span class="act-ico" aria-hidden="true">🥗</span>
      <span class="act-txt">
        <span class="act-name">Repas équilibré</span>
        <span class="act-sub">½ légumes, ¼ protéines, ¼ féculents · +${fmt(s.settings.bareme.repas)} pts</span>
      </span>
      <span class="stepper">
        <button type="button" data-action="repas" data-delta="-1" ${n === 0 ? 'disabled' : ''} aria-label="Retirer un repas">${ICONS.moins}</button>
        <b aria-live="polite">${n}<small>/3</small></b>
        <button type="button" data-action="repas" data-delta="1" ${n >= 3 ? 'disabled' : ''} aria-label="Ajouter un repas équilibré">${ICONS.plus}</button>
      </span>
    </div>`;
}

/* ---------- Actions ---------- */

function confirmRemove(app, day, entry, label) {
  sheet({
    icon: '↩️',
    title: `Décocher « ${label} » ?`,
    html: '<p>Si tu l’as cochée par erreur, tu peux la retirer. Sinon, garde-la : tu l’as bien méritée !</p>',
    actions: [
      { label: 'Non, je la garde', kind: 'primary' },
      { label: 'Oui, je me suis trompée', kind: 'secondary', onClick: () => app.removeActivity(day, entry.id) },
    ],
  });
}

function peseeSheet(app, day, monday, existing) {
  const poids = app.state.weeks[monday]?.poids;
  sheet({
    icon: '⚖️',
    title: existing ? 'Ta pesée de la semaine' : 'Pesée de la semaine',
    html: `
      ${existing ? '<p>Elle est déjà faite cette semaine ✓ Tu peux corriger le poids si besoin.</p>'
        : '<p>Bravo de prendre ce petit moment. Le chiffre ne change rien à tes points : c’est le fait de te peser qui compte.</p>'}
      <label class="field">
        <span>Ton poids (facultatif)</span>
        <span class="input-unit"><input type="text" inputmode="decimal" placeholder="ex. 72,5" value="${poids ? fmtKg(poids) : ''}" data-nofocus="1"><span>kg</span></span>
      </label>
      <p class="muted small">Avec les hormones, le poids peut stagner certaines semaines même quand tu fais tout bien. C’est normal.</p>`,
    actions: [
      {
        label: existing ? 'Enregistrer' : `Valider · +${fmt(app.state.settings.bareme.pesee)} pts`,
        kind: 'primary',
        onClick: (w) => {
          const raw = w.querySelector('input').value.trim();
          const v = parseNumber(raw);
          if (raw && (v === null || v < 30 || v > 300)) {
            toast('Ce poids ne semble pas correct, vérifie le chiffre.', { tone: 'warn' });
            return false;
          }
          app.commit((s) => {
            const wk = s.weeks[monday] || (s.weeks[monday] = {});
            if (v) wk.poids = Math.round(v * 10) / 10;
            else if (existing && !raw) delete wk.poids;
          }, { silent: true });
          if (!existing) app.addActivity(day, 'pesee');
          else { app.rerender(); toast('C’est enregistré ✓'); }
          return true;
        },
      },
      ...(existing && entriesOf(app.state, day, 'pesee').length
        ? [{ label: 'Décocher la pesée', kind: 'link', onClick: () => app.removeActivity(day, existing.id) }]
        : []),
      { label: 'Annuler', kind: 'link' },
    ],
  });
}

export const actions = {
  toggle(el, app) {
    const type = el.dataset.type;
    const { day, today } = selectedDay(app);
    const s = app.state;
    const act = ACTIVITIES[type];
    const monday = mondayOf(day);
    const label = type === 'marche' ? `Marche de ${missionTargets(s, monday).walkMin} min` : act.label;

    if (type === 'pesee') {
      const week = weekEntries(s, monday, 'pesee');
      peseeSheet(app, day, monday, week[0] || null);
      return;
    }
    const list = entriesOf(s, day, type);
    if (list.length) {
      confirmRemove(app, day, list[list.length - 1], label);
      return;
    }
    if (act.seance || type === 'etirements') {
      const isToday = day === today;
      sheet({
        icon: act.icon,
        title: label,
        html: isToday
          ? '<p>Tu veux la faire maintenant avec le coach, ou tu l’as déjà faite ?</p>'
          : '<p>Tu l’as faite ce jour-là ? Coche-la, ça compte pareil.</p>',
        actions: [
          ...(isToday ? [{ label: `${ICONS.play}<span>Lancer la séance guidée</span>`, kind: 'primary', onClick: () => app.go(`seance/${type}`) }] : []),
          { label: `${ICONS.check}<span>${isToday ? 'Je l’ai déjà faite' : 'Oui, je l’ai faite'}</span>`, kind: isToday ? 'secondary' : 'primary', onClick: () => app.addActivity(day, type) },
          { label: 'Annuler', kind: 'link' },
        ],
      });
      return;
    }
    const opts = type === 'marche' ? { minutes: missionTargets(s, monday).walkMin } : {};
    app.addActivity(day, type, opts);
  },

  repas(el, app) {
    const { day } = selectedDay(app);
    if (Number(el.dataset.delta) > 0) app.addActivity(day, 'repas');
    else {
      const list = entriesOf(app.state, day, 'repas');
      if (list.length) app.removeActivity(day, list[list.length - 1].id);
    }
  },

  day(el, app) {
    app.ui.day = addDays(selectedDay(app).day, Number(el.dataset.delta));
    app.rerender();
  },

  energie(el, app) {
    const { day } = selectedDay(app);
    const n = Number(el.dataset.n);
    app.commit((s) => {
      const d = ensureDay(s, day);
      d.energie = d.energie === n ? undefined : n;
    });
  },

  jambes(el, app) {
    const today = todayKey();
    const already = !!app.state.days[today]?.jambes;
    if (!already) app.commit((s) => { ensureDay(s, today).jambes = true; });
    const n = jambesDays(app.state, mondayOf(today));
    sheet({
      icon: '💛',
      title: 'Merci d’écouter ton corps',
      html: `
        <p>Aujourd’hui, place à la <b>séance assise</b> : elle rapporte les mêmes points, sans forcer sur tes jambes.</p>
        ${n >= JAMBES_SEUIL ? '<p class="muted">La semaine prochaine, on gardera le même rythme pour laisser ton corps récupérer.</p>' : ''}
        <p class="muted small">Si la douleur est forte, inhabituelle ou dure plusieurs jours, parles-en à ton médecin.</p>`,
      actions: [
        { label: `${ICONS.play}<span>Faire la séance assise</span>`, kind: 'primary', onClick: () => app.go('seance/assise') },
        { label: 'Plus tard', kind: 'secondary' },
        { label: 'J’ai appuyé par erreur', kind: 'link', onClick: () => app.commit((s) => { if (s.days[today]) s.days[today].jambes = false; }) },
      ],
    });
  },

  objectif(el, app) {
    sheet({
      icon: '🎯',
      title: 'Mon objectif',
      html: `
        <label class="field"><span>Ce que tu veux réussir</span>
          <textarea rows="3" maxlength="160" placeholder="ex. Monter les escaliers sans être essoufflée">${esc(app.state.profil.objectif)}</textarea>
        </label>`,
      actions: [
        { label: 'Enregistrer', kind: 'primary', onClick: (w) => {
          const v = w.querySelector('textarea').value.trim();
          app.commit((s) => { s.profil.objectif = v; });
          toast('Objectif enregistré ✓');
        } },
        { label: 'Annuler', kind: 'link' },
      ],
    });
  },

  dismiss(el, app) {
    app.commit((s) => { s.dismissed[el.dataset.key] = true; });
  },
};
