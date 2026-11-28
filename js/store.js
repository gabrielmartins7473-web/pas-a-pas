// Stockage des données sur le téléphone (localStorage), export et import JSON.

import { DEFAULT_BAREME, DEFAULT_LEVELS } from './rules.js';
import { isKey, mondayOf, todayKey } from './dates.js';

const KEY = 'pasapas.donnees.v1';
const BACKUP_KEY = 'pasapas.donnees.v1.secours';
export const SEANCE_KEY = 'pasapas.seance-en-cours';
export const APP_ID = 'pas-a-pas';

export function freshState(now = new Date()) {
  const start = todayKey(now);
  return {
    version: 1,
    onboarded: false,
    startDate: start,
    startMonday: mondayOf(start),
    profil: { prenom: '', objectif: '' },
    settings: {
      bareme: { ...DEFAULT_BAREME },
      niveaux: DEFAULT_LEVELS.map((l) => ({ ...l })),
      voix: true,
      sons: true,
    },
    contacts: {
      medecin: { nom: '', tel: '' },
      cardiologue: { nom: '', tel: '' },
      autre: { nom: '', tel: '' },
    },
    days: {},
    weeks: {},
    tailles: {},
    celebrated: 1,
    levelDates: {},
    dismissed: {},
    lastExport: null,
  };
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Complète un état chargé (ancienne version, import…) avec les valeurs par défaut. */
export function normalize(raw) {
  const base = freshState();
  const s = isObj(raw) ? raw : {};
  const out = { ...base, ...s };
  out.profil = { ...base.profil, ...(isObj(s.profil) ? s.profil : {}) };
  const settings = isObj(s.settings) ? s.settings : {};
  out.settings = { ...base.settings, ...settings };
  out.settings.bareme = { ...DEFAULT_BAREME, ...(isObj(settings.bareme) ? settings.bareme : {}) };
  for (const k of Object.keys(out.settings.bareme)) {
    const n = Number(out.settings.bareme[k]);
    out.settings.bareme[k] = Number.isFinite(n) && n >= 0 ? Math.round(n) : DEFAULT_BAREME[k] ?? 0;
  }
  const lv = Array.isArray(settings.niveaux) ? settings.niveaux : [];
  out.settings.niveaux = DEFAULT_LEVELS.map((d, i) => ({ ...d, ...(isObj(lv[i]) ? lv[i] : {}), debloque: d.debloque }));
  out.settings.niveaux[0].seuil = 0;
  out.contacts = { ...base.contacts };
  for (const k of Object.keys(base.contacts)) {
    out.contacts[k] = { ...base.contacts[k], ...(isObj(s.contacts?.[k]) ? s.contacts[k] : {}) };
  }
  out.days = {};
  for (const [k, d] of Object.entries(isObj(s.days) ? s.days : {})) {
    if (!isKey(k) || !isObj(d)) continue;
    out.days[k] = { ...d, entries: Array.isArray(d.entries) ? d.entries.filter(isObj) : [] };
  }
  out.weeks = isObj(s.weeks) ? s.weeks : {};
  out.tailles = isObj(s.tailles) ? s.tailles : {};
  out.levelDates = isObj(s.levelDates) ? s.levelDates : {};
  out.dismissed = isObj(s.dismissed) ? s.dismissed : {};
  if (!isKey(out.startDate)) out.startDate = base.startDate;
  out.startMonday = mondayOf(out.startDate);
  out.celebrated = Number(out.celebrated) || 1;
  return out;
}

function safeGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function safeSet(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
function safeRemove(key) {
  try { localStorage.removeItem(key); } catch { /* rien */ }
}

export function load() {
  for (const key of [KEY, BACKUP_KEY]) {
    const txt = safeGet(key);
    if (!txt) continue;
    try {
      return normalize(JSON.parse(txt));
    } catch { /* on essaie la copie de secours */ }
  }
  return freshState();
}

let lastBackupDay = null;
export function save(state) {
  const txt = JSON.stringify(state);
  const ok = safeSet(KEY, txt);
  // Une copie de secours par jour, au cas où la sauvegarde principale serait abîmée.
  const today = todayKey();
  if (ok && lastBackupDay !== today) {
    safeSet(BACKUP_KEY, txt);
    lastBackupDay = today;
  }
  return ok;
}

export function exportPayload(state) {
  return JSON.stringify({ app: APP_ID, exportedAt: new Date().toISOString(), data: state }, null, 2);
}

/** Lit un fichier exporté. Lève une erreur lisible si le fichier ne convient pas. */
export function parseImport(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error('Ce fichier n’est pas une sauvegarde lisible.');
  }
  const data = obj?.app === APP_ID ? obj.data : obj;
  if (!isObj(data) || !isObj(data.days) || !isObj(data.settings)) {
    throw new Error('Ce fichier ne ressemble pas à une sauvegarde de Pas à pas.');
  }
  return { state: normalize({ ...data, onboarded: true }), exportedAt: obj?.exportedAt || null };
}

export function saveSeance(snapshot) {
  safeSet(SEANCE_KEY, JSON.stringify(snapshot));
}
export function loadSeance() {
  const txt = safeGet(SEANCE_KEY);
  if (!txt) return null;
  try { return JSON.parse(txt); } catch { return null; }
}
export function clearSeance() {
  safeRemove(SEANCE_KEY);
}

export async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch { /* pas grave */ }
}
