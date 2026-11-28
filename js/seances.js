// Séances guidées : exercices et construction du déroulé minute par minute.
// Toujours sans saut. Déroulé : 3 min d'échauffement, un circuit, 3 min de retour au calme.

import { seanceParams } from './rules.js';

const ECHAUFFEMENT_DEBOUT = [
  { nom: 'Marche sur place tranquille', explication: 'Marche doucement sur place en balançant les bras.' },
  { nom: 'Cercles des épaules', explication: 'Fais rouler tes épaules vers l’arrière, lentement.' },
  { nom: 'Cercles des bras', explication: 'Bras tendus sur les côtés, dessine de petits cercles.' },
  { nom: 'Rotations du buste', explication: 'Mains sur les hanches, tourne doucement le buste à droite puis à gauche.' },
  { nom: 'Genoux levés doux', explication: 'Tenue à une chaise, lève un genou puis l’autre, sans forcer.' },
  { nom: 'Marche sur place active', explication: 'Marche un peu plus vite, en respirant bien.' },
];

const RETOUR_DEBOUT = [
  { nom: 'Marche lente', explication: 'Ralentis le pas et laisse ta respiration se calmer.' },
  { nom: 'Grande respiration', explication: 'Inspire en levant les bras, expire en les redescendant.' },
  { nom: 'Étirement des mollets', explication: 'Mains au mur, une jambe tendue derrière, talon au sol. Change de jambe à mi-temps.' },
  { nom: 'Étirement des cuisses', explication: 'Assise au bord de la chaise, jambe tendue, penche-toi doucement en avant. Change à mi-temps.' },
  { nom: 'Étirement des épaules', explication: 'Ramène un bras tendu contre ta poitrine. Change de bras à mi-temps.' },
  { nom: 'Respiration calme', explication: 'Assise, ferme les yeux et respire lentement. Bravo !' },
];

const ECHAUFFEMENT_ASSIS = [
  { nom: 'Marche assise', explication: 'Assise, lève les genoux l’un après l’autre comme si tu marchais.' },
  { nom: 'Cercles des épaules', explication: 'Fais rouler tes épaules vers l’arrière, lentement.' },
  { nom: 'Poignets et chevilles', explication: 'Fais tourner doucement tes poignets et tes chevilles.' },
  { nom: 'Rotations du buste', explication: 'Assise bien droite, tourne doucement le buste à droite puis à gauche.' },
  { nom: 'Bras vers le ciel', explication: 'Lève les bras vers le plafond puis redescends-les doucement.' },
  { nom: 'Marche assise active', explication: 'Lève les genoux un peu plus vite en balançant les bras.' },
];

const RETOUR_ASSIS = [
  { nom: 'Grande respiration', explication: 'Inspire en levant les bras, expire en les redescendant.' },
  { nom: 'Étirement du dos', explication: 'Penche-toi doucement en avant, bras relâchés vers le sol.' },
  { nom: 'Étirement des épaules', explication: 'Ramène un bras tendu contre ta poitrine. Change de bras à mi-temps.' },
  { nom: 'Étirement de la nuque', explication: 'Penche doucement la tête vers une épaule, puis vers l’autre.' },
  { nom: 'Cercles des pieds', explication: 'Tends une jambe et dessine des cercles avec le pied. Change à mi-temps.' },
  { nom: 'Respiration calme', explication: 'Ferme les yeux et respire lentement. Bravo !' },
];

