# Cahier des charges – Appli sport et santé pour maman

27 nov. 2026

## Objectif et contraintes santé

Une appli iPhone, pour ma mère uniquement, qui l'aide à perdre du poids grâce à un système de points,
de niveaux et de missions. Elle doit donner envie de revenir chaque jour, sans culpabiliser ni pousser à forcer.

- Son médecin l'autorise au sport, mais elle débute et a mal aux jambes : l'intensité doit rester basse
  au début et monter progressivement.
- Problèmes d'hormones : le poids peut stagner certaines semaines même si elle fait tout bien. L'appli
  récompense donc les actions, jamais le chiffre sur la balance.
- Ton de l'appli : encourageant, jamais de punition, jamais de message culpabilisant. Un jour raté ne
  fait perdre aucun point.

## Choix technique pour iPhone

Web app installable (PWA) : une seule page HTML/CSS/JavaScript, hébergée gratuitement (GitHub Pages ou
Netlify), que ma mère ajoute à son écran d'accueil depuis Safari (bouton Partager, puis « Sur l'écran
d'accueil »). Elle s'ouvre alors en plein écran comme une vraie appli.

- Pourquoi pas une appli iPhone native : il faudrait un Mac avec Xcode, et sans compte développeur Apple
  payant (environ 99 par an), l'appli installée cesse de marcher au bout de 7 jours.
- Données : stockées sur son téléphone (localStorage ou IndexedDB), pas de compte ni de serveur.
- Sauvegarde : un bouton « Exporter mes données » (fichier JSON) et « Importer », car Safari peut parfois
  effacer les données d'un site.
- Rappels : pas de notifications dans la version 1 (elles demandent un serveur). En attendant, utiliser
  l'appli Rappels de l'iPhone pour une alarme quotidienne.

## Barème de points

Chaque activité cochée rapporte des points. Les activités « sport » sont soumises au plafond quotidien,
les habitudes ne le sont pas.

| Activité | Points | Catégorie |
|---|---|---|
| Séance step de 20 min | 25 | Sport |
| Séance maison de 20 min | 20 | Sport |
| Séance assise « jambes douloureuses » de 20 min | 20 | Sport |
| Marche de 20 min | 15 | Sport |
| Étirements de 10 min | 10 | Sport |
| **Sortie piscine** *(ajout)* | **50** | Grande sortie |
| **Marche d'1 h ou plus** *(ajout)* | **50** | Grande sortie |
| Journée sans soda ni grignotage | 10 | Habitude |
| Pesée de la semaine faite | 10 | Habitude |
| Repas équilibré (moitié légumes, un quart protéines, un quart féculents) | 5 par repas | Habitude |
| 1,5 L d'eau | 5 | Habitude |

Exemple : séance maison + marche + 2 repas équilibrés + eau = 20 + 15 + 10 + 5 = 50 points dans la journée.

- Les points de pesée récompensent le fait de se peser, quel que soit le résultat.
- Le barème doit être modifiable dans un écran de réglages, pour pouvoir l'ajuster après quelques semaines.

## Plafond sport qui augmente chaque semaine

Le plafond de points sport par jour commence à 40 et monte de 5 chaque lundi, jusqu'à un maximum de 90
(atteint la semaine 11). Formule : plafond = 40 + 5 × (semaine − 1), limité à 90.

- Au-delà du plafond, l'activité peut être cochée mais ne rapporte plus de points, avec le message
  « Objectif du jour atteint, repose-toi ! ». Pourquoi : éviter qu'elle enchaîne 3 séances pour monter
  de niveau plus vite et se blesse.
- Si elle a appuyé sur « Mes jambes me font mal » 3 fois ou plus dans la semaine, le plafond n'augmente
  pas le lundi suivant, avec le message « On garde le même rythme cette semaine, ton corps a besoin de
  récupérer. » Pourquoi : la progression suit son corps, pas seulement le calendrier.
- L'écran d'accueil affiche le plafond du jour sous forme de barre de progression (ex. 25 / 45 points sport).

## Missions de la semaine

Chaque semaine (du lundi au dimanche), trois missions simples s'affichent avec leur progression. Si les
trois sont faites, elle gagne un bonus de 50 points.

- [ ] 5 séances de sport maison de 20 min (step, maison ou assise)
- [ ] 3 marches de 20 min
- [ ] 1 pesée

- 5 séances et pas 7 : 2 jours de repos par semaine, important quand on débute avec des douleurs aux jambes.
- Mission ratée : seul le bonus est perdu, aucun point n'est retiré. Message : « Pas grave, nouvelle
  semaine, nouvelles missions. »
- Les missions grandissent avec les niveaux : par exemple, à partir du niveau 4, les marches passent à 30 min.

## Niveaux et récompenses

