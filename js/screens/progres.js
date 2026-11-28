// Écran Progrès : points par semaine, poids, tour de taille, énergie, niveaux et récompenses.

import { totalPoints, weekPoints, stats, levelInfo, weekEntries } from '../rules.js';
import { todayKey, mondayOf, addDays, monthKey, formatShort, formatMonth, formatDayMonth, daysBetween } from '../dates.js';
import { esc, fmt, fmtKg, ICONS, parseNumber, toast, sheet } from '../ui.js';
import { lineChart, barChart } from '../charts.js';

export const title = 'Progrès – Pas à pas';

const duree = (min) => {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
};

const ENERGIE_LBL = ['', 'épuisée', 'fatiguée', 'ça va', 'en forme', 'au top'];

export function render(app) {
  const s = app.state;
  const today = todayKey();
  const monday = mondayOf(today);
  const st = stats(s);
  const total = totalPoints(s);
  const lv = levelInfo(s, total);

  // Points des 8 dernières semaines (depuis le début).
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const m = addDays(monday, -7 * i);
    if (m < s.startMonday) continue;
    weeks.push({ label: formatShort(m), value: weekPoints(s, m), tip: `Semaine du ${formatDayMonth(m)} : ${fmt(weekPoints(s, m))} points` });
  }

  // Poids par semaine.
  const poids = Object.entries(s.weeks)
    .filter(([, w]) => typeof w.poids === 'number')
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([m, w]) => ({ m, v: w.poids }));
  const poidsSemaine = s.weeks[monday]?.poids;
  const peseeFaite = weekEntries(s, monday, 'pesee').length > 0;
  let poidsMsg = '';
  if (poids.length >= 2) {
    const diff = Math.round((poids[poids.length - 1].v - poids[0].v) * 10) / 10;
    poidsMsg = diff < 0
      ? `Depuis ta première pesée : <b>${fmtKg(diff).replace("-", "−")} kg</b>. Bravo !`
      : 'Le poids bouge au fil des semaines, c’est normal. Regarde surtout tout ce que tu fais 💛';
  }

  // Tour de taille par mois.
  const mk = monthKey(today);
  const tailles = Object.entries(s.tailles).sort(([a], [b]) => (a < b ? 1 : -1));

  // Énergie des 14 derniers jours.
  const energie = [];
  for (let i = 13; i >= 0; i--) {
    const k = addDays(today, -i);
    const v = s.days[k]?.energie || 0;
    energie.push({ label: formatShort(k), value: v, tip: v ? `${formatDayMonth(k)} : ${v}/5, ${ENERGIE_LBL[v]}` : `${formatDayMonth(k)} : pas de note` });
  }
  const hasEnergie = energie.some((e) => e.value > 0);

  const levels = s.settings.niveaux;

  return `
  <header class="screen-head">
    <h1>Mes progrès</h1>
    <p>Depuis le ${formatDayMonth(s.startDate)} · ${daysBetween(s.startDate, today) + 1} jour${daysBetween(s.startDate, today) ? 's' : ''} d’aventure</p>
  </header>

  <div class="tiles">
    <div class="tile tile-sun"><b>${fmt(total)}</b><span>points gagnés</span></div>
    <div class="tile"><b>${fmt(st.seances)}</b><span>séance${st.seances > 1 ? 's' : ''}</span></div>
    <div class="tile"><b>${duree(st.minutes)}</b><span>de sport</span></div>
    <div class="tile"><b>${fmt(st.joursActifs)}</b><span>jour${st.joursActifs > 1 ? 's' : ''} actif${st.joursActifs > 1 ? 's' : ''}</span></div>
  </div>

  <section class="card">
    <h2 class="card-title">Points par semaine</h2>
    ${barChart(weeks, { ariaLabel: 'Points gagnés chaque semaine' })}
    <p class="muted small">Touche une barre pour voir le détail.</p>
  </section>

  <section class="card">
    <h2 class="card-title">Mon poids</h2>
    <div class="inline-form">
      <label class="field field-inline">
        <span>Cette semaine</span>
        <span class="input-unit"><input id="poids-input" type="text" inputmode="decimal" placeholder="ex. 72,5" value="${poidsSemaine ? fmtKg(poidsSemaine) : ''}"><span>kg</span></span>
      </label>
      <button type="button" class="btn btn-primary" data-action="poids">${peseeFaite ? 'Enregistrer' : `Enregistrer · +${fmt(s.settings.bareme.pesee)} pts`}</button>
    </div>
    ${poids.length >= 2 ? lineChart(poids.map((p) => ({ label: formatShort(p.m), value: p.v, tip: `Semaine du ${formatDayMonth(p.m)} : ${fmtKg(p.v)} kg` })), { unit: 'kg', ariaLabel: 'Poids de chaque semaine' }) : ''}
    ${poids.length === 1 ? `<p class="muted">Première pesée notée : ${fmtKg(poids[0].v)} kg. La courbe apparaîtra dès la deuxième semaine.</p>` : ''}
    ${poidsMsg ? `<p>${poidsMsg}</p>` : ''}
    <p class="muted small">Avec les hormones, le poids peut stagner certaines semaines même quand tu fais tout bien. Tes points récompensent tes actions, jamais le chiffre de la balance.</p>
    ${poids.length ? `
    <details class="values">
      <summary>Voir toutes les pesées</summary>
      <ul>${poids.slice().reverse().map((p) => `<li><button type="button" data-action="editPoids" data-m="${p.m}"><span>Semaine du ${formatDayMonth(p.m)}</span><b>${fmtKg(p.v)} kg</b></button></li>`).join('')}</ul>
    </details>` : ''}
  </section>

  <section class="card">
    <h2 class="card-title">Tour de taille <small>une fois par mois</small></h2>
    <div class="inline-form">
      <label class="field field-inline">
        <span>${esc(formatMonth(mk))}</span>
        <span class="input-unit"><input id="taille-input" type="text" inputmode="decimal" placeholder="ex. 95" value="${s.tailles[mk] ? fmtKg(s.tailles[mk]) : ''}"><span>cm</span></span>
      </label>
      <button type="button" class="btn btn-primary" data-action="taille">Enregistrer</button>
    </div>
    ${tailles.length >= 2 ? lineChart(tailles.slice().reverse().map(([m, v]) => ({ label: formatMonth(m).slice(0, 4), value: v, tip: `${formatMonth(m)} : ${fmtKg(v)} cm` })), { unit: 'cm', height: 160, ariaLabel: 'Tour de taille chaque mois' }) : ''}
    ${tailles.length ? `<ul class="simple-list">${tailles.slice(0, 6).map(([m, v]) => `<li><span>${esc(formatMonth(m))}</span><b>${fmtKg(v)} cm</b></li>`).join('')}</ul>` : '<p class="muted">Mesure ton tour de taille au niveau du nombril, une fois par mois.</p>'}
  </section>

  <section class="card">
    <h2 class="card-title">Mon énergie <small>14 derniers jours</small></h2>
    ${hasEnergie
      ? barChart(energie, { max: 5, yTicks: [0, 1, 2, 3, 4, 5], highlightLast: false, height: 170, ariaLabel: 'Note d’énergie de chaque jour, de 1 à 5' })
      : '<p class="muted">Note ton énergie chaque jour sur l’écran d’accueil : la courbe apparaîtra ici.</p>'}
  </section>

  <section class="card">
    <h2 class="card-title">Niveaux et récompenses</h2>
    <ol class="levels">
      ${levels.map((l, i) => {
        const n = i + 1;
        const got = n <= lv.level;
        const isCur = n === lv.level;
        const date = s.levelDates[n];
        return `
        <li class="lvl ${got ? 'is-got' : 'is-locked'} ${isCur ? 'is-current' : ''}">
          <span class="lvl-num">${got ? n : ICONS.cadenas}</span>
          <span class="lvl-body">
            <b>${esc(l.nom)}</b>
            <small>${n === 1 ? 'Le début de l’aventure' : got ? `Obtenu${date ? ` le ${formatDayMonth(date)}` : ''}` : `À ${fmt(l.seuil)} points`} · ${esc(l.debloque)}</small>
            ${l.recompense ? `<span class="lvl-reward">${ICONS.cadeau}${esc(l.recompense)}</span>` : ''}
          </span>
        </li>`;
      }).join('')}
    </ol>
  </section>`;
}

