---
status: active
updated: 2026-12-28
---

# devops-drill

App d'apprentissage DevOps à moi, aux mécaniques type Duolingo (sans son nom, ses visuels ni sa mascotte) : leçons courtes, répétition espacée, série de jours, XP. Les cartes viennent des quiz et flashcards de mes notes (`~/projets/la-capsule-devops/files/notes/*/Quizz/` depuis le 2026-12-24 ; « coffre » plus bas désigne ce dossier). Compagnon du site de notes `devops-notes-site`.

## État (2026-12-28, soir) : objectif avril, publié
- **Cartes essentielles** (`essentielles.txt`, même syntaxe que `competences.txt`) : 257 cartes sur 1 200, dont les 68 du projet ; 15 à 31 par compétence. La leçon du jour les montre avant les autres.
- **Carte « Examen dans n jours » sur l'accueil** (`echeance.js`) : essentielles vues, leçons conseillées et faites aujourd'hui. Date réglable, 1er avril 2027 en attendant ; « Je n'ai pas d'examen » cache le tout.
- Simulation avec le vrai moteur (85 % de bonnes réponses), en suivant le rythme affiché : 257/257 avant le 1er avril.
- 2 cartes IaaS / PaaS / SaaS (`quiz/11 - AWS/Quizz/Notions de cloud.md`), notion citée par le jury et absente des cartes.
- 70 tests verts, vérifié dans Chrome headless. **Reste** : essai sur un vrai téléphone.

## État (2026-12-28) : corriger, varier, compléter, publié
- **Leçon du jour équilibrée** entre compétences (`equilibrer`, `moteur.js`). Simulation sur 60 jours, 1 leçon par jour : 11 compétences et 14 modules touchés, contre 3 compétences avant.
- **Progression protégée** (`stockage.js`) : copie de secours à chaque ouverture, restaurée si les données sont abîmées ; texte illisible gardé dans `devops-drill:illisible` ; stockage durable demandé en fin de leçon ; rappel d'export à partir de 30 cartes vues, puis tous les 14 jours.
- **Bandeau « Une nouvelle version est prête »** sur l'accueil.
- **Texte à trou** (`trous.js`) : environ 360 cartes concernées, corrigées par l'app. **Points faibles** (ratées 2 fois ou plus, pas acquises). **Entretien éclair** : 5 questions, 8 min, 3 sur le projet.
- **Modules 06 - Bases de données** (42 cartes, CP 6) et **09 - Gestion de projet & Agile** (36 cartes) dans `quiz/`, d'après mes notes. Total 1 198.
- **Recherche** dans les cartes, **objectif du jour** réglable (30, 50, 100, 150 XP, tableau de bord), **raccourcis clavier** sur PC (Espace, 1 à 4, Échap).
- En ligne : commit `fffadf0`, VERSION `bdad1ca326`, contrôlé en ligne et hors ligne.
- 64 tests verts ; vérifié dans Chrome headless (375 px, PC en sombre, clavier, données abîmées, mise à jour, hors ligne).
- **Examen en avril 2027** (jour exact pas encore connu, dit le 2026-12-28).
- **Reste** : essai sur un vrai téléphone (prévu par Alexandre).

## État (2026-12-23, fin de soirée) : questions du jury sur mon projet, publié
- **Module 14 - Mon projet** : 68 cartes sur **Hackatweet** dans `quiz/14 - Mon projet/Quizz/Hackatweet.md`, écrites depuis mes notes du coffre (`11 - AWS/Récap/Hackatweet - *.md`) et le suivi de `la-capsule-devops`. Un thème par compétence (4 à 8 cartes), plus « Présenter le projet » et « Projet professionnel » (sans CP, donc hors examen). Total 1 120 cartes.
- **Examen blanc** : au premier tour, une question sur le projet par compétence (11 sur 20), puis 9 questions de cours. Contrôlé sur 200 tirages ; les 56 cartes projet passent en 8 examens.
- Listes numérotées affichées avec leurs numéros (avant : des puces), dans toutes les cartes.
- **Reste** : compléter les 4 réponses « Projet professionnel » (des plans à remplir) ; essai sur un vrai téléphone.

