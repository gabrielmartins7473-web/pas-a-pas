// Écran Réglages : objectif, barème, niveaux et récompenses, voix, sauvegarde.

import { BAREME_LABELS, DEFAULT_BAREME, DEFAULT_LEVELS, CAP } from '../rules.js';
import { exportPayload, parseImport, save } from '../store.js';
import { todayKey, daysBetween, formatDayMonth } from '../dates.js';
import { esc, fmt, ICONS, toast, sheet, isIOS, isStandalone } from '../ui.js';

export const title = 'Réglages – Pas à pas';
export const VERSION = '1.1.1';

export function render(app) {
  const s = app.state;
  const lastExport = s.lastExport;
  const age = lastExport ? daysBetween(lastExport, todayKey()) : null;

  return `
  <header class="screen-head">
    <h1>Réglages</h1>
    <p>Tout est enregistré sur ce téléphone, rien n’est envoyé ailleurs.</p>
  </header>

  <section class="card">
    <h2 class="card-title">Moi</h2>
    <label class="field"><span>Mon prénom</span>
      <input type="text" maxlength="30" autocomplete="given-name" data-change="prenom" value="${esc(s.profil.prenom)}" placeholder="ex. Maman">
    </label>
    <label class="field"><span>Mon objectif</span>
      <textarea rows="2" maxlength="160" data-change="objectif" placeholder="ex. Monter les escaliers sans être essoufflée">${esc(s.profil.objectif)}</textarea>
    </label>
  </section>

  <section class="card">
    <h2 class="card-title">Sauvegarde</h2>
    <p class="${age === null || age > 30 ? 'warn-txt' : 'muted'}">${lastExport
      ? `Dernière sauvegarde : ${age === 0 ? 'aujourd’hui' : `il y a ${age} jour${age > 1 ? 's' : ''}`}.${age > 30 ? ' Pense à en refaire une !' : ''}`
      : 'Aucune sauvegarde pour l’instant. Safari peut parfois effacer les données d’un site : une sauvegarde par mois, c’est plus sûr.'}</p>
    <div class="btn-row">
      <button type="button" class="btn btn-primary" data-action="exporter">${ICONS.telecharger}<span>Exporter mes données</span></button>
      <button type="button" class="btn btn-secondary" data-action="importer">${ICONS.importer}<span>Importer</span></button>
    </div>
    <input type="file" id="import-file" accept="application/json,.json" hidden data-change="fichier">
    <p class="muted small">L’export crée un fichier que tu peux garder dans « Fichiers », t’envoyer par mail ou par message.</p>
  </section>

  <section class="card">
    <h2 class="card-title">Pendant les séances</h2>
    <label class="switch-row">
      <span><b>Voix du coach</b><small>Annonce chaque exercice à voix haute</small></span>
      <input type="checkbox" class="switch" data-change="voix" ${s.settings.voix !== false ? 'checked' : ''}>
    </label>
    <label class="switch-row">
      <span><b>Petits bips</b><small>Au changement d’exercice et 3, 2, 1</small></span>
      <input type="checkbox" class="switch" data-change="sons" ${s.settings.sons !== false ? 'checked' : ''}>
    </label>
  </section>

  <button type="button" class="link-card" data-action="go" data-to="sante">
    <span aria-hidden="true">❤️</span><span><b>Info santé et numéros utiles</b><small>Le 15, ton médecin, ton cardiologue</small></span>${ICONS.droite}
  </button>

  <section class="card">
    <h2 class="card-title">Barème des points</h2>
    <p class="muted small">Les points déjà gagnés ne changent jamais : un nouveau barème compte pour les prochaines activités.</p>
    <div class="bareme">
      ${BAREME_LABELS.map(([k, label]) => `
        <label class="bareme-row"><span>${esc(label)}</span>
          <input type="number" inputmode="numeric" min="0" max="500" step="1" data-change="bareme" data-key="${k}" value="${s.settings.bareme[k]}">
        </label>`).join('')}
    </div>
    <p class="muted small">Plafond sport : ${CAP.start} points par jour la première semaine, +${CAP.step} chaque lundi jusqu’à ${CAP.max} (sauf si « Mes jambes me font mal » a été touché 3 jours ou plus dans la semaine).</p>
    <button type="button" class="btn btn-link" data-action="resetBareme">Remettre le barème d’origine</button>
  </section>

  <section class="card">
    <h2 class="card-title">Niveaux et récompenses</h2>
    <div class="niveaux-edit">
      ${s.settings.niveaux.map((l, i) => `
        <fieldset class="niveau-edit">
          <legend>Niveau ${i + 1}</legend>
          <label class="field"><span>Nom</span><input type="text" maxlength="30" data-change="niveau" data-i="${i}" data-key="nom" value="${esc(l.nom)}"></label>
          ${i > 0 ? `<label class="field"><span>Points à atteindre</span><input type="number" inputmode="numeric" min="1" step="50" data-change="niveau" data-i="${i}" data-key="seuil" value="${l.seuil}"></label>` : ''}
          <label class="field"><span>Récompense</span><input type="text" maxlength="80" data-change="niveau" data-i="${i}" data-key="recompense" value="${esc(l.recompense)}" placeholder="${i === 0 ? 'Aucune au départ' : ''}"></label>
          <p class="muted small">Débloque : ${esc(l.debloque)}</p>
        </fieldset>`).join('')}
    </div>
    <button type="button" class="btn btn-link" data-action="resetNiveaux">Remettre les niveaux d’origine</button>
  </section>

  <section class="card soft-card">
    <h2 class="card-title">Un rappel chaque jour</h2>
    <p>Ouvre l’appli <b>Rappels</b> de l’iPhone, crée un rappel « Ma séance Pas à pas 💛 », touche ⓘ, active <b>Date</b> et <b>Heure</b>, puis choisis <b>Répéter : tous les jours</b>.</p>
  </section>

  ${isIOS() && !isStandalone() ? `
  <section class="card soft-card">
    <h2 class="card-title">Installer sur l’écran d’accueil</h2>
    <p>Dans Safari, touche <b>Partager</b> ${ICONS.partager}, puis <b>« Sur l’écran d’accueil »</b>, puis <b>Ajouter</b>.</p>
  </section>` : ''}

  <p class="about">Pas à pas · version ${VERSION}<br>Fait avec amour, pour toi 💛</p>`;
}

