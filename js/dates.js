// Dates locales au format 'AAAA-MM-JJ'.
// Les calculs se font en UTC pour éviter les décalages liés à l'heure d'été.

const pad = (n) => String(n).padStart(2, '0');
const DAY = 86400000;

export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
  'septembre', 'octobre', 'novembre', 'décembre'];

export function toKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayKey(now = new Date()) {
  return toKey(now);
}

function utc(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtc(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function isKey(k) {
  return typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
}

export function addDays(key, n) {
  return fromUtc(utc(key) + n * DAY);
}

/** Nombre de jours de a vers b (positif si b est après a). */
export function daysBetween(a, b) {
  return Math.round((utc(b) - utc(a)) / DAY);
}

/** 0 = dimanche, 1 = lundi… */
export function weekday(key) {
  return new Date(utc(key)).getUTCDay();
}

export function mondayOf(key) {
  return addDays(key, -((weekday(key) + 6) % 7));
}

export function monthKey(key) {
  return key.slice(0, 7);
}

export function formatLong(key) {
  const [, m, d] = key.split('-').map(Number);
  return `${JOURS[weekday(key)]} ${d === 1 ? '1er' : d} ${MOIS[m - 1]}`;
}

export function formatDayMonth(key) {
  const [, m, d] = key.split('-').map(Number);
  return `${d === 1 ? '1er' : d} ${MOIS[m - 1]}`;
}

export function formatShort(key) {
  const [, m, d] = key.split('-').map(Number);
  return `${d}/${pad(m)}`;
}

export function formatMonth(mk) {
  const [y, m] = mk.split('-').map(Number);
  return `${MOIS[m - 1]} ${y}`;
}

export function capitalize(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

export function dayLabel(key, today = todayKey()) {
  const diff = daysBetween(key, today);
  if (diff === 0) return 'Aujourd’hui';
  if (diff === 1) return 'Hier';
  return capitalize(formatLong(key));
}
