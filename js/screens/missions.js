// Écran Missions : les 3 missions de la semaine, leur progression et le bonus.

import { missionProgress, levelAtWeekStart } from '../rules.js';
import { todayKey, mondayOf, addDays, daysBetween, formatDayMonth, JOURS, weekday } from '../dates.js';
import { esc, fmt } from '../ui.js';

export const title = 'Missions – Pas à pas';

export function render(app) {
  const s = app.state;
  const today = todayKey();
  const monday = mondayOf(today);
  const sunday = addDays(monday, 6);
  const p = missionProgress(s, monday);
  const joursRestants = daysBetween(today, sunday);
  const bonusPts = s.settings.bareme.bonusMissions;
  const prevMonday = addDays(monday, -7);
  const hasPrev = prevMonday >= s.startMonday;
  const prev = hasPrev ? missionProgress(s, prevMonday) : null;
  const lvl = levelAtWeekStart(s, monday);

  const dots = (it) => {
    if (it.target > 7) return '';
    return `<span class="dots" aria-hidden="true">${Array.from({ length: it.target }, (_, i) => `<span class="dot ${i < it.done ? 'on' : ''}"></span>`).join('')}</span>`;
  };

  return `
  <header class="screen-head">
    <h1>Missions de la semaine</h1>
    <p>Du ${JOURS[weekday(monday)]} ${formatDayMonth(monday)} au ${JOURS[weekday(sunday)]} ${formatDayMonth(sunday)} · ${joursRestants === 0 ? 'dernier jour' : `encore ${joursRestants} jour${joursRestants > 1 ? 's' : ''}`}</p>
  </header>

  ${p.targets.partial ? '<p class="past-note">Ta première semaine a commencé en cours de route : les missions sont adaptées aux jours restants.</p>' : ''}

  <div class="mission-list">
    ${p.items.map((it) => {
      const ok = it.done >= it.target;
      return `
      <section class="card mission ${ok ? 'is-done' : ''}">
        <span class="mission-ico" aria-hidden="true">${ok ? '✅' : it.icon}</span>
        <div class="mission-body">
          <h2>${esc(it.title)}</h2>
          <p>${esc(it.sub)}</p>
          <div class="mission-progress">${dots(it)}<b>${it.done} / ${it.target}</b></div>
        </div>
      </section>`;
    }).join('')}
  </div>

  <section class="card bonus-card ${p.allDone ? 'is-done' : ''}">
    <span class="bonus-ico" aria-hidden="true">🎁</span>
    <div>
      ${p.allDone
        ? `<h2>Bonus gagné : +${fmt(p.bonus ?? bonusPts)} points !</h2><p>Les 3 missions sont faites. Bravo, quelle semaine !</p>`
        : `<h2>Bonus de +${fmt(bonusPts)} points</h2><p>Si les 3 missions sont faites d’ici dimanche soir.</p>`}
    </div>
  </section>

  ${prev ? `
  <section class="card note-card ${prev.allDone ? 'note-sun' : 'note-calm'}">
    <div class="note-ico">${prev.allDone ? '🌟' : '🌱'}</div>
    <div>${prev.allDone
      ? '<b>La semaine dernière : bonus gagné !</b><p>Continue comme ça, à ton rythme.</p>'
      : '<b>Pas grave, nouvelle semaine, nouvelles missions.</b><p>Aucun point n’a été retiré : tout ce que tu as fait reste acquis.</p>'}</div>
  </section>` : ''}

  <section class="card soft-card">
    <h2 class="card-title">Pourquoi 5 séances et pas 7 ?</h2>
    <p>Pour garder 2 jours de repos par semaine. C’est important quand on débute, surtout avec des douleurs aux jambes. Le repos fait partie du progrès.</p>
    ${lvl < 4 ? '<p class="muted">Les missions grandissent avec toi : à partir du niveau 4, les marches passent à 30 minutes.</p>' : ''}
  </section>`;
}
