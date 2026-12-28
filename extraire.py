#!/usr/bin/env python3
"""extraire.py : transforme les quiz et flashcards des notes de formation en app/cartes.json.

Usage :
  python3 extraire.py            simulation (par défaut) : rapport, rien n'est écrit
  python3 extraire.py --apply    écrit app/cartes.json
  python3 extraire.py --detail   ajoute des exemples de cartes et la liste des rejets

Sources : les notes des dossiers « NN - Module/Quizz/ » et les notes « Quizz*.md » de Récap/,
dans ../la-capsule-devops/files/notes (SOURCE de sync.py) puis dans quiz/ (quiz écrits pour
l'app, sans cours correspondant dans les notes).
Une ligne « Source : https://… » sous un titre remplace le lien du cours pour la section.
Formats reconnus :
  1. flashcard (plugin Spaced Repetition) : lignes de question, une ligne « ? », lignes de
     réponse ; la carte s'arrête à la première ligne vide hors bloc de code ;
  2. question numérotée « **N.** … » suivie d'un callout replié « > [!success]- Réponse » ;
  3. tableau dont l'en-tête a une colonne « Question » et une colonne « Réponse ».
Sécurité : le masquage et le scan viennent de ../devops-notes-site/sync.py (même règles que
le site). Une carte où il reste un motif sensible après masquage est écartée.
Compétence RNCP d'une carte (champ « cp », pour le mode examen) : règles de competences.txt.
Carte à voir en premier (champ « essentielle ») : règles de essentielles.txt.
Identifiant d'une carte : empreinte de son module et de sa question, stable d'une extraction
à l'autre, pour que la progression enregistrée dans l'app survive aux mises à jour.
"""
import argparse
import hashlib
import importlib.util
import json
import re
import sys
from datetime import datetime
from pathlib import Path

ICI = Path(__file__).resolve().parent
SORTIE = ICI / "app" / "cartes.json"
SYNC = ICI.parent / "devops-notes-site" / "sync.py"
QUIZ = ICI / "quiz"
SITE = "https://alexpluch.github.io/devops-notes-site/"
COMPETENCES = ICI / "competences.txt"
ESSENTIELLES = ICI / "essentielles.txt"


def charger_sync():
    if not SYNC.exists():
        sys.exit(f"Introuvable : {SYNC} (le masquage vient du projet devops-notes-site)")
    spec = importlib.util.spec_from_file_location("sync", SYNC)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


sync = charger_sync()