/* ---------- Export / import ---------- */

async function exporter(app) {
  const txt = exportPayload(app.state);
  const name = `pas-a-pas-sauvegarde-${todayKey()}.json`;
  let shared = false;
  try {
    const file = new File([txt], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Sauvegarde Pas à pas' });
      shared = true;
    }
  } catch (e) {
    if (e?.name === 'AbortError') return; // annulé par l'utilisateur
  }
  if (!shared) {
    const blob = new Blob([txt], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
  }
  app.commit((s) => { s.lastExport = todayKey(); });
  toast('Sauvegarde créée ✓');
}

export const actions = {
  exporter(el, app) { exporter(app); },
  importer() { document.getElementById('import-file').click(); },
  resetBareme(el, app) {
    sheet({
      title: 'Remettre le barème d’origine ?',
      html: '<p>Les points déjà gagnés ne changent pas.</p>',
      actions: [
        { label: 'Oui, remettre', kind: 'primary', onClick: () => { app.commit((s) => { s.settings.bareme = { ...DEFAULT_BAREME }; }); toast('Barème d’origine remis ✓'); } },
        { label: 'Annuler', kind: 'link' },
      ],
    });
  },
  resetNiveaux(el, app) {
    sheet({
      title: 'Remettre les niveaux d’origine ?',
      html: '<p>Noms, seuils et récompenses reviennent à ceux du départ.</p>',
      actions: [
        { label: 'Oui, remettre', kind: 'primary', onClick: () => { app.commit((s) => { s.settings.niveaux = DEFAULT_LEVELS.map((l) => ({ ...l })); }); toast('Niveaux d’origine remis ✓'); } },
        { label: 'Annuler', kind: 'link' },
      ],
    });
  },
};

export const changes = {
  prenom(el, app) { app.commit((s) => { s.profil.prenom = el.value.trim(); }, { silent: true }); toast('Enregistré ✓'); },
  objectif(el, app) { app.commit((s) => { s.profil.objectif = el.value.trim(); }, { silent: true }); toast('Objectif enregistré ✓'); },
  voix(el, app) { app.commit((s) => { s.settings.voix = el.checked; }, { silent: true }); },
  sons(el, app) { app.commit((s) => { s.settings.sons = el.checked; }, { silent: true }); },
  bareme(el, app) {
    const v = Math.round(Number(el.value));
    if (!Number.isFinite(v) || v < 0 || v > 500) {
      toast('Choisis un nombre entre 0 et 500.', { tone: 'warn' });
      el.value = app.state.settings.bareme[el.dataset.key];
      return;
    }
    app.commit((s) => { s.settings.bareme[el.dataset.key] = v; }, { silent: true });
    toast('Barème enregistré ✓');
  },
  niveau(el, app) {
    const i = Number(el.dataset.i);
    const key = el.dataset.key;
    if (key === 'seuil') {
      const v = Math.round(Number(el.value));
      const lv = app.state.settings.niveaux;
      const prev = lv[i - 1]?.seuil ?? -1;
      const next = lv[i + 1]?.seuil ?? Infinity;
      if (!Number.isFinite(v) || v <= prev || v >= next) {
        toast(`Choisis un nombre entre ${fmt(prev + 1)} et ${next === Infinity ? '…' : fmt(next - 1)} : les seuils vont en augmentant.`, { tone: 'warn', duration: 4000 });
        el.value = lv[i].seuil;
        return;
      }
      app.commit((s) => { s.settings.niveaux[i].seuil = v; }, { silent: true });
    } else {
      const v = el.value.trim();
      if (key === 'nom' && !v) { el.value = app.state.settings.niveaux[i].nom; return; }
      app.commit((s) => { s.settings.niveaux[i][key] = v; }, { silent: true });
    }
    toast('Enregistré ✓');
  },
  async fichier(el, app) {
    const f = el.files?.[0];
    el.value = '';
    if (!f) return;
    try {
      const { state, exportedAt } = parseImport(await f.text());
      const when = exportedAt ? ` du ${formatDayMonth(exportedAt.slice(0, 10))}` : '';
      sheet({
        icon: '📥',
        title: `Importer la sauvegarde${when} ?`,
        html: '<p>Les données actuelles de ce téléphone seront remplacées par celles du fichier.</p>',
        actions: [
          { label: 'Oui, importer', kind: 'primary', onClick: () => {
            app.state = state;
            save(app.state);
            app.ui.day = todayKey();
            app.rerender();
            toast('Données importées ✓');
          } },
          { label: 'Annuler', kind: 'link' },
        ],
      });
    } catch (e) {
      toast(e.message || 'Ce fichier ne peut pas être importé.', { tone: 'warn', duration: 4500 });
    }
  },
};