Les points s'additionnent pour monter de niveau. Chaque niveau débloque des séances un peu plus exigeantes
et une vraie récompense. Au début, elle gagne environ 350 à 400 points par semaine.

| Niveau | Nom | Points cumulés | Ce qui se débloque | Récompense (modifiable) |
|---|---|---|---|---|
| 1 | Départ | 0 | Séances douces de 20 min, step bas, rythme lent | – |
| 2 | Premiers pas | 400 | 2 nouveaux exercices | Une sortie au choix |
| 3 | En route | 1 200 | Séances de 25 min | Un resto |
| 4 | Régulière | 2 500 | Marches de 30 min dans les missions | Une tenue de sport |
| 5 | Solide | 4 500 | Rythme un peu plus soutenu sur le step | Un ciné ou un spectacle |
| 6 | Battante | 7 000 | Séances de 30 min | Une journée détente |
| 7 | Inarrêtable | 10 000 | Objectif atteint | Une grosse récompense choisie avec elle |

- Objectif personnel : au premier lancement, elle écrit son objectif (ex. « monter les escaliers sans
  être essoufflée », ou un poids fixé avec son médecin). Il s'affiche en haut de l'écran d'accueil.
- Passage de niveau : une animation de félicitations et l'affichage de la récompense gagnée.
- Noms, seuils et récompenses modifiables dans les réglages.

## Séances maison et step

Trois types de séances guidées de 20 min, sans saut : Step, Maison (sans matériel) et Assise (jambes
douloureuses). Chaque séance suit le même déroulé : 3 min d'échauffement, un circuit, 3 min de retour au calme.

- Rythme niveau 1 : 30 s d'effort, 30 s de repos. Il passe à 40 s / 20 s au niveau 5.
- Écran pendant la séance : nom de l'exercice, une phrase d'explication, minuteur géant, exercice suivant,
  boutons Pause et « J'arrête ».
- Step : hauteur basse (10 à 15 cm) au début, toujours avec une chaise ou un mur à portée de main.

| Séance | Exercices du circuit (répété 2 fois) |
|---|---|
| Step | Montées de step lentes en se tenant au mur · Step touch (toucher le step avec un pied puis l'autre) · Pompes inclinées mains sur le step · Pont fessier allongée, pieds sur le step · Marche sur place |
| Maison | Marche sur place en levant les genoux · Squats sur chaise (s'asseoir et se relever) · Pompes contre le mur · Élévations des bras · Pas chassés sur le côté |
| Assise | Relevés de jambes assise · Moulinets des bras · Rotations du buste · Serrer un coussin entre les genoux · Pointes et talons des pieds |

- Bouton « Mes jambes me font mal aujourd'hui » sur l'écran d'accueil : il propose directement la séance
  Assise, qui rapporte les mêmes points. Pourquoi : elle ne saute pas la séance et ne force pas non plus.
- À vérifier avec son médecin ou un kiné : la cause de ses douleurs aux jambes, et si les montées de step
  lui conviennent (elles chargent les genoux).

## Sécurité

La sécurité passe avant les points : l'appli ne doit jamais pousser à continuer quand quelque chose ne va pas.

- Bouton « Je me sens mal » visible pendant toute la séance. Il arrête le minuteur et affiche : « Arrête-toi
  et assieds-toi. Si tu as une douleur dans la poitrine, un essoufflement anormal, des vertiges ou des
  palpitations, appelle le 15. » avec un bouton qui lance l'appel (lien tel:15).
- Rappel au début de chaque séance : « Tu dois pouvoir parler pendant l'effort. Si une douleur est vive,
  arrête-toi. »
- Une séance arrêtée garde ses points au prorata du temps fait. Pourquoi : elle ne doit jamais être tentée
  de continuer juste pour les points.
- Écran « Info santé » : numéros utiles (15, son médecin, son cardiologue) qu'elle remplit elle-même.

## Écrans de l'appli

Cinq écrans, avec une barre de navigation en bas. Style : textes grands, gros boutons, couleurs douces et
chaleureuses, tout en français.

1. Accueil : son objectif, son niveau et la barre vers le niveau suivant, la barre du plafond sport du jour,
   les activités du jour à cocher, le bouton « Mes jambes me font mal aujourd'hui ».
2. Séances : choix entre Step, Maison et Assise, puis la séance guidée avec minuteur.
3. Missions : les 3 missions de la semaine avec leur progression et le bonus.
4. Progrès : poids de chaque semaine en courbe, tour de taille une fois par mois, note quotidienne
   d'énergie de 1 à 5, niveaux et récompenses obtenus.
5. Réglages : barème, récompenses, objectif, numéros utiles, export et import des données.

## Ajouts demandés

- Sport « sortie piscine » : 50 points.
- Marche de plus d'1 h : 50 points.

Comment ils sont appliqués : voir la section « Choix faits » du [README](README.md).