function savePoids(app, monday, raw, { addPesee }) {
  const v = parseNumber(raw);
  if (raw && (v === null || v < 30 || v > 300)) {
    toast('Ce poids ne semble pas correct, vérifie le chiffre.', { tone: 'warn' });
    return false;
  }
  if (!raw) return false;
  app.commit((s) => {
    const w = s.weeks[monday] || (s.weeks[monday] = {});
    w.poids = Math.round(v * 10) / 10;
  }, { silent: true });
  if (addPesee) app.addActivity(todayKey(), 'pesee');
  else { app.rerender(); toast('C’est enregistré ✓'); }
  return true;
}

export const actions = {
  poids(el, app) {
    const monday = mondayOf(todayKey());
    const raw = document.getElementById('poids-input').value.trim();
    if (!raw) { toast('Écris ton poids, par exemple 72,5', { tone: 'warn' }); return; }
    savePoids(app, monday, raw, { addPesee: weekEntries(app.state, monday, 'pesee').length === 0 });
  },

  editPoids(el, app) {
    const m = el.dataset.m;
    sheet({
      icon: '⚖️',
      title: `Semaine du ${formatDayMonth(m)}`,
      html: `<label class="field"><span>Poids</span><span class="input-unit"><input type="text" inputmode="decimal" value="${fmtKg(app.state.weeks[m].poids)}"><span>kg</span></span></label>`,
      actions: [
        { label: 'Enregistrer', kind: 'primary', onClick: (w) => savePoids(app, m, w.querySelector('input').value.trim(), { addPesee: false }) },
        { label: 'Effacer ce poids', kind: 'link', onClick: () => { app.commit((s) => { delete s.weeks[m].poids; }); } },
        { label: 'Annuler', kind: 'link' },
      ],
    });
  },

  taille(el, app) {
    const raw = document.getElementById('taille-input').value.trim();
    const v = parseNumber(raw);
    if (v === null || v < 40 || v > 250) {
      toast('Écris ton tour de taille en cm, par exemple 95', { tone: 'warn' });
      return;
    }
    app.commit((s) => { s.tailles[monthKey(todayKey())] = Math.round(v * 10) / 10; });
    toast('Tour de taille enregistré ✓');
  },
};
