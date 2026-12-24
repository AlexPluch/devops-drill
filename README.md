# DevOps Drill

App d'entraînement DevOps en leçons courtes, à partir des quiz et flashcards de mes notes de
formation (La Capsule). Mécaniques classiques des apps d'apprentissage : leçon du jour, série de
jours, objectif d'XP, répétition espacée (SM-2).

**App : https://alexpluch.github.io/devops-drill/** (installable sur téléphone, marche hors ligne)
· Les cours : https://alexpluch.github.io/devops-notes-site/

## Fonctionnement

- `extraire.py` (Python stdlib) lit les quiz de mes notes de formation (3 formats : flashcards,
  questions repliées, tableaux), masque les valeurs personnelles et écrit `app/cartes.json`.
- `app/` : HTML, CSS et JavaScript sans framework ni build.
  - `js/moteur.js` : SM-2, composition des leçons, QCM, saisie de commandes, série, XP.
  - `js/stockage.js` : progression dans le navigateur (`localStorage`), export/import JSON.
  - `sw.js` : service worker, l'app marche sans réseau.
- Exercices : flashcard (auto-évaluation), QCM à 4 choix, saisie d'une commande.
- La progression ne quitte jamais l'appareil.

## Commandes

```bash
python3 extraire.py            # simulation : rapport par module
python3 extraire.py --apply    # écrit app/cartes.json
npm test                       # tests du moteur (node:test, sans dépendance)
cd app && python3 -m http.server 8090 --bind 127.0.0.1   # aperçu local
bash deploy.sh                 # simulation de publication (extraction, tests, scan)
bash deploy.sh --apply         # publie sur la branche gh-pages
```
