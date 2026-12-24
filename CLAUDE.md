# devops-drill

PWA d'apprentissage DevOps (répétition espacée) à partir des quiz de `../la-capsule-devops/files/notes/`. Suivi : `About.md`.

## Commandes
- `python3 -I extraire.py` : simulation de l'extraction des cartes (`--detail` : exemples et rejets)
- `python3 -I extraire.py --apply` : écrit `app/cartes.json`
- `cd app && python3 -m http.server 8090 --bind 127.0.0.1` : aperçu sur http://localhost:8090
- `bash deploy.sh` : simulation de publication ; `--apply` pousse sur `gh-pages` (après accord)
- `npm test` (= `node --test tests/*.test.js`) : tests du moteur, sans dépendance

## Règles
- Tout ce qui est publié est dans `app/` (HTML, CSS, JS sans framework, aucune étape de build).
- Le masquage vient de `../devops-notes-site/sync.py` : ne pas recopier cette logique ici.
- Quiz sans cours dans les notes : `quiz/NN - Module/Quizz/*.md`, même format que les notes, avec une ligne « Source : https://… » par section.
- L'`id` d'une carte est une empreinte de sa question : ne jamais changer son calcul sans migrer la progression.

## Interdits
- Jamais de secret dans un fichier (variables d'environnement). Ne pas lire les fichiers `.env*`.
- Ne pas versionner `app/cartes.json` (contenu des notes).
- Pas de service tiers (analytics, CDN) sans accord : l'app doit marcher hors ligne.
