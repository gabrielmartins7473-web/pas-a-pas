// Tests des règles (ouvrir tests/index.html via le serveur local).
import {
  addEntry, removeEntry, capForDate, capForWeek, weekIndex, dayStats, totalPoints,
  levelInfo, missionProgress, missionTargets, weekCapNews, seanceParams, canAdd, ensureDay,
} from '../js/rules.js';
import { freshState, normalize, parseImport, exportPayload } from '../js/store.js';
import { buildPlan, stepAt } from '../js/seances.js';
import { addDays, mondayOf, daysBetween, weekday } from '../js/dates.js';

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (e) {
    results.push({ name, ok: false, err: e.message });
  }
}
function eq(a, b, msg = '') {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} attendu ${JSON.stringify(b)}, obtenu ${JSON.stringify(a)}`);
}

// Un lundi de référence.
const LUNDI = '2026-11-23';
function etat(start = LUNDI) {
  const s = freshState(new Date(`${start}T10:00:00`));
  s.onboarded = true;
  return s;
}

test('dates : lundi, écarts, jours', () => {
  eq(weekday(LUNDI), 1);
  eq(mondayOf('2026-11-29'), LUNDI, 'dimanche → lundi');
  eq(mondayOf('2026-11-27'), LUNDI, 'vendredi → lundi');
  eq(daysBetween('2026-03-28', '2026-03-30'), 2, 'passage heure d’été');
  eq(addDays('2026-10-24', 2), '2026-10-26', 'passage heure d’hiver');
});

test('exemple du cahier des charges : 50 points', () => {
  const s = etat();
  addEntry(s, LUNDI, 'maison');
  addEntry(s, LUNDI, 'marche');
  addEntry(s, LUNDI, 'repas');
  addEntry(s, LUNDI, 'repas');
  addEntry(s, LUNDI, 'eau');
  eq(dayStats(s, LUNDI).total, 50);
});

test('plafond : 40, +5 chaque lundi, max 90 en semaine 11', () => {
  const s = etat();
  eq(capForWeek(s, 1), 40);
  eq(capForWeek(s, 2), 45);
  eq(capForWeek(s, 10), 85);
  eq(capForWeek(s, 11), 90);
  eq(capForWeek(s, 20), 90);
  eq(capForDate(s, addDays(LUNDI, 7)), 45);
});

test('plafond : au-delà, ça se coche mais ne rapporte plus', () => {
  const s = etat();
  addEntry(s, LUNDI, 'step'); // 25
  const r = addEntry(s, LUNDI, 'maison'); // 15 sur 20 (plafond 40)
  eq(r.entry.points, 15);
  eq(r.capped, true);
  const r2 = addEntry(s, LUNDI, 'marche');
  eq(r2.entry.points, 0);
  eq(dayStats(s, LUNDI).sport, 40);
  eq(dayStats(s, LUNDI).reached, true);
});

test('habitudes jamais plafonnées', () => {
  const s = etat();
  addEntry(s, LUNDI, 'step');
  addEntry(s, LUNDI, 'maison');
  addEntry(s, LUNDI, 'sansSoda');
  addEntry(s, LUNDI, 'eau');
  eq(dayStats(s, LUNDI).total, 40 + 10 + 5);
});

test('jambes douloureuses 3 jours → pas de hausse le lundi suivant', () => {
  const s = etat();
  for (const i of [0, 2, 4]) ensureDay(s, addDays(LUNDI, i)).jambes = true;
  eq(capForWeek(s, 2), 40, 'semaine 2 bloquée');
  eq(capForWeek(s, 3), 45, 'reprend ensuite');
  eq(weekCapNews(s, addDays(LUNDI, 7)).type, 'pause');
  eq(weekCapNews(s, addDays(LUNDI, 14)).type, 'hausse');
});

test('jambes 2 jours seulement → hausse normale', () => {
  const s = etat();
  for (const i of [0, 1]) ensureDay(s, addDays(LUNDI, i)).jambes = true;
  eq(capForWeek(s, 2), 45);
});

test('grande sortie piscine : 50 points même au-dessus du plafond', () => {
  const s = etat();
  const r = addEntry(s, LUNDI, 'piscine');
  eq(r.entry.points, 50);
  const r2 = addEntry(s, LUNDI, 'maison');
  eq(r2.entry.points, 0, 'repos après une grande sortie');
  const r3 = addEntry(s, LUNDI, 'marche1h');
  eq(r3.entry.points, 0, 'une seule grande sortie récompensée par jour');
  eq(dayStats(s, LUNDI).total, 50);
});

test('marche d’1 h : 50 points et compte pour la mission marches', () => {
  const s = etat();
  const r = addEntry(s, LUNDI, 'marche1h');
  eq(r.entry.points, 50);
  eq(missionProgress(s, LUNDI).items[1].done, 1);
});

test('séance arrêtée : points au prorata', () => {
  const s = etat();
  const r = addEntry(s, LUNDI, 'maison', { ratio: 0.6, minutes: 12 });
  eq(r.entry.points, 12);
  const r2 = addEntry(s, addDays(LUNDI, 1), 'step', { ratio: 0.5 });
  eq(r2.entry.points, 13); // 12,5 arrondi
});

test('missions : bonus de 50 quand les 3 sont faites, retiré si on décoche une erreur', () => {
  const s = etat();
  for (let i = 0; i < 5; i++) addEntry(s, addDays(LUNDI, i), 'maison');
  for (let i = 0; i < 3; i++) addEntry(s, addDays(LUNDI, i), 'marche');
  eq(missionProgress(s, LUNDI).allDone, false);
  const r = addEntry(s, addDays(LUNDI, 3), 'pesee');
  eq(r.bonus, 'gagne');
  eq(s.weeks[LUNDI].bonus, 50);
  eq(totalPoints(s), 5 * 20 + 3 * 15 + 10 + 50);
  const res = removeEntry(s, addDays(LUNDI, 3), r.entry.id);
  eq(res.bonus, 'retire');
  eq(s.weeks[LUNDI].bonus, undefined);
});

test('missions : séance arrêtée trop tôt ne compte pas', () => {
  const s = etat();
  addEntry(s, LUNDI, 'maison', { ratio: 0.5 });
  addEntry(s, addDays(LUNDI, 1), 'maison', { ratio: 0.8 });
  eq(missionProgress(s, LUNDI).items[0].done, 1);
});

test('missions : première semaine raccourcie adaptée', () => {
  const s = etat('2026-11-26'); // jeudi → 4 jours
  const t = missionTargets(s, LUNDI);
  eq([t.days, t.seances, t.marches, t.pesee], [4, 3, 2, 1]);
  const t2 = missionTargets(s, addDays(LUNDI, 7));
  eq([t2.days, t2.seances, t2.marches], [7, 5, 3]);
});

test('missions : marches de 30 min à partir du niveau 4', () => {
  const s = etat();
  s.days['2026-11-20'] = { entries: [{ id: 'x', type: 'step', base: 2600, points: 2600, ratio: 1 }] };
  const t = missionTargets(s, LUNDI);
  eq(t.walkMin, 30);
  eq(t.level, 4);
});

test('pesée une seule fois par semaine', () => {
  const s = etat();
  addEntry(s, LUNDI, 'pesee');
  eq(canAdd(s, addDays(LUNDI, 2), 'pesee'), false);
  eq(canAdd(s, addDays(LUNDI, 7), 'pesee'), true);
  eq(addEntry(s, addDays(LUNDI, 2), 'pesee'), null);
});

test('repas : 3 par jour maximum', () => {
  const s = etat();
  for (let i = 0; i < 3; i++) addEntry(s, LUNDI, 'repas');
  eq(canAdd(s, LUNDI, 'repas'), false);
});

test('niveaux : seuils 400 / 1 200 / … / 10 000', () => {
  const s = etat();
  const lv = (p) => levelInfo(s, p).level;
  eq([lv(0), lv(399), lv(400), lv(1200), lv(2500), lv(4500), lv(7000), lv(10000)], [1, 1, 2, 3, 4, 5, 6, 7]);
  eq(levelInfo(s, 800).remaining, 400);
  eq(levelInfo(s, 800).progress, 0.5);
});

test('changer le barème ne retire aucun point déjà gagné', () => {
  const s = etat();
  addEntry(s, LUNDI, 'maison');
  s.settings.bareme.maison = 5;
  addEntry(s, LUNDI, 'eau');
  eq(totalPoints(s), 25);
});

test('déroulé des séances : durée exacte à chaque niveau', () => {
  for (const type of ['step', 'maison', 'assise']) {
    for (let lvl = 1; lvl <= 7; lvl++) {
      const plan = buildPlan(type, lvl);
      eq(plan.total, seanceParams(lvl).duree * 60, `${type} niveau ${lvl}`);
      const tours = Math.max(...plan.steps.filter((x) => x.tour).map((x) => x.tour));
      if (tours < 2) throw new Error(`${type} niveau ${lvl} : moins de 2 tours`);
      eq(plan.steps.slice(0, 6).every((x) => x.phase === 'echauffement'), true);
      eq(plan.steps.slice(-6).every((x) => x.phase === 'retour'), true);
    }
  }
  eq(buildPlan('etirements').total, 600);
});

test('déroulé : rythme 30/30 au niveau 1, 40/20 au niveau 5', () => {
  const p1 = buildPlan('maison', 1).steps.find((x) => x.phase === 'effort');
  const r1 = buildPlan('maison', 1).steps.find((x) => x.phase === 'repos');
  eq([p1.duree, r1.duree], [30, 30]);
  const p5 = buildPlan('maison', 5).steps.find((x) => x.phase === 'effort');
  const r5 = buildPlan('maison', 5).steps.find((x) => x.phase === 'repos');
  eq([p5.duree, r5.duree], [40, 20]);
  eq(buildPlan('maison', 2).steps.filter((x) => x.phase === 'effort' && x.tour === 1).length, 7, '2 nouveaux exercices');
});

test('stepAt retrouve la bonne étape', () => {
  const plan = buildPlan('assise', 1);
  eq(stepAt(plan, 0), 0);
  eq(stepAt(plan, 29.9), 0);
  eq(stepAt(plan, 30), 1);
  eq(stepAt(plan, plan.total), plan.steps.length);
});

test('export puis import redonne les mêmes données', () => {
  const s = etat();
  s.profil.objectif = 'Monter les escaliers sans être essoufflée';
  addEntry(s, LUNDI, 'maison');
  const back = parseImport(exportPayload(s)).state;
  eq(back.profil.objectif, s.profil.objectif);
  eq(totalPoints(back), 20);
});

test('import : fichier invalide refusé avec un message clair', () => {
  let msg = '';
  try { parseImport('{"bonjour": 1}'); } catch (e) { msg = e.message; }
  eq(msg.includes('Pas à pas'), true);
});

test('normalize : ancienne sauvegarde sans piscine reçoit le barème par défaut', () => {
  const s = normalize({ settings: { bareme: { step: 30 } }, days: {} });
  eq(s.settings.bareme.step, 30);
  eq(s.settings.bareme.piscine, 50);
  eq(s.settings.niveaux.length, 7);
});

test('weekIndex', () => {
  const s = etat('2026-11-26');
  eq(weekIndex(s, '2026-11-26'), 1);
  eq(weekIndex(s, '2026-11-30'), 2);
  eq(weekIndex(s, '2026-11-01'), 1);
});

const ok = results.filter((r) => r.ok).length;
window.__results = { ok, total: results.length, failed: results.filter((r) => !r.ok) };
document.getElementById('out').innerHTML =
  `<h1>${ok} / ${results.length} tests réussis</h1>` +
  results.map((r) => `<p style="color:${r.ok ? '#2e7d4f' : '#b3261e'}">${r.ok ? '✓' : '✗'} ${r.name}${r.err ? ` — ${r.err}` : ''}</p>`).join('');
