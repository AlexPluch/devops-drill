---
status: active
updated: 2026-12-21
---

# devops-drill

App d'apprentissage DevOps à moi, aux mécaniques type Duolingo (sans son nom, ses visuels ni sa mascotte) : leçons courtes, répétition espacée, série de jours, XP. Les cartes viennent des quiz et flashcards de mon coffre Obsidian (`Formation La Capsule DevOps/*/Quizz/`). Compagnon du site de notes `devops-notes-site`.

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

  06 Bases de données et 09 Agile n'ont pas de quiz dans le coffre.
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
- Polices système plutôt qu'Inter auto-hébergée : l'app doit être légère et marcher hors ligne sans fichier de police.
- Service worker : coquille en cache avec numéro de version manuel, `cartes.json` en « stale-while-revalidate ». Rejeté : tout en réseau d'abord (l'app attendrait le réseau dans le métro) ; Workbox (dépendance et build pour 40 lignes de code).
- Icônes dessinées par script (`icones.py`, stdlib) plutôt qu'avec un outil graphique ou Pillow : reproductible, sans dépendance.
- Publication : dépôt **public** `AlexPluch/devops-drill` sur GitHub Pages (choix du 2026-12-21). Les cartes sont lisibles par tous, comme les notes déjà publiques sur le site ; la progression reste sur l'appareil. Rejeté : rester en local (sans HTTPS, ni installation ni hors-ligne sur le téléphone).
- `deploy.sh` (simulation par défaut) : extraction, `npm test`, copie de `app/` dans un dossier jetable avec VERSION = empreinte, scan final (valeurs de `sensibles.txt`, ID AWS, jetons), puis `--apply` force-push sur `gh-pages`. `main` ne contient que le code, jamais `cartes.json`. Rejeté : VERSION à la main (oubli = téléphones bloqués sur l'ancienne version). Correction du 2026-12-21 : l'empreinte ignore le champ `genere` de `cartes.json` (date d'extraction), sinon chaque publication changeait la VERSION et faisait tout retélécharger aux téléphones sans raison ; le dossier jetable est supprimé à la sortie du script (`trap`, limité au motif `devops-drill-pages.XXXXXX` créé par `mktemp`), avec l'accord d'Alexandre.
- `app/cartes.json` non versionné (contenu des notes, régénéré).
- Nom `devops-drill` (« drill » = exercice répété jusqu'au réflexe). Rejetés : `devops-flashcards`, `ops-quotidien`.