## État (2026-12-23, nuit) : anglais professionnel (CP 11), publié
- **Module 13 - Anglais professionnel** : 52 cartes dans `quiz/13 - Anglais professionnel/Quizz/`, 7 thèmes. « Étude de document » prépare l'épreuve écrite de 30 min (document technique, réponses en anglais). Les 11 compétences ont maintenant des cartes ; total 1 052.
- **Bouton « Écouter »** (`parole.js`) sur les cartes CP 11 : lit l'anglais, écrit en *italique* dans ces cartes. Testé avec une voix simulée ; prononciation réelle pas entendue. Chrome sur le ThinkPad n'a pas de voix anglaise locale : pas de bouton, c'est voulu.
- 51 tests verts, vérifié dans Chrome headless (parcours, examen, hors ligne).
- **Reste** : essai sur un vrai téléphone (dont la voix) ; questions sur mon projet.

## État (2026-12-23, soir) : supervision et tableau de bord, publiés
- **Module 12 - Supervision** : 82 cartes écrites dans `quiz/12 - Supervision/Quizz/` (40 pour la CP 9, 42 pour la CP 10), faits principaux vérifiés dans les docs officielles (Prometheus, Grafana, Loki, Zabbix, livre SRE de Google). CP 9 : 52 cartes, CP 10 : 52 ; total 1 000 cartes. « Revoir le cours » ouvre la doc officielle de la section.
- **Tableau de bord** (`statistiques.js`, `vues-stats.js`, icône courbe de l'accueil) : chiffres clés, activité sur 12 semaines, révisions des 7 prochains jours, avancement par compétence.
- **Entraînement par compétence** : depuis le tableau de bord, ou depuis le bilan d'un examen (« Travailler la CP n », la plus faible).
- Saisie : `rate` accepté pour `rate()`. 48 tests verts, parcours complet vérifié dans Chrome headless (375 px, clair et sombre, hors ligne).
- **Reste** : essai sur un vrai téléphone ; CP 11 (anglais) toujours sans carte ; questions sur mon projet.

## État (2026-12-23) : V2 ludique et examen blanc RNCP, publiés
- **Fait** (commité, poussé et publié le 2026-12-23) :
  1. `competences.txt` + `extraire.py` : chaque carte reçoit un champ `cp` (918 cartes sur 10 des 11 compétences ; CP 9 : 12 cartes, CP 10 : 10, CP 11 anglais : 0).
  2. `app/js/examen.js` (sans DOM) : tirage équilibré (2 questions par CP), chrono sur l'heure de fin, notes, bilan par activité et par compétence.
  3. Habillage : Nunito, relief des boutons, icônes Phosphor (`icones.js`), mascotte terminal (`mascotte.js`).
  4. Réactions (`effets.js`) : sons Web Audio, vibrations, confettis, bouton muet (réglage `devops-drill:son`, hors export).
  5. Parcours (`parcours.js`, `ecrans.js`) : 125 étapes de 4 à 10 cartes, découpées par thème ; étape finie = cartes toutes vues, dorée = toutes acquises (7 jours ou plus). Refaire une étape sans carte due = entraînement, rien n'est enregistré.
  6. Gels de série (`moteur.js`) : 1 gagné à chaque multiple de 7 jours, 2 au plus, 1 consommé par jour manqué si le trou entier est couvert. Paliers 3/7/14/30/100/200/365.
  7. Badges (`recompenses.js`, écran Succès) : par module, exploré (100 % vues) et maîtrisé (80 % acquises) ; par compétence RNCP (80 % acquises). Gardés une fois gagnés.
  8. Bouton « retour » du téléphone géré (`history`) ; une couleur par module ; espaces insécables français (`md.js`).
  9. Écrans de l'examen (`vues-examen.js`, contrôle dans `app.js`) : départ, question, bilan par compétence, historique (50 examens au plus, champ facultatif `examens` de la progression). Examen en cours gardé dans `devops-drill:examen` : reprise possible, chrono non suspendu.
- 43 tests verts, dont `coquille.test.js` (tout fichier de `app/` doit être dans la liste hors ligne de `sw.js`). Vérifié dans Chrome headless : hors ligne, sons, confettis, navigation, gel, badge, entraînement, aucune erreur. Pas testé sur téléphone.
- **Reste** : essai sur un vrai téléphone. Idées : questions sur mon projet écrites à la main, quiz de supervision (CP 9 et 10 pauvres), CP 11 en anglais.
- Corrigé au passage : une carte ratée revenait sans fin jusqu'à être réussie ; elle revient une fois, comme décidé.
- Sur le ThinkPad, GNOME a les animations coupées (`enable-animations false`) : l'app y est donc sans animations ni confettis, c'est voulu.

## État (2026-12-22)
- En ligne : VERSION `386b4d7c9d` (publiée le 2026-12-22), 918 cartes, 5 QCM générés par IA locale et relus, vidéos « Pour aller plus loin » sur l'écran de fin d'une leçon de module (17 liens, lus dans `../devops-notes-site/liens-videos.txt`). 20 tests verts.
- Tout est commité et poussé (`main` = `origin/main`).
- Reste : tester sur un vrai téléphone (ajout à l'écran d'accueil, leçon en mode avion) ; V2 Ollama en pause (voir plus bas, commande de reprise).

## État (2026-12-21)
- Projet créé avec `nouveau-projet.sh`, branche `main`, Git local (pas de dépôt distant).
- `extraire.py` écrit (simulation par défaut, `--apply` écrit `app/cartes.json`, `--detail`). Simulation du 2026-12-21 : **918 cartes** dans 9 modules, 4 doublons écartés, 0 motif sensible.

  | Module | Cartes | QCM possibles | Saisie possible |
  |---|---|---|---|
  | 01 Terminal & scripting | 70 | 57 | 21 |
  | 02 Git | 34 | 17 | 7 |
  | 03 Python | 23 | 7 | 1 |
  | 04 Réseau | 24 | 3 | 0 |
  | 05 Backend | 24 | 20 | 6 |
  | 07 Docker | 42 | 11 | 3 |
  | 08 Kubernetes | 51 | 40 | 0 |
  | 10 CI-CD | 375 | 39 | 1 |
  | 11 AWS | 275 | 65 | 1 |

  06 Bases de données et 09 Agile n'ont pas de quiz dans le coffre (cartes ajoutées dans `quiz/` le 2026-12-28).
- **Moteur écrit (2026-12-21)**, `app/js/moteur.js` (sans DOM) et `app/js/stockage.js` ; **13 tests** `node:test` verts (`npm test`, aucune dépendance).
  - SM-2 : note 1 (« À revoir », faux), 3 (« Hésitant »), 4 (juste en QCM/saisie), 5 (« Je savais ») ; ratée → demain ; sinon 1 jour, 3 jours, puis intervalle × facilité (2,5 au départ, ≥ 1,3). Tout su : 1, 3, 8, 23, 69 jours.
  - Leçon : 10 cartes au plus, dues d'abord (la plus en retard en tête), puis jusqu'à 6 nouvelles.
  - Exercice : flashcard à la découverte, ensuite saisie > QCM > flashcard selon ce que la carte permet.
  - QCM : leurres de même nature (commande / phrase), même thème d'abord, puis même module par longueur proche, puis autres modules ; ponctuation finale retirée. Essai sur les vraies cartes : 259 QCM, tous à 4 choix ; bons en Terminal/Git, leurres encore hétérogènes en AWS/CI-CD (réponses-phrases).
  - Saisie : tolère espaces, point final, `$ `, guillemets typographiques ; casse stricte.
  - Série : +1 si dernière leçon hier, inchangée le même jour, perdue après un jour sans leçon. XP : 10 par bonne réponse, 2 par ratée, objectif 50/jour.
  - Interface (2026-12-21) : `app/index.html`, `app/css/app.css`, `app/js/app.js`, `app/js/md.js`. Accueil (série, objectif XP, « Leçon du jour » tous modules, liste des modules avec cartes à revoir / nouvelles et jauge des acquises, export/import, lien vers le site), séance (barre de progression, flashcard avec 3 boutons, QCM avec retour coloré, saisie au clavier avec « Je ne sais pas », lien « Revoir le cours » en cas d'erreur, une carte ratée revient en fin de leçon sans recompter), écran de fin (XP gagnée, % de justes, série). Mobile d'abord, mode sombre automatique, polices système (aucune requête externe).
  - `md.js` : Markdown minimal, HTML **échappé avant** mise en forme, liens http(s) seulement. 17 tests verts au total.
  - Testé dans le navigateur intégré en 375 px, clair et sombre : leçon complète Terminal (XP 52 = 5 × 10 + 2, 83 %, série 1 j, carte ratée revenue en fin), QCM aux leurres du même thème (« OS & Debian »), saisie `  $ pwd ` acceptée. Aucune erreur console. Progression de test effacée ensuite.
  - PWA (2026-12-21) : `app/manifest.webmanifest` (nom, couleurs, mode plein écran, icônes dont une « maskable »), icônes `>_` générées par `icones.py` (PNG écrit en Python stdlib, simulation par défaut), `app/sw.js` (service worker). Coquille en cache à l'installation et servie depuis le cache ; `cartes.json` servi depuis le cache puis rafraîchi en arrière-plan (nouvelles cartes à l'ouverture suivante). La `VERSION` de `sw.js` est remplacée à la publication par une empreinte du contenu (`deploy.sh`) : chaque publication qui change un fichier livre la nouvelle version aux téléphones, sans y penser.
  - Testé dans Chrome headless par le protocole DevTools (le navigateur intégré de l'app Claude bloque les service workers) : SW activé, 12 fichiers en cache, page rechargée **hors ligne** avec ses 918 cartes et une leçon lancée ; `Page.getInstallabilityErrors` vide, manifest sans erreur. Pas encore testé sur un vrai téléphone (il faut HTTPS, donc la publication).
  - Aperçu local : `cd app && python3 -m http.server 8090 --bind 127.0.0.1`.
  - Stockage : `localStorage` (`devops-drill:progression`), validation à la lecture et à l'import (un fichier abîmé ne remplace jamais une bonne progression).

## Plan V1
1. ~~Projet~~ ; ~~`extraire.py`~~ ; ~~`app/cartes.json` écrit~~.
2. ~~Moteur JS : leçons, SM-2, série de jours et XP, sauvegarde `localStorage` + export/import JSON.~~
3. ~~Interface mobile d'abord : parcours, session (flashcard / QCM / saisie), écran de fin.~~
4. ~~PWA (manifest + service worker, hors ligne)~~ ; test sur un vrai téléphone après publication (HTTPS requis).
5. ~~Publication GitHub Pages~~ (2026-12-21) : **https://alexpluch.github.io/devops-drill/**, dépôt public `AlexPluch/devops-drill` (branche `main` = code, `gh-pages` = app publiée). Vérifié en ligne dans Chrome headless : tous les fichiers en 200, service worker actif (cache `devops-drill-63a7b7442b`), page rechargée hors ligne avec ses 918 cartes, installable sans erreur. Reste : test sur un vrai téléphone (écran d'accueil, mode avion).
   Mise à jour : `bash deploy.sh` (simulation) puis `bash deploy.sh --apply`.

V2 possible : distracteurs QCM générés par Ollama puis validés, mode examen RNCP chronométré, statistiques, synchro téléphone ↔ PC.

## Décisions
- **Essentielles choisies par règles relues à la main** (2026-12-28), d'après mes notes sur l'examen (questions sur les 11 CP, « réviser le basique autant que le complexe »). Rejeté : laisser une IA noter l'importance des 1 200 cartes (invérifiable).
- **Rythme calculé jour par jour**, pas par division : les cartes vues reviennent et prennent la place des nouvelles. La dernière semaine est gardée pour réviser.
- **Trous seulement sur du code, des sigles et des noms propres** (2026-12-28) : un mot courant en gras (« perdues », « non ») se devine à la grammaire. Règles choisies en relisant 80 trous. Un trou une fois sur deux : l'autre fois reste une flashcard, plus exigeante. Exclus : anglais et projet.
- **Rejeté : exercice « remettre dans l'ordre »** : 5 cartes seulement s'y prêtent.
- **Points faibles : une carte pas encore due est revue sans être enregistrée**, sinon sa date de révision serait faussée.
- **Agile hors examen blanc**, sauf cycle DevOps et lien code/tickets (CP 8) : aucune compétence du titre ne vise l'Agile. Les cartes Jira restent dans CI-CD.
- **Quiz 06 et 09 dans `quiz/`**, pas dans `la-capsule-devops` : même raison que la supervision.
- **Mise de côté : rappels par notification** (il faut un serveur) et **synchro téléphone/PC** (il faut un compte en ligne) ; l'export/import reste le moyen de passer d'un appareil à l'autre.
- **Projet présenté au jury = Hackatweet** (2026-12-23), proposé par Claude, à confirmer : il couvre presque tout le référentiel. Rejeté : TicketHack (*Awesome Pipelines*), sans conteneurs ni serveurs ; ses cartes restent dans le module CI-CD. Si le projet de fin de batch est un autre, ajouter un fichier dans `quiz/14 - Mon projet/Quizz/`.
- **Cartes du projet publiques** : ni IP, ni identifiant de compte, ni nom d'employeur ou de client. Réponses honnêtes sur les limites (HTTP, un seul manager, pas de supervision, serveurs créés à la main).
- **Voix locales seulement** pour l'écoute (2026-12-23) : les autres envoient le texte à un service en ligne et ne marchent pas hors ligne. Rejeté : fichiers MP3 (poids).
- **Phrases à écrire en anglais en flashcard, pas en saisie** : plusieurs réponses sont justes, une comparaison stricte refuserait de bonnes phrases.
- **Quiz de supervision dans le dépôt (`quiz/`), pas dans le coffre** (2026-12-23) : le coffre garde mes notes de cours, et un module ajouté là-bas serait publié aussi sur le site de notes. Même format : on peut déplacer les fichiers dans le coffre sans perdre la progression si le nom du module (`12 - Supervision`) ne change pas.
- **Tableau de bord calculé depuis la progression existante** (XP par jour, dates de révision) : aucun nouveau champ à sauver. Rejeté : bibliothèque de graphiques (CSS suffit).
- **Examen blanc = entretien oral** (2026-12-23) : 20 questions, 30 min, réponse à voix haute puis auto-évaluation. Rejeté : QCM chronométré (l'examen réel n'a pas de QCM).
- **Effet de l'examen sur les révisions** : une carte ratée revient le lendemain ; partielle ou réussie, sa date ne bouge pas. XP et série comme une leçon. Un examen abandonné n'est pas enregistré. Score = points / 20 questions, non traitée = 0 ; pas de seuil de réussite affiché (aucun seuil officiel dans mes notes).
- **Mascotte originale** : terminal au visage `>_`, en SVG. Rien de repris de Duolingo.
- **Sons synthétisés** (Web Audio), ceux de la maquette validée. Rejeté : pack Kenney (CC0), des fichiers en plus pour un résultat non écouté.
- **Fichiers tiers copiés dans l'app** (`app/tiers/`, `app/polices/`, licences dans `app/tiers/LICENCES.txt`) : canvas-confetti (ISC), Phosphor (MIT), Nunito (OFL). Rejetés : CDN (hors ligne), Rive et Lottie (moteurs trop lourds).
- **Étapes non verrouillées** : on peut commencer où on veut (la formation avance en parallèle). Rejeté : déblocage dans l'ordre, comme Duolingo.
- **Une étape présente ses 10 cartes d'un coup** (la limite de 6 nouvelles reste pour la leçon du jour) : une étape se finit en une leçon.
- `gels` et `badges` sont des champs facultatifs de la progression : version 1 gardée, anciens exports toujours acceptés.
- **Pas de vies ni de message culpabilisant** : la motivation récompense l'apprentissage. Les animations respectent `prefers-reduced-motion`.
- **Vidéos « Pour aller plus loin »** (2026-12-22) : affichées sur l'**écran de fin** d'une leçon de module (pas pour la leçon du jour, qui mélange les modules), depuis `modules[].videos` de `cartes.json`, rempli par `extraire.py` à partir de `../devops-notes-site/liens-videos.txt`. Rejeté : icône ▶ par module sur l'accueil (accueil plus chargé sur téléphone).
- **PWA** HTML/CSS/JS sans framework (2026-12-21, V1 recommandée validée par Alexandre). Rejetés : app de bureau GTK (pas sur téléphone), paquet Anki (pas « mon » app, rien à apprendre en la construisant), React/Svelte (outillage lourd).
- **Exercices sans IA en V1** : flashcard auto-évaluée (toutes les cartes), QCM dont les mauvais choix sont des réponses d'autres cartes du même module (réponse d'une ligne, ≤ 90 caractères), saisie quand la réponse est une seule commande entre backticks. Ollama reporté en V2 (résultat imprévisible, validation à faire).
- **SM-2** pour la répétition espacée (algorithme d'Anki, simple). 2e intervalle à 3 jours au lieu de 6 (SM-2 d'origine) : la formation est en cours, mieux vaut revoir tôt.
- 6 nouvelles cartes par leçon au plus (4 donnait une première leçon trop courte).
- Moteur en modules ES sans DOM, testé par `node --test` : pas de Jest ni de dépendance npm.
- **Progression dans le navigateur** (`localStorage`) + export JSON ; rejeté : compte en ligne avec base (sécurité, coût, travail).
- **Masquage partagé** : `extraire.py` importe `../devops-notes-site/sync.py` (mêmes valeurs perso, mêmes exemples autorisés) au lieu de recopier la logique. Ne pas déplacer un des deux projets sans adapter `SYNC`.
- Sources : `*/Quizz/*.md` et `*/Récap/Quizz*.md`. Tableaux retenus seulement si l'en-tête a les colonnes exactes « Question » et « Réponse » (les tableaux d'aide-mémoire de `Questions S1` ne sont pas des questions).
- Identifiant de carte = empreinte (module + question normalisée) : la progression survit aux réextractions ; changer le texte d'une question la fait repartir de zéro.
- Une carte ratée revient **une fois** en fin de leçon, sans recompter dans SM-2 ni l'XP (on ne finit pas une leçon sur une erreur ; la note SM-2 reste celle de la première réponse).
- (Remplacé le 2026-12-23 par Nunito incluse dans l'app, 39 Ko.) Polices système plutôt qu'Inter auto-hébergée : l'app doit être légère et marcher hors ligne sans fichier de police.
- Service worker : coquille en cache avec numéro de version manuel, `cartes.json` en « stale-while-revalidate ». Rejeté : tout en réseau d'abord (l'app attendrait le réseau dans le métro) ; Workbox (dépendance et build pour 40 lignes de code).
- Icônes dessinées par script (`icones.py`, stdlib) plutôt qu'avec un outil graphique ou Pillow : reproductible, sans dépendance.
- Publication : dépôt **public** `AlexPluch/devops-drill` sur GitHub Pages (choix du 2026-12-21). Les cartes sont lisibles par tous, comme les notes déjà publiques sur le site ; la progression reste sur l'appareil. Rejeté : rester en local (sans HTTPS, ni installation ni hors-ligne sur le téléphone).
- `deploy.sh` (simulation par défaut) : extraction, `npm test`, copie de `app/` dans un dossier jetable avec VERSION = empreinte, scan final (valeurs de `sensibles.txt`, ID AWS, jetons), puis `--apply` force-push sur `gh-pages`. `main` ne contient que le code, jamais `cartes.json`. Rejeté : VERSION à la main (oubli = téléphones bloqués sur l'ancienne version). Correction du 2026-12-21 : l'empreinte ignore le champ `genere` de `cartes.json` (date d'extraction), sinon chaque publication changeait la VERSION et faisait tout retélécharger aux téléphones sans raison ; le dossier jetable est supprimé à la sortie du script (`trap`, limité au motif `devops-drill-pages.XXXXXX` créé par `mktemp`), avec l'accord d'Alexandre.
- `app/cartes.json` non versionné (contenu des notes, régénéré).
- Nom `devops-drill` (« drill » = exercice répété jusqu'au réflexe). Rejetés : `devops-flashcards`, `ops-quotidien`.

## V2 : QCM générés par IA locale (Ollama), en pause (2026-12-22)

- But : convertir en QCM les cartes à réponse moyenne (659 cartes, surtout CI-CD et AWS, seulement en flashcard en V1) et donner de meilleurs leurres aux 219 QCM existants.
- `qcm_ia.py` (stdlib, simulation par défaut) : Ollama local (`qwen2.5:7b`, sortie JSON imposée par schéma), « bonne » = réponse résumée en ≤ 90 caractères (ou la réponse telle quelle si elle est déjà courte) + 3 leurres. Vérification automatique (3 leurres distincts, ≠ bonne, longueurs ≤ 120). Cache `donnees/qcm-ia.json` (non versionné) avec empreinte question + réponse + modèle + version de consigne ; `--max N`, `--revoir N`, `--oublier ID`, `donnees/rejetes.txt`.
- `extraire.py` fusionne le cache : champ `qcm` sur la carte, type `qcm` ajouté. Le moteur utilise ces choix ; les leurres « classiques » ne viennent que des réponses courtes. Après un QCM généré, l'app affiche toujours la note complète et « QCM généré par IA locale : la note fait foi ». Ponctuation finale retirée de tous les choix (un point sur la seule bonne réponse la trahissait, vu à l'essai). 20 tests verts.
- 1er lot (30 cartes, modules 01-02) : 28 QCM gardés, 2 refusés par la vérification (choix en double, bonne réponse trop longue). 45 à 105 s par carte (une carte a « duré » 7 h : le portable s'est mis en veille pendant le lot). Reste : 850 cartes, environ 14 h.
- **Qualité à l'échantillon (6 QCM relus)** : formes bonnes, mais certains leurres sont **vrais** d'après la note (« Git ne peut pas résoudre tous les conflits », « pour augmenter la sécurité globale ») et un résumé est approximatif (CPU vs GPU). À traiter avant le grand lot.

### Décisions V2
- `qwen2.5:7b` plutôt que `qwen2.5:3b` : le 3b est 2× plus rapide mais a inventé une bonne réponse fausse sur 5 essais (RDS : « équilibrage de charge, optimisation des requêtes », que la note met justement à la charge de l'utilisateur). Rejeté aussi : `glm-4.7-flash` (19 Go, trop pour la mémoire libre, processeur seul).
- Génération hors ligne, une fois, dans un cache ; jamais dans l'app (le téléphone et GitHub Pages n'ont pas accès à Ollama).
- Rejeté : générer des questions entières (risque d'erreurs bien plus grand) ; réservé à une discussion à part.

### Essais de qualité (2026-12-22)
- **Consigne v2 + contre-vérification** (2e appel à température 0, « chaque leurre est-il clairement faux ? », en cas de doute non) : 6 cartes en 40 min, 5 refusées. Trop lent (4 appels par carte refusée) et invérifiable faute de journal. Lot arrêté.
- **Consigne v3** (« un enseignant accepterait-il ce choix ? ») + journal `donnees/refus.jsonl`, sur 5 cartes à réponse longue : la vérification attrape un résumé faux (CPU/GPU) mais laisse passer un leurre vrai (HDD/SSD) ; les leurres deviennent caricaturaux (« Git ne comprend pas l'anglais ») ; une bonne réponse incomplète (2 opérateurs sur 4). 3 à 4 min par carte, soit environ 50 h pour 878 cartes.
- **Décision : QCM courts seulement** (`RESUMER = False`). L'IA ne fait que les leurres des 219 cartes à réponse courte ; la bonne réponse reste celle de la note. Les 659 cartes longues restent en flashcard. Rejeté : tout faire en plusieurs nuits (≈ 50 h, qualité moyenne, relecture lourde) ; modèle plus gros (téléchargement, 2× plus lent) ; en rester à la V1 (leurres des QCM courts améliorables à faible risque).
- **Test sur 8 QCM courts** (2 essais, contre-vérification) : 7 gardés, 1 refusé. 5 bons (`fetch first`, MFA, `return`, Vercel, EBS), 2 défauts passés à travers la vérification : leurre vrai pour `map()` (« crée un nouveau tableau… »), leurre défendable pour Kubernetes (« API server », qui fait partie du control plane). 262 s par carte en moyenne, soit ≈ 16 h pour 219 cartes (≈ 8 h sans contre-vérification).

### Pause (2026-12-22)
- **Génération mise en pause par Alexandre** : trop de temps et de ressources machine (≈ 8 h sans vérification, ≈ 16 h avec, processeur seul) pour le gain. Le code reste en place et sert tel quel.
- État : 5 QCM générés relus et gardés (`return`, `fetch first`, MFA, EBS, Vercel) ; 2 écartés dans `donnees/rejetes.txt` (`map()`, Kubernetes) ; les 28 QCM à résumé du 1er lot ne sont plus utilisés (`RESUMER = False`). Les 214 autres QCM courts gardent les leurres de la V1.
- Pour reprendre : `systemd-inhibit --what=sleep:idle nice -n 10 python3 qcm_ia.py --apply --sans-verif --max 219` (une nuit, capot ouvert, sur secteur), puis `python3 qcm_ia.py --revoir 219`, écarter les mauvais dans `donnees/rejetes.txt`, et `bash deploy.sh`. Piste : un fichier de relecture plus confortable que `--revoir`.
- `donnees/` n'est pas versionné : le cache et `rejetes.txt` n'existent que sur le ThinkPad.