export const SEANCES = {
  step: {
    type: 'step',
    nom: 'Step',
    icon: '👟',
    resume: 'Montées douces sur le step, toujours avec un appui.',
    conseils: [
      'Step bas : 10 à 15 cm de hauteur.',
      'Toujours une chaise ou un mur à portée de main.',
      'Pose tout le pied sur le step, monte et descends lentement.',
    ],
    echauffement: ECHAUFFEMENT_DEBOUT,
    retour: RETOUR_DEBOUT,
    circuit: [
      { nom: 'Montées de step lentes', explication: 'Monte sur le step un pied après l’autre, puis redescends, en te tenant au mur.' },
      { nom: 'Step touch', explication: 'Touche le step avec un pied puis avec l’autre, sans monter dessus.' },
      { nom: 'Pompes inclinées', explication: 'Mains sur le step (ou sur une table si c’est plus confortable), plie doucement les bras.' },
      { nom: 'Pont fessier', explication: 'Allongée sur le dos, pieds sur le step, soulève doucement les fesses puis redescends.' },
      { nom: 'Marche sur place', explication: 'Marche tranquillement sur place pour souffler un peu.' },
    ],
    nouveaux: [
      { nom: 'Montées de côté', explication: 'Debout à côté du step, monte de côté puis redescends, main au mur.' },
      { nom: 'Pointes de pieds', explication: 'Tenue au mur, monte doucement sur la pointe des pieds puis redescends.' },
    ],
  },
  maison: {
    type: 'maison',
    nom: 'Maison',
    icon: '🏠',
    resume: 'Sans matériel, juste une chaise et un mur.',
    conseils: [
      'Une chaise stable, posée contre un mur.',
      'De l’espace autour de toi, et de l’eau à portée.',
    ],
    echauffement: ECHAUFFEMENT_DEBOUT,
    retour: RETOUR_DEBOUT,
    circuit: [
      { nom: 'Marche genoux levés', explication: 'Marche sur place en levant les genoux, à ton rythme.' },
      { nom: 'Squats sur chaise', explication: 'Assieds-toi sur la chaise puis relève-toi, en poussant sur tes talons.' },
      { nom: 'Pompes contre le mur', explication: 'Mains au mur, plie les bras pour approcher le buste, puis repousse.' },
      { nom: 'Élévations des bras', explication: 'Lève les bras devant toi jusqu’aux épaules, puis redescends lentement.' },
      { nom: 'Pas chassés', explication: 'Fais deux pas sur le côté puis reviens, sans sauter.' },
    ],
    nouveaux: [
      { nom: 'Pointes de pieds', explication: 'Tenue à la chaise, monte sur la pointe des pieds puis redescends.' },
      { nom: 'Jambe sur le côté', explication: 'Tenue à la chaise, écarte une jambe sur le côté, puis l’autre, lentement.' },
    ],
  },
  assise: {
    type: 'assise',
    nom: 'Assise',
    sousTitre: 'jambes douloureuses',
    icon: '🪑',
    resume: 'Tout se fait sur une chaise. Mêmes points, zéro pression sur les jambes.',
    conseils: [
      'Une chaise stable, sans roulettes.',
      'Assise bien droite, les pieds à plat.',
      'Un coussin à portée de main.',
    ],
    echauffement: ECHAUFFEMENT_ASSIS,
    retour: RETOUR_ASSIS,
    circuit: [
      { nom: 'Relevés de jambes', explication: 'Assise bien droite, tends une jambe devant toi puis repose-la, en alternant.' },
      { nom: 'Moulinets des bras', explication: 'Bras sur les côtés, fais de grands cercles lents.' },
      { nom: 'Rotations du buste', explication: 'Mains croisées sur la poitrine, tourne le buste à droite puis à gauche.' },
      { nom: 'Serrer un coussin', explication: 'Coussin entre les genoux, serre 3 secondes puis relâche.' },
      { nom: 'Pointes et talons', explication: 'Lève les pointes des pieds, puis les talons, en alternant.' },
    ],
    nouveaux: [
      { nom: 'Jambe tendue tenue', explication: 'Tends une jambe et garde-la 3 secondes avant de la reposer. Alterne.' },
      { nom: 'Boxe douce', explication: 'Donne des petits coups de poing lents devant toi, en alternant.' },
    ],
  },
};

