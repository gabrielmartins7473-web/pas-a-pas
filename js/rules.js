// Règles du jeu : barème, plafond sport, missions, niveaux.
// Fonctions sans interface, testées dans tests/tests.js.

import { addDays, daysBetween, mondayOf, todayKey } from './dates.js';

/* ------------------------------------------------------------------ */
/* Activités et barème                                                 */
/* ------------------------------------------------------------------ */

// cat : 'sport' (soumis au plafond du jour), 'sortie' (grande sortie, 50 pts,
// une seule récompensée par jour), 'habitude' (jamais plafonnée).
export const ACTIVITIES = {
  step:       { label: 'Séance step', cat: 'sport', icon: '👟', minutes: 20, seance: true },
  maison:     { label: 'Séance maison', cat: 'sport', icon: '🏠', minutes: 20, seance: true },
  assise:     { label: 'Séance assise', cat: 'sport', icon: '🪑', minutes: 20, seance: true },
  marche:     { label: 'Marche', cat: 'sport', icon: '🚶‍♀️', minutes: 20 },
  etirements: { label: 'Étirements de 10 min', cat: 'sport', icon: '🧘‍♀️', minutes: 10 },
  piscine:    { label: 'Sortie piscine', cat: 'sortie', icon: '🏊‍♀️', minutes: 60 },
  marche1h:   { label: 'Marche d’1 h ou plus', cat: 'sortie', icon: '🌳', minutes: 60 },
  sansSoda:   { label: 'Journée sans soda ni grignotage', cat: 'habitude', icon: '🍏', perDay: 1 },
  pesee:      { label: 'Pesée de la semaine', cat: 'habitude', icon: '⚖️', perWeek: 1 },
  repas:      { label: 'Repas équilibré', cat: 'habitude', icon: '🥗', perDay: 3 },
  eau:        { label: '1,5 L d’eau', cat: 'habitude', icon: '💧', perDay: 1 },
};

export const DEFAULT_BAREME = {
  step: 25,
  maison: 20,
  assise: 20,
  marche: 15,
  etirements: 10,
  piscine: 50,
  marche1h: 50,
  sansSoda: 10,
  pesee: 10,
  repas: 5,
  eau: 5,
  bonusMissions: 50,
};

export const BAREME_LABELS = [
  ['step', 'Séance step'],
  ['maison', 'Séance maison'],
  ['assise', 'Séance assise (jambes douloureuses)'],
  ['marche', 'Marche (20 min, 30 min dès le niveau 4)'],
  ['etirements', 'Étirements de 10 min'],
  ['piscine', 'Sortie piscine'],
  ['marche1h', 'Marche d’1 h ou plus'],
  ['sansSoda', 'Journée sans soda ni grignotage'],
  ['pesee', 'Pesée de la semaine'],
  ['repas', 'Repas équilibré (par repas)'],
  ['eau', '1,5 L d’eau'],
  ['bonusMissions', 'Bonus des 3 missions de la semaine'],
];

export const DEFAULT_LEVELS = [
  { nom: 'Départ', seuil: 0, debloque: 'Séances douces de 20 min, step bas, rythme lent', recompense: '' },
  { nom: 'Premiers pas', seuil: 400, debloque: '2 nouveaux exercices dans chaque séance', recompense: 'Une sortie au choix' },
  { nom: 'En route', seuil: 1200, debloque: 'Séances de 25 min', recompense: 'Un resto' },
  { nom: 'Régulière', seuil: 2500, debloque: 'Marches de 30 min dans les missions', recompense: 'Une tenue de sport' },
  { nom: 'Solide', seuil: 4500, debloque: 'Rythme un peu plus soutenu : 40 s d’effort, 20 s de repos', recompense: 'Un ciné ou un spectacle' },
  { nom: 'Battante', seuil: 7000, debloque: 'Séances de 30 min', recompense: 'Une journée détente' },
  { nom: 'Inarrêtable', seuil: 10000, debloque: 'Objectif atteint !', recompense: 'Une grosse récompense choisie ensemble' },
];