def charger_qcm_ia():
    """Module qcm_ia.py voisin (chargé par son chemin : python3 -I n'ajoute pas le dossier du script)."""
    spec = importlib.util.spec_from_file_location("qcm_ia", ICI / "qcm_ia.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def ajouter_qcm_ia(cartes):
    """Ajoute à chaque carte le QCM généré par qcm_ia.py, s'il est à jour (même empreinte) et
    non écarté. Retourne (nombre ajouté, nombre périmé)."""
    ia = charger_qcm_ia()
    cache, exclues = ia.lire_json(ia.CACHE, {}), ia.rejetes()
    ajoutes = perimes = 0
    for c in cartes:
        q = cache.get(c["id"])
        if not q or c["id"] in exclues or not ia.eligible(c):
            continue
        if q.get("empreinte") != ia.empreinte(c):
            perimes += 1
            continue
        c["qcm"] = {"bonne": q["bonne"], "leurres": q["leurres"], "ia": q["modele"]}
        if "qcm" not in c["types"]:
            c["types"].append("qcm")
        ajoutes += 1
    return ajoutes, perimes


def charger_competences(chemin=COMPETENCES):
    """Lit competences.txt. Retourne (compétences, règles) ; arrêt si une ligne est invalide :
    une règle ignorée en silence fausserait les scores de l'examen."""
    competences, regles = {}, []
    for n, ligne in enumerate(chemin.read_text(encoding="utf-8").splitlines(), 1):
        if not ligne.strip() or ligne.startswith("#"):
            continue
        champs = [c.strip() for c in ligne.split(" | ")]
        try:
            if champs[0] == "CP":
                _, num, at, nom = champs
                competences[int(num)] = {"cp": int(num), "at": int(at), "nom": nom}
                continue
            module, motif, cp = champs
            sur_question = motif.startswith("q:")
            texte = motif.removeprefix("q:")
            regles.append({"ligne": n, "module": module, "sur_question": sur_question,
                           "motif": None if texte == "*" else re.compile(texte, re.I),
                           "cp": int(cp), "cartes": 0})
        except (ValueError, re.error) as e:
            sys.exit(f"{chemin.name}:{n} : ligne invalide ({e})")
    for r in regles:
        if r["cp"] not in competences:
            sys.exit(f"{chemin.name}:{r['ligne']} : compétence {r['cp']} non déclarée")
    return competences, regles


def charger_essentielles(chemin=ESSENTIELLES):
    """Lit essentielles.txt : règles « module | motif », sans numéro de compétence."""
    regles = []
    for n, ligne in enumerate(chemin.read_text(encoding="utf-8").splitlines(), 1):
        if not ligne.strip() or ligne.startswith("#"):
            continue
        try:
            module, motif = [c.strip() for c in ligne.split(" | ")]
            texte = motif.removeprefix("q:")
            regles.append({"ligne": n, "module": module, "sur_question": motif.startswith("q:"),
                           "motif": None if texte == "*" else re.compile(texte, re.I), "cartes": 0})
        except (ValueError, re.error) as e:
            sys.exit(f"{chemin.name}:{n} : ligne invalide ({e})")
    return regles


def premiere_regle(carte, regles):
    """Première règle du module de la carte qui correspond, sinon None."""
    contexte = f"{carte['source'].rsplit('/', 1)[-1]} > {carte['theme'] or ''}"
    for r in regles:
        if r["module"] != carte["module"]:
            continue
        cible = carte["question"] if r["sur_question"] else contexte
        if r["motif"] is None or r["motif"].search(cible):
            r["cartes"] += 1
            return r
    return None


SOURCE = sync.SOURCE

TITRE = re.compile(r"^(#{1,6})\s+(.*?)\s*$")
QUESTION_NUM = re.compile(r"^\*\*\d+\.\*\*\s*(.+)$")
CALLOUT_REPONSE = re.compile(r"^>\s*\[!success\]-?\s*Réponse", re.I)
WIKILIEN = re.compile(r"!?\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]")
CODE_SEUL = re.compile(r"^`([^`]+)`\s*[.;]?$")
LIGNE_SOURCE = re.compile(r"^Source : (https://\S+)\s*$")
EMOJI_DEBUT = re.compile(r"^[^\w`*(\[«\"'<]+\s*")


def nettoyer(texte):
    """Wikilinks → texte, espaces en trop retirés. Le Markdown (gras, code) est gardé."""
    texte = WIKILIEN.sub(lambda m: m.group(2) or Path(m.group(1)).stem, texte)
    return "\n".join(l.rstrip() for l in texte.strip().splitlines()).strip()


def slug_module(module):
    """Même slug que Quartz : « 01 - Terminal & scripting » → « 01---terminal--and--scripting »."""
    return module.replace("&", "-and-").replace(" ", "-").lower()


def sources():
    """Renvoie [(dossier racine, note)] : les notes de formation d'abord, puis quiz/."""
    return [(racine, n) for racine in (SOURCE, QUIZ)
            for n in sorted(racine.glob("*/Quizz/*.md")) + sorted(racine.glob("*/Récap/Quizz*.md"))
            if not n.parts[-3].startswith("00")]


def liens_sources(lignes):
    """Lien « Source : » en vigueur à chaque ligne (None : lien du module sur le site)."""
    liens, lien = [], None
    for l in lignes:
        if TITRE.match(l):
            lien = None
        m = LIGNE_SOURCE.match(l)
        if m:
            lien = m.group(1)
        liens.append(lien)
    return liens


def flashcards(lignes):
    """Format 1. Renvoie [(n° de ligne, thème, question, réponse)]."""
    cartes, theme = [], None
    i = 0
    while i < len(lignes):
        m = TITRE.match(lignes[i])
        if m:
            theme = m.group(2)
        if lignes[i].strip() == "?":
            # question : lignes non vides juste au-dessus
            j = i - 1
            while j >= 0 and lignes[j].strip() and not TITRE.match(lignes[j]):
                j -= 1
            question = "\n".join(lignes[j + 1:i])
            # réponse : jusqu'à la première ligne vide hors bloc de code
            k, code, rep = i + 1, False, []
            while k < len(lignes) and (code or lignes[k].strip()):
                if lignes[k].strip().startswith("```"):
                    code = not code
                rep.append(lignes[k])
                k += 1
            cartes.append((i + 1, theme, question, "\n".join(rep)))
            i = k
            continue
        i += 1
    return cartes


def questions_repliees(lignes):
    """Format 2 : « **N.** question » puis « > [!success]- Réponse » et ses lignes « > »."""
    cartes, theme = [], None
    for i, ligne in enumerate(lignes):
        m = TITRE.match(ligne)
        if m:
            theme = m.group(2)
        q = QUESTION_NUM.match(ligne)
        if q and i + 1 < len(lignes) and CALLOUT_REPONSE.match(lignes[i + 1]):
            rep, k = [], i + 2
            while k < len(lignes) and lignes[k].startswith(">"):
                rep.append(lignes[k][1:].lstrip())
                k += 1
            cartes.append((i + 1, theme, q.group(1), "\n".join(rep)))
    return cartes


def tableaux(lignes):
    """Format 3 : tableau avec colonnes « Question » et « Réponse » (noms exacts)."""
    cartes, theme, i = [], None, 0
    cellules = lambda l: [c.strip() for c in l.strip().strip("|").split("|")]
    while i < len(lignes):
        m = TITRE.match(lignes[i])
        if m:
            theme = m.group(2)
        l = lignes[i]
        if l.lstrip().startswith("|") and i + 1 < len(lignes) and re.match(r"^\s*\|[\s:|-]+\|\s*$", lignes[i + 1]):
            entete = [c.lower() for c in cellules(l)]
            if "question" in entete and "réponse" in entete:
                iq, ir = entete.index("question"), entete.index("réponse")
                k = i + 2
                while k < len(lignes) and lignes[k].lstrip().startswith("|"):
                    c = cellules(lignes[k])
                    if len(c) > max(iq, ir):
                        cartes.append((k + 1, theme, c[iq], c[ir]))
                    k += 1
                i = k
                continue
        i += 1
    return cartes


def types_de(reponse):
    """Exercices possibles : flashcard toujours ; saisie si la réponse est une seule commande
    entre backticks ; qcm si la réponse est courte (une ligne, au plus 90 caractères)."""
    types = ["flashcard"]
    une_ligne = "\n" not in reponse
    if une_ligne and CODE_SEUL.match(reponse):
        types.append("saisie")
    if une_ligne and len(reponse) <= 90:
        types.append("qcm")
    return types


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--apply", action="store_true", help="écrire app/cartes.json")
    ap.add_argument("--detail", action="store_true", help="exemples et rejets")
    args = ap.parse_args()

    sensibles = sync.valeurs_sensibles()
    exemples = sync.exemples_autorises()
    cartes, rejets, vus = [], [], {}
    par_fichier, masques = {}, 0

    for racine, note in sources():
        rel = note.relative_to(racine)
        module = rel.parts[0]
        brut = note.read_text(encoding="utf-8", errors="replace")
        texte, nb = sync.masquer_texte(sync.FRONTMATTER.sub("", brut), sensibles)
        masques += nb
        lignes = texte.splitlines()
        liens = liens_sources(lignes)
        trouvees = ([("flashcard", *c) for c in flashcards(lignes)]
                    + [("repliee", *c) for c in questions_repliees(lignes)]
                    + [("tableau", *c) for c in tableaux(lignes)])
        par_fichier[rel] = {"flashcard": 0, "repliee": 0, "tableau": 0}
        for fmt, ligne, theme, question, reponse in trouvees:
            question, reponse = nettoyer(question), nettoyer(reponse)
            ou = f"{rel}:{ligne}"
            if not question or not reponse:
                rejets.append((ou, "question ou réponse vide"))
                continue
            bloq, _ = sync.scanner(f"{question}\n{reponse}", sensibles, exemples)
            if bloq:
                rejets.append((ou, f"motif sensible ({bloq[0][0]})"))
                continue
            cle = re.sub(r"\W+", " ", question.lower()).strip()
            ident = hashlib.sha1(f"{module}|{cle}".encode()).hexdigest()[:10]
            if ident in vus:
                rejets.append((ou, f"doublon de {vus[ident]}"))
                continue
            vus[ident] = ou
            par_fichier[rel][fmt] += 1
            cartes.append({
                "id": ident,
                "module": module,
                "theme": EMOJI_DEBUT.sub("", theme or "").strip() or None,
                "source": rel.with_suffix("").as_posix(),
                "question": question,
                "reponse": reponse,
                "types": types_de(reponse),
                "cours": liens[ligne - 1] or SITE + slug_module(module) + "/",
            })

    qcm_ia, qcm_perimes = ajouter_qcm_ia(cartes)

    competences, regles = charger_competences()
    for c in cartes:
        c["cp"] = (premiere_regle(c, regles) or {"cp": None})["cp"]
    regles_ess = charger_essentielles()
    for c in cartes:
        if premiere_regle(c, regles_ess):
            c["essentielle"] = True

    modules = {}
    for c in cartes:
        m = modules.setdefault(c["module"], {"id": c["module"], "nom": c["module"].partition(" - ")[2],
                                             "cartes": 0, "qcm": 0, "saisie": 0})
        m["cartes"] += 1
        m["qcm"] += "qcm" in c["types"]
        m["saisie"] += "saisie" in c["types"]
    # vidéos « pour aller plus loin » : titres et liens seulement, depuis ../devops-notes-site/liens-videos.txt
    videos = sync.charger_liens_videos()
    for m in modules.values():
        m["videos"] = [{"titre": t, "url": u} for t, u in videos.get(m["id"], [])]

    print(f"Sources : {SOURCE} et {QUIZ}")
    print(f"Masquage : règles de {SYNC}, {len(sensibles)} valeurs personnelles, {masques} remplacements\n")
    print("== Par fichier (flashcard / repliée / tableau)")
    for rel, n in par_fichier.items():
        total = sum(n.values())
        print(f"  {total:4}  {n['flashcard']:4} {n['repliee']:3} {n['tableau']:3}  {rel}")
    print(f"\n== Par module : {len(cartes)} cartes")
    print("  cartes  qcm  saisie  module")
    for m in sorted(modules.values(), key=lambda m: m["id"]):
        print(f"  {m['cartes']:6} {m['qcm']:4} {m['saisie']:7}  {m['id']}")
    print("\n== Par compétence RNCP (competences.txt)")
    for cp, comp in sorted(competences.items()):
        miennes = [c for c in cartes if c["cp"] == cp]
        print(f"  {len(miennes):6}  dont {sum('essentielle' in c for c in miennes):3} essentielles  AT{comp['at']} CP{cp:<2} {comp['nom']}")
        if args.detail:
            for c in miennes[::max(1, len(miennes) // 5)][:5]:
                print(f"            {c['module'][:2]} · {' '.join(c['question'].split())[:90]}")
    sans_cp = [c for c in cartes if c["cp"] is None]
    if sans_cp:
        print(f"  {len(sans_cp):6}  sans compétence (exclues de l'examen) : "
              + ", ".join(sorted({c["module"] for c in sans_cp})))
    for r in regles:
        if not r["cartes"]:
            print(f"  Attention : {COMPETENCES.name}:{r['ligne']} ne correspond à aucune carte")
    print(f"\n== Cartes essentielles : {sum('essentielle' in c for c in cartes)} ({ESSENTIELLES.name})")
    for r in regles_ess:
        if not r["cartes"]:
            print(f"  Attention : {ESSENTIELLES.name}:{r['ligne']} ne correspond à aucune carte")
    print(f"\n== Vidéos pour aller plus loin : {sum(len(m['videos']) for m in modules.values())} liens"
          f" sur {sum(1 for m in modules.values() if m['videos'])} modules (liens-videos.txt du site)")
    print(f"\n== QCM générés par IA locale (qcm_ia.py) : {qcm_ia} ajoutés"
          + (f", {qcm_perimes} périmés (carte modifiée, à refaire)" if qcm_perimes else ""))
    print(f"\n== Rejets : {len(rejets)}")
    raisons = {}
    for ou, r in rejets:
        raisons.setdefault(r.split(" (")[0].split(" de ")[0], []).append((ou, r))
    for r, liste in raisons.items():
        print(f"  {r} : {len(liste)}")
        if args.detail:
            for ou, rr in liste:
                print(f"      {ou}  {rr}")
    if args.detail:
        print("\n== Exemples")
        for t in ("saisie", "qcm", "flashcard"):
            # un exemple dont le type le plus « riche » est t
            riche = lambda c: "saisie" if "saisie" in c["types"] else ("qcm" if "qcm" in c["types"] else "flashcard")
            ex = next((c for c in cartes if riche(c) == t), None)
            if ex:
                print(f"  [{t}] {ex['module']} · {ex['theme']}\n    Q : {ex['question'][:110]}\n    R : {ex['reponse'][:110]}")

    if not args.apply:
        print("\n(simulation : rien n'a été écrit ; relancer avec --apply)")
        return
    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    donnees = {
        "genere": datetime.now().isoformat(timespec="seconds"),
        "modules": sorted(modules.values(), key=lambda m: m["id"]),
        "competences": [competences[k] for k in sorted(competences)],
        "cartes": cartes,
    }
    SORTIE.write_text(json.dumps(donnees, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\nÉcrit : {SORTIE} ({len(cartes)} cartes, {SORTIE.stat().st_size // 1024} Ko)")


if __name__ == "__main__":
    main()
