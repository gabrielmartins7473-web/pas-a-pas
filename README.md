# Pas à pas – l'appli sport et santé de maman

Web app installable (PWA) pour iPhone : points, niveaux, missions de la semaine et séances guidées
avec minuteur, voix du coach et bouton « Je me sens mal ». Tout reste sur le téléphone, sans compte
ni serveur. Le cahier des charges complet est dans [CAHIER_DES_CHARGES.md](CAHIER_DES_CHARGES.md).

## Plan des fichiers

```
index.html              la page unique de l'appli
manifest.json           nom, icônes, plein écran (installation sur l'écran d'accueil)
sw.js                   service worker : l'appli marche sans connexion
.nojekyll               indique à GitHub Pages de servir les fichiers tels quels
css/app.css             tout le design (couleurs douces, textes grands, mode sombre)
icons/                  icône de l'appli (SVG + PNG pour l'iPhone)
js/main.js              démarrage, navigation, célébrations, mises à jour
js/rules.js             règles : barème, plafond sport, missions, niveaux
js/seances.js           exercices et déroulé des séances (échauffement, circuit, retour au calme)
js/player.js            lecteur de séance : minuteur géant, voix, bips, sécurité
js/store.js             enregistrement sur le téléphone, export et import JSON
js/dates.js             calcul des dates et des semaines (lundi → dimanche)
js/ui.js                petits outils : messages, fenêtres, confettis, icônes
js/charts.js            graphiques (poids, points, énergie)
js/screens/*.js         les écrans : accueil, séances, missions, progrès, réglages, info santé, bienvenue
tests/                  25 tests automatiques des règles (ouvrir tests/index.html)
```

## Mettre l'appli en ligne gratuitement (GitHub Pages)

Sans rien installer sur l'ordinateur, tout se fait depuis le site github.com :

1. Crée un compte gratuit sur [github.com](https://github.com) (ou connecte-toi).
2. En haut à droite, **+** → **New repository**. Nom : `pas-a-pas`. Laisse **Public**
   (obligatoire pour GitHub Pages gratuit ; il n'y a aucune donnée personnelle dans le code).
   Clique **Create repository**.
3. Sur la page du dépôt vide, clique **uploading an existing file**.
4. Ouvre ce dossier dans le Finder, sélectionne **tout son contenu** (`index.html`, `manifest.json`,
   `sw.js`, et les dossiers `css`, `icons`, `js`, `tests`) et glisse-le dans la page.
   Clique **Commit changes**.
5. Va dans **Settings** → **Pages**. Dans « Branch », choisis **main** et **/ (root)**, puis **Save**.
6. Attends 1 à 2 minutes : l'adresse s'affiche en haut de la page, du type
   `https://ton-pseudo.github.io/pas-a-pas/`. C'est l'adresse de l'appli.

> Le fichier `.nojekyll` commence par un point : le Finder le cache. Ce n'est pas grave s'il n'est
> pas envoyé, l'appli marche sans.

## Envoyer l'appli à maman

- **Le plus simple** : ouvre la fiche [installer.html](https://gabrielmartins7473-web.github.io/pas-a-pas/installer.html)
  sur ton ordinateur (ou imprime-la) et fais scanner le QR code avec l'appareil photo de son iPhone :
  le lien s'ouvre directement dans Safari. Le QR code seul est dans `partage/qr-pas-a-pas.png`.
- **Par SMS ou iMessage** : envoie-lui l'adresse. Évite WhatsApp, qui ouvre les liens dans son propre
  navigateur (il faut alors toucher « Ouvrir dans Safari »).
- Quand elle ouvre le lien dans Safari, l'appli lui montre d'abord un écran « Installe d'abord l'appli »
  avec les 3 gestes à faire, pour qu'elle commence directement dans l'appli installée (sur iPhone, l'appli
  installée garde ses données à part de Safari).

## Installer l'appli sur l'iPhone de maman

1. Sur son iPhone, ouvre l'adresse dans **Safari** (pas Chrome).
2. Touche le bouton **Partager** (le carré avec la flèche vers le haut).
3. Fais défiler et touche **Sur l'écran d'accueil**, puis **Ajouter**.
4. L'icône « Pas à pas » apparaît sur l'écran d'accueil : elle s'ouvre en plein écran, comme une
   vraie appli, et marche même sans réseau.
5. Au premier lancement, maman écrit son prénom et son objectif.

À régler une fois :

- **Info santé** (depuis l'accueil, en bas) : le numéro de son médecin et de son cardiologue.
- **Rappel quotidien** : dans l'appli **Rappels** de l'iPhone, crée « Ma séance Pas à pas 💛 »,
  touche ⓘ, active Date et Heure, puis **Répéter : tous les jours**.
- **Sauvegarde** : une fois par mois, Réglages → **Exporter mes données** (garder le fichier dans
  Fichiers, ou se l'envoyer par mail). En cas de souci : Réglages → **Importer**.

## Mettre à jour l'appli plus tard

1. Modifie les fichiers, puis dans `sw.js` change la ligne `const VERSION = 'pas-a-pas-v1.0.0';`
   (par exemple `v1.0.1`) : c'est ce qui dit aux téléphones de prendre la nouvelle version.
2. Sur GitHub : **Add file** → **Upload files**, glisse les fichiers modifiés, **Commit changes**.
3. Sur l'iPhone, la nouvelle version arrive toute seule la prochaine fois que l'appli est rouverte.
   Les données de maman ne bougent pas.

## Tester sur l'ordinateur

L'appli doit être servie par un petit serveur (pas en double-cliquant sur `index.html`). Sur un Mac :

```bash
ruby -run -e httpd . -p 8000
```

Puis ouvrir `http://localhost:8000`. Les tests : `http://localhost:8000/tests/`.
Pour essayer une séance en accéléré : `http://localhost:8000/?vitesse=30`.

## Choix faits là où le cahier des charges laissait une marge

- **Piscine et marche d'1 h ou plus (50 points)** : elles rapportent leurs 50 points même au-delà
  du plafond sport, mais une seule grande sortie est récompensée par jour, et après elle le plafond
  est atteint (« repose-toi »). La marche d'1 h compte pour la mission « marches ».
- **« Mes jambes me font mal »** : compté une fois par jour (toucher deux fois le même jour ne compte
  pas double). 3 jours ou plus dans la semaine → pas de hausse du plafond le lundi suivant.
- **Séance arrêtée** : points au prorata du temps fait. Pour la mission « 5 séances », une séance
  compte si au moins les 3/4 ont été faits.
- **Première semaine** commencée en cours de route : missions adaptées aux jours restants
  (ex. démarrage un jeudi → 3 séances, 2 marches, 1 pesée).
- **Les missions d'une semaine** sont fixées le lundi selon le niveau de ce jour-là (les marches
  passent à 30 min la semaine qui suit le passage au niveau 4).
- **Durée des séances** : 3 min d'échauffement + circuit + 3 min de retour au calme = exactement
  20, 25 ou 30 min selon le niveau. Le circuit est enchaîné tour après tour (au moins 2 fois)
  avec une pause eau d'1 minute entre deux tours.
- **Niveau 2** : 2 nouveaux exercices dans chaque type de séance. **Niveau 5** : 40 s d'effort /
  20 s de repos dans toutes les séances.
- **Oubli** : on peut cocher une activité jusqu'à 6 jours en arrière, et décocher une erreur.
- **En plus** : étirements guidés de 10 min, voix du coach (peut être coupée), reprise d'une séance
  si l'appli a été fermée en cours de route, mode sombre automatique.