/* ------------------------------------------------------------------ */
/* Plafond sport                                                       */
/* ------------------------------------------------------------------ */

export const CAP = { start: 40, step: 5, max: 90 };
export const JAMBES_SEUIL = 3;

/** Semaine n° 1 = la semaine (lundi → dimanche) du premier lancement. */
export function weekIndex(state, key) {
  return Math.max(1, Math.floor(daysBetween(state.startMonday, mondayOf(key)) / 7) + 1);
}

export function weekMonday(state, w) {
  return addDays(state.startMonday, 7 * (w - 1));
}

/** Nombre de jours de la semaine où « Mes jambes me font mal » a été touché. */
export function jambesDays(state, monday) {
  let n = 0;
  for (let i = 0; i < 7; i++) if (state.days[addDays(monday, i)]?.jambes) n++;
  return n;
}

/**
 * Plafond = 40 + 5 × (semaine − 1), limité à 90 — sauf que le lundi qui suit
 * une semaine avec 3 jours « jambes » ou plus, le plafond n'augmente pas.
 */
export function capForWeek(state, w) {
  let hausses = 0;
  for (let k = 1; k < w; k++) {
    if (jambesDays(state, weekMonday(state, k)) < JAMBES_SEUIL) hausses++;
  }
  return Math.min(CAP.max, CAP.start + CAP.step * hausses);
}

export function capForDate(state, key) {
  return capForWeek(state, weekIndex(state, key));
}

/** Message de début de semaine : hausse du plafond, ou pause pour récupérer. */
export function weekCapNews(state, monday) {
  const w = weekIndex(state, monday);
  if (w <= 1) return null;
  const cap = capForWeek(state, w);
  const prev = capForWeek(state, w - 1);
  if (cap > prev) return { type: 'hausse', cap, prev };
  if (prev < CAP.max) return { type: 'pause', cap };
  return null;
}