// Étirements guidés de 10 minutes (10 × 1 min, on change de côté à mi-temps).
export const ETIREMENTS = {
  type: 'etirements',
  nom: 'Étirements',
  icon: '🧘‍♀️',
  resume: '10 minutes tout en douceur, debout ou assise.',
  conseils: ['On étire sans jamais forcer : une légère tension, jamais de douleur.'],
  exercices: [
    { nom: 'Grande respiration', explication: 'Inspire en levant les bras, expire en les redescendant doucement.' },
    { nom: 'Nuque', explication: 'Penche doucement la tête vers une épaule, puis vers l’autre.' },
    { nom: 'Épaules', explication: 'Ramène un bras tendu contre ta poitrine. Change de bras à mi-temps.' },
    { nom: 'Côtés du corps', explication: 'Un bras au-dessus de la tête, penche-toi doucement sur le côté. Change à mi-temps.' },
    { nom: 'Dos rond, dos droit', explication: 'Assise, arrondis le dos en expirant, redresse-toi en inspirant.' },
    { nom: 'Rotation du buste', explication: 'Assise, tourne doucement le buste en t’aidant du dossier. Change à mi-temps.' },
    { nom: 'Arrière des cuisses', explication: 'Assise au bord de la chaise, jambe tendue, penche-toi en avant. Change à mi-temps.' },
    { nom: 'Mollets', explication: 'Mains au mur, une jambe tendue derrière, talon au sol. Change à mi-temps.' },
    { nom: 'Chevilles', explication: 'Assise, tends une jambe et dessine des cercles avec le pied. Change à mi-temps.' },
    { nom: 'Détente', explication: 'Ferme les yeux, relâche les épaules et respire lentement.' },
  ],
};

export const SEANCE_TYPES = ['step', 'maison', 'assise'];

export function seanceInfo(type) {
  return type === 'etirements' ? ETIREMENTS : SEANCES[type];
}

export function circuitFor(type, level) {
  const s = SEANCES[type];
  return seanceParams(level).nouveaux ? [...s.circuit, ...s.nouveaux] : [...s.circuit];
}

/**
 * Déroulé complet d'une séance pour un niveau donné.
 * La partie centrale dure (durée − 6) minutes, découpée en créneaux effort + repos
 * (1 min). Le circuit est enchaîné tour après tour (au moins 2 fois), avec une
 * pause eau d'1 minute entre deux tours.
 */
export function buildPlan(type, level = 1) {
  if (type === 'etirements') {
    const steps = ETIREMENTS.exercices.map((ex, i) => ({
      phase: 'etirement', ...ex, duree: 60, numero: i + 1, sur: ETIREMENTS.exercices.length,
    }));
    return finish({ type, level, duree: 10, steps });
  }
  const s = SEANCES[type];
  if (!s) throw new Error(`Séance inconnue : ${type}`);
  const p = seanceParams(level);
  const circuit = circuitFor(type, level);
  const steps = [];

  s.echauffement.forEach((ex, i) => steps.push({ phase: 'echauffement', ...ex, duree: 30, numero: i + 1, sur: s.echauffement.length }));

  const slots = Math.round(((p.duree - 6) * 60) / (p.effort + p.repos));
  let used = 0;
  let tour = 1;
  let i = 0;
  while (used < slots) {
    if (i === circuit.length) {
      steps.push({ phase: 'eau', nom: 'Pause eau', explication: 'Bois quelques gorgées et respire. On repart pour un tour.', duree: p.effort + p.repos, tour });
      used++;
      tour++;
      i = 0;
      continue;
    }
    steps.push({ phase: 'effort', ...circuit[i], duree: p.effort, tour, numero: i + 1, sur: circuit.length });
    steps.push({ phase: 'repos', nom: 'Repos', explication: 'Respire calmement. Tu dois pouvoir parler.', duree: p.repos, tour });
    used++;
    i++;
  }

  s.retour.forEach((ex, j) => steps.push({ phase: 'retour', ...ex, duree: 30, numero: j + 1, sur: s.retour.length }));
  return finish({ type, level, duree: p.duree, params: p, steps });
}

function finish(plan) {
  let t = 0;
  for (const st of plan.steps) {
    st.start = t;
    t += st.duree;
  }
  plan.total = t;
  return plan;
}

/** Trouve l'étape en cours à un instant donné (en secondes depuis le début). */
export function stepAt(plan, sec) {
  for (let i = 0; i < plan.steps.length; i++) {
    const st = plan.steps[i];
    if (sec < st.start + st.duree) return i;
  }
  return plan.steps.length;
}

/** Prochaine étape « intéressante » (on saute les repos pour annoncer l'exercice suivant). */
export function nextExercise(plan, i) {
  for (let j = i + 1; j < plan.steps.length; j++) {
    if (plan.steps[j].phase !== 'repos') return plan.steps[j];
  }
  return null;
}
