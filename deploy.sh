#!/usr/bin/env bash
# deploy.sh : publie l'app sur GitHub Pages (branche gh-pages de AlexPluch/devops-drill).
#
# Usage :
#   bash deploy.sh            simulation (par défaut) : extraction, tests, scan, aucun push
#   bash deploy.sh --apply    idem, puis pousse l'app sur la branche gh-pages (force)
#
# Étapes :
#   1. python3 extraire.py --apply : cartes des notes de formation, masquées, vers app/cartes.json
#      (une carte où il reste un motif sensible est écartée, jamais publiée)
#   2. npm test : le moteur et le rendu doivent passer
#   3. copie de app/ dans un dossier jetable (supprimé à la fin) ; VERSION de sw.js remplacée
#      par une empreinte du contenu (hors date d'extraction) : une nouvelle version n'est livrée
#      aux téléphones que si quelque chose a vraiment changé
#   4. scan final de la copie : valeurs de ~/.config/devops-notes-site/sensibles.txt,
#      ID de compte AWS, clés et jetons. Un seul résultat arrête tout.
#   5. (--apply) commit de la copie + .nojekyll, push --force sur gh-pages.
#      L'historique de gh-pages n'est pas gardé : c'est un artefact.
set -euo pipefail

ICI="$(cd "$(dirname "$0")" && pwd)"
DEPOT="https://github.com/AlexPluch/devops-drill.git"
SENSIBLES="$HOME/.config/devops-notes-site/sensibles.txt"
APPLY=0
for a in "$@"; do
  case "$a" in
    --apply) APPLY=1 ;;
    -h|--help) sed -n '2,17p' "$0"; exit 0 ;;
    *) echo "Option inconnue : $a" >&2; exit 2 ;;
  esac
done
cd "$ICI"

echo "== 1. Extraction des cartes"
python3 -I extraire.py --apply | grep -E '^Masquage|^== Rejets|^  [a-z]|cartes' | grep -v '^    ' || true
[[ -s app/cartes.json ]] || { echo "ARRÊT : app/cartes.json absent." >&2; exit 1; }

echo "== 2. Tests"
npm test --silent 2>&1 | grep -E '^ℹ (tests|pass|fail)'
npm test --silent >/dev/null 2>&1 || { echo "ARRÊT : des tests échouent (npm test)." >&2; exit 1; }

echo "== 3. Copie et version du service worker"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/devops-drill-pages.XXXXXX")"
# Le dossier jetable est supprimé à la sortie du script (réussite, arrêt ou erreur).
# Garde-fou : on ne supprime que ce que mktemp vient de créer ici.
nettoyer() { [[ "$TMP" == */devops-drill-pages.?????? && -d "$TMP" ]] && rm -rf -- "$TMP"; }
trap nettoyer EXIT
cp -a app/. "$TMP/"
# Empreinte du contenu : tous les fichiers sauf sw.js, et cartes.json sans son champ « genere »
# (date d'extraction) : sans changement réel, la VERSION reste la même d'une publication à l'autre.
VERSION="$(cd "$TMP" && {
  find . -type f ! -name sw.js ! -name cartes.json -print0 | sort -z | xargs -0 sha1sum
  python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); d.pop("genere",None); print(json.dumps(d,sort_keys=True,ensure_ascii=False))' cartes.json | sha1sum
} | sha1sum | cut -c1-10)"
sed -i "s/^const VERSION = \".*\";/const VERSION = \"$VERSION\";/" "$TMP/sw.js"
grep -q "const VERSION = \"$VERSION\";" "$TMP/sw.js" || { echo "ARRÊT : VERSION non remplacée dans sw.js." >&2; exit 1; }
touch "$TMP/.nojekyll"
echo "  VERSION = $VERSION ($(find "$TMP" -type f | wc -l) fichiers, $(du -sh "$TMP" | cut -f1))"

echo "== 4. Scan final"
ALERTES=0
if [[ -f "$SENSIBLES" ]]; then
  while IFS= read -r v; do
    [[ -z "$v" || "$v" == \#* ]] && continue
    if grep -rqlF -- "$v" "$TMP"; then
      echo "  valeur personnelle trouvée (${v:0:2}…) dans : $(grep -rlF -- "$v" "$TMP" | head -3 | tr '\n' ' ')"
      ALERTES=$((ALERTES + 1))
    fi
  done < "$SENSIBLES"
else
  echo "  ARRÊT : $SENSIBLES absent, impossible de vérifier." >&2
  exit 1
fi
MOTIFS='(^|[^[:alnum:].])[0-9]{12}([^[:alnum:].]|$)|AKIA[0-9A-Z]{16}|glpat-|ghp_|github_pat_|BEGIN [A-Z ]*PRIVATE KEY'
while IFS= read -r f; do
  [[ -z "$f" ]] && continue
  if grep -oE "$MOTIFS" "$f" | grep -vqE '(111111111111|222222222222|123456789012)'; then
    echo "  motif sensible dans : $f"
    ALERTES=$((ALERTES + 1))
  fi
done <<< "$(grep -rlE --include='*.html' --include='*.json' --include='*.js' "$MOTIFS" "$TMP" || true)"
if (( ALERTES > 0 )); then
  echo "ARRÊT : $ALERTES alerte(s), rien n'est publié." >&2
  exit 1
fi
echo "  aucune alerte"

if (( ! APPLY )); then
  echo
  echo "(simulation : rien n'a été poussé ; relancer avec --apply pour publier sur gh-pages)"
  exit 0
fi

echo "== 5. Publication sur gh-pages"
git -C "$TMP" init -q -b gh-pages
git -C "$TMP" add -A
git -C "$TMP" -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" \
  commit -q -m "app: build du $(date '+%Y-%m-%d %H:%M') depuis $(git rev-parse --short HEAD)"
git -C "$TMP" push -q --force "$DEPOT" gh-pages
echo "Publié (dossier temporaire supprimé)."
echo "App : https://alexpluch.github.io/devops-drill/ (1 à 2 minutes de délai)"