/* ------------------------------------------------------------------ */
/* Journées et points                                                  */
/* ------------------------------------------------------------------ */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
let uidCounter = 0;
const uid = () => `${Date.now().toString(36)}${(uidCounter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function ensureDay(state, key) {
  if (!state.days[key]) state.days[key] = { entries: [] };
  if (!state.days[key].entries) state.days[key].entries = [];
  return state.days[key];
}

export function entriesOf(state, key, type = null) {
  const list = state.days[key]?.entries || [];
  return type ? list.filter((e) => e.type === type) : list;
}

export function weekEntries(state, monday, type = null) {
  const out = [];
  for (let i = 0; i < 7; i++) out.push(...entriesOf(state, addDays(monday, i), type));
  return out;
}

/**
 * Recalcule les points d'une journée, dans l'ordre où les activités ont été cochées.
 * - sport : ce qui dépasse le plafond du jour ne rapporte rien ;
 * - grande sortie : ses points complets, mais une seule récompensée par jour,
 *   et elle remplit le plafond sport (repos ensuite) ;
 * - habitudes : jamais plafonnées.
 */
export function recomputeDay(state, key) {
  const day = state.days[key];
  if (!day) return;
  const cap = capForDate(state, key);
  let sport = 0;
  let sortieFaite = false;
  for (const e of day.entries) {
    const cat = ACTIVITIES[e.type]?.cat;
    if (cat === 'sport') {
      e.points = Math.max(0, Math.min(e.base, cap - sport));
      sport += e.points;
    } else if (cat === 'sortie') {
      e.points = sortieFaite ? 0 : e.base;
      if (e.points > 0) sortieFaite = true;
      sport += e.points;
    } else {
      e.points = e.base;
    }
  }
}

export function dayStats(state, key) {
  const cap = capForDate(state, key);
  let sport = 0;
  let total = 0;
  for (const e of entriesOf(state, key)) {
    total += e.points || 0;
    const cat = ACTIVITIES[e.type]?.cat;
    if (cat === 'sport' || cat === 'sortie') sport += e.points || 0;
  }
  return { cap, sport, total, reached: sport >= cap };
}

export function canAdd(state, key, type) {
  const act = ACTIVITIES[type];
  if (!act) return false;
  if (act.perDay && entriesOf(state, key, type).length >= act.perDay) return false;
  if (act.perWeek && weekEntries(state, mondayOf(key), type).length >= act.perWeek) return false;
  return true;
}

/**
 * Coche une activité. opts.ratio (0–1) sert aux séances arrêtées en cours :
 * les points sont gardés au prorata du temps fait.
 * Retourne { entry, capped, bonus } ou null si l'activité n'est pas possible.
 */
export function addEntry(state, key, type, opts = {}) {
  if (!canAdd(state, key, type)) return null;
  const act = ACTIVITIES[type];
  const full = Number(state.settings.bareme[type]) || 0;
  const ratio = clamp(opts.ratio ?? 1, 0, 1);
  const entry = {
    id: uid(),
    type,
    base: Math.round(full * ratio),
    ratio: Math.round(ratio * 100) / 100,
    minutes: opts.minutes ?? act.minutes ?? null,
    source: opts.source || 'manuel',
    at: Date.now(),
  };
  ensureDay(state, key).entries.push(entry);
  recomputeDay(state, key);
  const bonus = syncBonus(state, mondayOf(key));
  return { entry, capped: entry.points < entry.base, bonus };
}

export function removeEntry(state, key, id) {
  const day = state.days[key];
  if (!day) return null;
  const i = day.entries.findIndex((e) => e.id === id);
  if (i < 0) return null;
  day.entries.splice(i, 1);
  recomputeDay(state, key);
  return { bonus: syncBonus(state, mondayOf(key)) };
}

/** Total des points, éventuellement seulement ceux gagnés avant une date. */
export function totalPoints(state, beforeKey = null) {
  let t = 0;
  for (const [k, d] of Object.entries(state.days)) {
    if (beforeKey && k >= beforeKey) continue;
    for (const e of d.entries || []) t += e.points || 0;
  }
  for (const [m, w] of Object.entries(state.weeks)) {
    if (beforeKey && m >= beforeKey) continue;
    t += w.bonus || 0;
  }
  return t;
}

export function weekPoints(state, monday) {
  let t = state.weeks[monday]?.bonus || 0;
  for (const e of weekEntries(state, monday)) t += e.points || 0;
  return t;
}

/* ------------------------------------------------------------------ */
/* Niveaux                                                             */
/* ------------------------------------------------------------------ */

export function levelFor(levels, pts) {
  let lvl = 1;
  levels.forEach((l, i) => {
    if (pts >= l.seuil) lvl = i + 1;
  });
  return lvl;
}

export function levelInfo(state, pts = totalPoints(state)) {
  const levels = state.settings.niveaux;
  const level = levelFor(levels, pts);
  const cur = levels[level - 1];
  const next = levels[level] || null;
  const progress = next ? (pts - cur.seuil) / (next.seuil - cur.seuil) : 1;
  return { level, cur, next, pts, progress: clamp(progress, 0, 1), remaining: next ? next.seuil - pts : 0 };
}

/** Ce que débloque chaque niveau pour les séances guidées. */
export function seanceParams(level) {
  return {
    duree: level >= 6 ? 30 : level >= 3 ? 25 : 20,
    effort: level >= 5 ? 40 : 30,
    repos: level >= 5 ? 20 : 30,
    nouveaux: level >= 2,
    soutenu: level >= 5,
  };
}

export function pendingLevelUp(state) {
  const { level } = levelInfo(state);
  return level > (state.celebrated || 1) ? level : null;
}

/* ------------------------------------------------------------------ */
/* Missions de la semaine                                              */
/* ------------------------------------------------------------------ */

// Une séance arrêtée compte pour la mission si au moins 3/4 du temps a été fait.
export const SEANCE_MIN_RATIO = 0.75;

/** Le niveau du lundi fixe les missions de toute la semaine (elles ne changent pas en cours de route). */
export function levelAtWeekStart(state, monday) {
  return levelFor(state.settings.niveaux, totalPoints(state, monday));
}

export function missionTargets(state, monday) {
  const lvl = levelAtWeekStart(state, monday);
  const walkMin = lvl >= 4 ? 30 : 20;
  // Première semaine commencée en cours de route : missions adaptées aux jours restants.
  let days = 7;
  if (monday === state.startMonday) days = 7 - Math.max(0, daysBetween(monday, state.startDate));
  const f = days / 7;
  return {
    seances: Math.max(1, Math.ceil(5 * f)),
    marches: Math.max(1, Math.ceil(3 * f)),
    pesee: 1,
    walkMin,
    dureeSeance: seanceParams(lvl).duree,
    days,
    partial: days < 7,
    level: lvl,
  };
}

export function missionProgress(state, monday) {
  const t = missionTargets(state, monday);
  let seances = 0;
  let marches = 0;
  let pesee = 0;
  for (const e of weekEntries(state, monday)) {
    if (ACTIVITIES[e.type]?.seance) {
      if ((e.ratio ?? 1) >= SEANCE_MIN_RATIO) seances++;
    } else if (e.type === 'marche') {
      if ((e.minutes ?? t.walkMin) >= t.walkMin) marches++;
    } else if (e.type === 'marche1h') {
      marches++;
    } else if (e.type === 'pesee') {
      pesee++;
    }
  }
  const items = [
    { id: 'seances', icon: '🏠', done: Math.min(seances, t.seances), target: t.seances,
      title: `${t.seances} séance${t.seances > 1 ? 's' : ''} de sport maison de ${t.dureeSeance} min`,
      sub: 'Step, maison ou assise' },
    { id: 'marches', icon: '🚶‍♀️', done: Math.min(marches, t.marches), target: t.marches,
      title: `${t.marches} marche${t.marches > 1 ? 's' : ''} de ${t.walkMin} min`,
      sub: 'Une marche d’1 h ou plus compte aussi' },
    { id: 'pesee', icon: '⚖️', done: Math.min(pesee, 1), target: 1,
      title: '1 pesée', sub: 'Quel que soit le résultat' },
  ];
  const allDone = items.every((i) => i.done >= i.target);
  const w = state.weeks[monday];
  return { items, allDone, bonus: w?.bonus ?? null, targets: t };
}

/** Donne (ou retire, si une activité cochée par erreur a été décochée) le bonus de la semaine. */
export function syncBonus(state, monday) {
  const p = missionProgress(state, monday);
  const w = state.weeks[monday] || (state.weeks[monday] = {});
  if (p.allDone && w.bonus == null) {
    w.bonus = Number(state.settings.bareme.bonusMissions) || 0;
    w.bonusDate = todayKey();
    return 'gagne';
  }
  if (!p.allDone && w.bonus != null) {
    delete w.bonus;
    delete w.bonusDate;
    return 'retire';
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Statistiques pour l'écran Progrès                                   */
/* ------------------------------------------------------------------ */

export function stats(state) {
  let seances = 0;
  let minutes = 0;
  let marches = 0;
  const actifs = new Set();
  for (const [k, d] of Object.entries(state.days)) {
    for (const e of d.entries || []) {
      actifs.add(k);
      const act = ACTIVITIES[e.type];
      if (!act) continue;
      if (act.cat === 'sport' || act.cat === 'sortie') minutes += e.minutes || 0;
      if (act.seance) seances++;
      if (e.type === 'marche' || e.type === 'marche1h') marches++;
    }
  }
  return { seances, minutes, marches, joursActifs: actifs.size };
}
