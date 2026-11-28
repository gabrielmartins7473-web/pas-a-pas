// Écran Info santé : numéros utiles (qu'elle remplit elle-même) et signes d'alerte.

import { esc, ICONS, toast } from '../ui.js';

export const title = 'Info santé – Pas à pas';

const telHref = (t) => `tel:${String(t).replace(/[^\d+]/g, '')}`;

const CONTACTS = [
  ['medecin', 'Mon médecin', 'Dr …'],
  ['cardiologue', 'Mon cardiologue', 'Dr …'],
  ['autre', 'Autre (kiné, proche…)', 'ex. Mon kiné'],
];

export function render(app) {
  const c = app.state.contacts;
  return `
  <button type="button" class="back" data-action="go" data-to="accueil">${ICONS.retour}<span>Accueil</span></button>
  <header class="screen-head">
    <h1>Info santé</h1>
    <p>La sécurité passe avant les points.</p>
  </header>

  <section class="card urgence-card">
    <h2 class="card-title">En cas d’urgence</h2>
    <p>Douleur dans la poitrine, essoufflement anormal, vertiges ou palpitations : arrête-toi, assieds-toi et appelle le 15.</p>
    <a class="btn btn-big btn-danger" href="tel:15">${ICONS.phone}<span>Appeler le 15 (SAMU)</span></a>
    <a class="btn btn-secondary" href="tel:112">${ICONS.phone}<span>Appeler le 112</span></a>
  </section>

  <section class="card">
    <h2 class="card-title">Mes numéros</h2>
    ${CONTACTS.map(([k, label, ph]) => `
      <fieldset class="contact">
        <legend>${label}</legend>
        <div class="contact-fields">
          <label class="field"><span>Nom</span><input type="text" maxlength="40" data-change="contact" data-k="${k}" data-f="nom" value="${esc(c[k].nom)}" placeholder="${esc(ph)}"></label>
          <label class="field"><span>Téléphone</span><input type="tel" inputmode="tel" maxlength="20" data-change="contact" data-k="${k}" data-f="tel" value="${esc(c[k].tel)}" placeholder="06 12 34 56 78"></label>
        </div>
        ${c[k].tel ? `<a class="btn btn-secondary btn-call" href="${esc(telHref(c[k].tel))}">${ICONS.phone}<span>Appeler ${esc(c[k].nom || label.toLowerCase())}</span></a>` : ''}
      </fieldset>`).join('')}
  </section>

  <section class="card soft-card">
    <h2 class="card-title">Pendant l’effort</h2>
    <ul class="check-list">
      <li>Tu dois pouvoir parler pendant l’effort.</li>
      <li>Si une douleur est vive, arrête-toi.</li>
      <li>Bois un peu d’eau avant, pendant et après.</li>
      <li>Toujours une chaise ou un mur à portée de main.</li>
    </ul>
  </section>

  <section class="card soft-card">
    <h2 class="card-title">À demander à ton médecin ou ton kiné</h2>
    <ul class="check-list">
      <li>D’où viennent les douleurs aux jambes.</li>
      <li>Si les montées de step te conviennent (elles chargent les genoux).</li>
      <li>Quel poids viser, si tu veux en fixer un.</li>
    </ul>
  </section>`;
}

export const changes = {
  contact(el, app) {
    app.commit((s) => { s.contacts[el.dataset.k][el.dataset.f] = el.value.trim(); });
    toast('Enregistré ✓');
  },
};
