#!/usr/bin/env python3
"""qcm_ia.py : fabrique des QCM avec un modèle local (Ollama) à partir de app/cartes.json.

Pour chaque carte, le modèle propose :
  - « bonne » : la réponse de la note résumée en une phrase courte (les cartes dont la réponse
    tient déjà sur une ligne gardent leur réponse telle quelle) ;
  - « leurres » : 3 réponses fausses mais plausibles.
Tout reste sur la machine : Ollama tourne en local (http://localhost:11434).

Usage :
  python3 qcm_ia.py                  simulation : combien de cartes restent à faire, durée estimée
  python3 qcm_ia.py --apply --max 30 génère un lot de 30 cartes (reprend là où il s'était arrêté)
  python3 qcm_ia.py --revoir 10      affiche 10 QCM générés, pour les relire
  python3 qcm_ia.py --oublier ID...  retire ces cartes du cache (elles seront refaites)

Fichiers (non versionnés, ils contiennent le texte des notes) :
  donnees/qcm-ia.json  cache : un QCM par carte, avec l'empreinte de la carte ; une carte dont
                       la question ou la réponse change dans Obsidian est refaite.
  donnees/rejetes.txt  identifiants de cartes à écarter (un par ligne, « # » pour commenter) :
                       leur QCM généré n'est pas utilisé dans l'app.
Chaque résultat est vérifié deux fois : par le script (3 leurres distincts, différents de la
bonne réponse, longueurs raisonnables), puis par une contre-vérification du modèle à
température 0 (résumé fidèle à la note, chaque leurre clairement faux d'après la note).
Un résultat refusé n'est pas gardé et la carte sera retentée au lot suivant.
"""
import argparse
import hashlib
import json
import os
import random
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

ICI = Path(__file__).resolve().parent
CARTES = ICI / "app" / "cartes.json"
CACHE = ICI / "donnees" / "qcm-ia.json"
REJETES = ICI / "donnees" / "rejetes.txt"
JOURNAL = ICI / "donnees" / "refus.jsonl"  # propositions refusées, pour comprendre qui a tort
OLLAMA = "http://localhost:11434/api/chat"
MODELE = "qwen2.5:7b"
VERSION_CONSIGNE = 3          # à augmenter si la consigne change : tout le cache sera refait
LONGUEUR_MAX_SOURCE = 400     # au-delà, un résumé en une phrase trahirait la réponse
LONGUEUR_MAX_CHOIX = 120
SECONDES_PAR_CARTE = 120      # mesuré sur ce ThinkPad (processeur seul), pour l'estimation

SCHEMA = {
    "type": "object",
    "properties": {
        "bonne": {"type": "string"},
        "leurres": {"type": "array", "items": {"type": "string"}, "minItems": 3, "maxItems": 3},
    },
    "required": ["bonne", "leurres"],
}

CONSIGNE_RESUME = """Tu prépares une question à choix multiples pour réviser le DevOps, en français.
Carte de révision :
Question : {q}
Réponse de référence : {r}

1. « bonne » : la réponse de référence résumée en une phrase de 90 caractères maximum. Reprends ses mots-clés, n'ajoute rien, ne simplifie pas au point de changer le sens.
2. « leurres » : 3 réponses FAUSSES, même forme et même longueur que « bonne », sur le même sujet. Chaque leurre doit CONTREDIRE la réponse de référence (mauvaise cause, mauvais outil, rôle inversé, mauvaise étape) ou décrire une idée reçue fausse.
Interdit dans les leurres : une affirmation vraie ou défendable, une généralité (« améliorer la sécurité », « simplifier la gestion »), une partie de la bonne réponse, une négation de la question.
Réponds en JSON."""

CONSIGNE_LEURRES = """Tu prépares une question à choix multiples pour réviser le DevOps, en français.
Carte de révision :
Question : {q}
Bonne réponse : {r}

1. « bonne » : recopie la bonne réponse telle quelle.
2. « leurres » : 3 réponses FAUSSES, même forme et même longueur que la bonne réponse (une commande si c'est une commande, un nom de service si c'est un nom de service), sur le même sujet, plausibles pour quelqu'un qui révise.
Interdit dans les leurres : une réponse qui serait aussi correcte, une variante ou un synonyme de la bonne réponse.
Réponds en JSON."""


SCHEMA_VERIF = {
    "type": "object",
    "properties": {
        "bonne_fidele": {"type": "boolean"},
        "leurres_acceptables": {"type": "array", "items": {"type": "boolean"}, "minItems": 3, "maxItems": 3},
    },
    "required": ["bonne_fidele", "leurres_acceptables"],
}

CONSIGNE_VERIF = """Tu corriges une question à choix multiples de révision DevOps. Un enseignant a écrit la réponse de référence.
Question : {q}
Réponse de référence : {r}

Choix A (présenté comme la bonne réponse) : {bonne}
Choix 1 : {l1}
Choix 2 : {l2}
Choix 3 : {l3}

« bonne_fidele » : le choix A dit-il l'essentiel de la référence sans erreur ? (true / false)
« leurres_acceptables » : pour chacun des choix 1, 2, 3 : un enseignant accepterait-il ce choix comme une bonne réponse à la question ? (true s'il serait accepté, false s'il serait compté faux)
Réponds en JSON."""


def empreinte(carte, modele=MODELE):
    """Change si la question, la réponse, le modèle ou la consigne changent."""
    brut = f"{VERSION_CONSIGNE}|{modele}|{carte['question']}|{carte['reponse']}"
    return hashlib.sha1(brut.encode()).hexdigest()[:12]


def est_courte(carte):
    """Réponse déjà d'une ligne (même règle que types_de() d'extraire.py) : elle reste la bonne
    réponse, seuls les leurres sont générés. Calculé sur le texte et non sur « types », qui
    contient aussi « qcm » pour les cartes converties par ce script."""
    r = carte["reponse"]
    return "\n" not in r and len(r) <= 90


RESUMER = False  # décision du 2026-12-22 : on ne fait plus résumer les réponses longues


def eligible(carte):
    """Seulement les réponses courtes (QCM existants) : la bonne réponse reste celle de la note,
    le modèle n'invente que les leurres. Les cartes de saisie restent en saisie.
    Le résumé des réponses longues (RESUMER) a été testé puis écarté : qwen2.5:7b sur
    processeur résume trop souvent de travers (voir About.md)."""
    r = carte["reponse"]
    if "saisie" in carte["types"] or "```" in r:
        return False
    return est_courte(carte) or (RESUMER and len(r) <= LONGUEUR_MAX_SOURCE)


def sans_md(s):
    return re.sub(r"[*_`]+", "", s).strip()


def normaliser(s):
    return re.sub(r"[\W_]+", " ", sans_md(s).lower()).strip()


def valider(sortie, carte):
    """Retourne (qcm, None) ou (None, raison du refus)."""
    bonne = sortie.get("bonne", "").strip()
    leurres = [l.strip() for l in sortie.get("leurres", []) if isinstance(l, str)]
    if est_courte(carte):
        bonne = re.sub(r"\s*[.;]$", "", carte["reponse"].strip())
    if not 2 <= len(bonne) <= LONGUEUR_MAX_CHOIX:
        return None, f"bonne réponse de {len(bonne)} caractères"
    if len(leurres) != 3:
        return None, f"{len(leurres)} leurres"
    for l in leurres:
        if not 2 <= len(l) <= LONGUEUR_MAX_CHOIX:
            return None, f"leurre de {len(l)} caractères"
    normes = [normaliser(x) for x in [bonne, *leurres]]
    if len(set(normes)) != 4:
        return None, "choix en double"
    if any(normes[0] and normes[0] in n for n in normes[1:]):
        return None, "un leurre contient la bonne réponse"
    fin = lambda x: re.sub(r"\s*[.;]$", "", x)  # un point sur la seule bonne réponse la trahirait
    return {"bonne": fin(bonne), "leurres": [fin(l) for l in leurres]}, None


def ollama(consigne, schema, temperature):
    corps = {
        "model": MODELE, "stream": False, "format": schema, "keep_alive": "10m",
        "options": {"temperature": temperature},
        "messages": [{"role": "user", "content": consigne}],
    }
    req = urllib.request.Request(OLLAMA, json.dumps(corps).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=900) as r:
        reponse = json.load(r)
    return json.loads(reponse["message"]["content"])


def appeler_ollama(carte):
    consigne = CONSIGNE_LEURRES if est_courte(carte) else CONSIGNE_RESUME
    return ollama(consigne.format(q=carte["question"], r=carte["reponse"]), SCHEMA, 0.4)


def contre_verifier(qcm, carte):
    """2e appel, à température 0 : le modèle relit le QCM avec la note comme seule vérité.
    Retourne None si tout va bien, sinon la raison du refus."""
    l1, l2, l3 = qcm["leurres"]
    v = ollama(CONSIGNE_VERIF.format(q=carte["question"], r=carte["reponse"], bonne=qcm["bonne"],
                                     l1=l1, l2=l2, l3=l3), SCHEMA_VERIF, 0)
    if not est_courte(carte) and not v.get("bonne_fidele", False):
        return "contre-vérification : résumé jugé infidèle", v
    acceptes = [i + 1 for i, ok in enumerate(v.get("leurres_acceptables", [])) if ok]
    if acceptes or len(v.get("leurres_acceptables", [])) != 3:
        return f"contre-vérification : leurre(s) {acceptes} jugé(s) acceptable(s)", v
    return None, v


def journaliser(carte, proposition, raison, verdict=None):
    JOURNAL.parent.mkdir(exist_ok=True)
    with JOURNAL.open("a", encoding="utf-8") as f:
        f.write(json.dumps({"id": carte["id"], "date": datetime.now().isoformat(timespec="seconds"),
                            "consigne": VERSION_CONSIGNE, "raison": raison, "proposition": proposition,
                            "verdict": verdict}, ensure_ascii=False) + "\n")


def lire_json(chemin, defaut):
    return json.loads(chemin.read_text(encoding="utf-8")) if chemin.exists() else defaut


def ecrire_cache(cache):
    """Écriture atomique : fichier temporaire puis renommage, le cache n'est jamais à moitié écrit."""
    CACHE.parent.mkdir(exist_ok=True)
    tmp = CACHE.with_suffix(".tmp")
    tmp.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, CACHE)


def rejetes():
    if not REJETES.exists():
        return set()
    return {l.split("#")[0].strip() for l in REJETES.read_text(encoding="utf-8").splitlines()} - {""}


def a_faire(cartes, cache):
    """Cartes éligibles sans QCM à jour : d'abord celles qui ne sont pas encore des QCM (le plus
    gros gain), puis celles qui en sont déjà (de meilleurs leurres)."""
    exclues = rejetes()
    reste = [c for c in cartes if eligible(c) and c["id"] not in exclues
             and cache.get(c["id"], {}).get("empreinte") != empreinte(c)]
    return sorted(reste, key=est_courte)


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("--apply", action="store_true", help="appelle Ollama et écrit le cache")
    p.add_argument("--max", type=int, default=30, help="taille du lot (défaut 30)")
    p.add_argument("--revoir", type=int, metavar="N", help="affiche N QCM générés au hasard")
    p.add_argument("--oublier", nargs="+", metavar="ID", help="retire ces cartes du cache")
    p.add_argument("--essais", type=int, default=2, help="essais par carte dans un lot (défaut 2)")
    p.add_argument("--sans-verif", dest="verifier", action="store_false", help="pas de contre-vérification")
    p.add_argument("--ids", nargs="+", metavar="ID", help="traiter seulement ces cartes")
    args = p.parse_args()

    if not CARTES.exists():
        sys.exit(f"Introuvable : {CARTES} (lancer d'abord python3 extraire.py --apply)")
    cartes = lire_json(CARTES, {})["cartes"]
    par_id = {c["id"]: c for c in cartes}
    cache = lire_json(CACHE, {})

    if args.oublier:
        trouves = [i for i in args.oublier if i in cache]
        for i in trouves:
            del cache[i]
        ecrire_cache(cache)
        print(f"{len(trouves)} carte(s) retirée(s) du cache : elles seront refaites au prochain lot.")
        return

    if args.revoir:
        valides = [(i, q) for i, q in cache.items() if i in par_id]
        for i, q in random.sample(valides, min(args.revoir, len(valides))):
            c = par_id[i]
            print(f"\n[{i}] {c['module']} · {c['question']}")
            print(f"  Note : {c['reponse'][:300]}")
            print(f"  ✔ {q['bonne']}")
            for l in q["leurres"]:
                print(f"  ✘ {l}")
        print(f"\nUn QCM faux ou bancal : ajouter son identifiant dans {REJETES.relative_to(ICI)}"
              " (écarté), ou python3 qcm_ia.py --oublier ID (refait au prochain lot).")
        return

    eligibles = [c for c in cartes if eligible(c)]
    reste = a_faire(cartes, cache)
    if args.ids:
        reste = [c for c in reste if c["id"] in args.ids]
    lot = reste[: args.max]
    a_jour = sum(1 for c in eligibles if cache.get(c["id"], {}).get("empreinte") == empreinte(c))
    print(f"Modèle : {MODELE} (consigne v{VERSION_CONSIGNE})")
    print(f"Cartes éligibles : {len(eligibles)} (réponses courtes, hors saisie et code)")
    print(f"QCM à jour dans le cache : {a_jour} ; écartées (rejetes.txt) : {len(rejetes())} ; reste : {len(reste)}")
    print(f"  dont à convertir en QCM : {sum(not est_courte(c) for c in reste)}, "
          f"QCM existants à améliorer : {sum(est_courte(c) for c in reste)}")
    print(f"Lot : {len(lot)} cartes, environ {len(lot) * SECONDES_PAR_CARTE // 60} min "
          f"(tout le reste : environ {len(reste) * SECONDES_PAR_CARTE / 3600:.1f} h)")
    if not args.apply:
        print("\n(simulation : Ollama n'est pas appelé ; relancer avec --apply)")
        return

    debut, faits, refus = time.time(), 0, []
    for n, carte in enumerate(lot, 1):
        t = time.time()
        try:
            # 2 essais : le modèle tire au hasard (température 0.4), un 2e essai réussit souvent.
            for essai in range(1, args.essais + 1):
                brut = appeler_ollama(carte)
                qcm, raison = valider(brut, carte)
                verdict = None
                if qcm and args.verifier:
                    raison, verdict = contre_verifier(qcm, carte)
                if raison:
                    journaliser(carte, qcm or brut, raison, verdict)
                    qcm = None
                if qcm:
                    break
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, KeyError) as e:
            qcm, raison = None, f"erreur : {e}"
            if isinstance(e, urllib.error.URLError) and n == 1:
                sys.exit(f"Ollama injoignable ({e}). Est-il lancé ? systemctl status ollama")
        if qcm:
            cache[carte["id"]] = {**qcm, "empreinte": empreinte(carte), "modele": MODELE,
                                  "date": datetime.now().isoformat(timespec="seconds")}
            ecrire_cache(cache)
            faits += 1
            etat = "ok" if essai == 1 else "ok (2e essai)"
        else:
            refus.append((carte["id"], raison))
            etat = f"refusé ({raison})"
        print(f"  [{n}/{len(lot)}] {carte['id']} {time.time() - t:4.0f} s  {etat}  {carte['question'][:60]}", flush=True)

    duree = time.time() - debut
    print(f"\nFait : {faits} QCM en {duree / 60:.0f} min ({duree / max(1, len(lot)):.0f} s par carte), "
          f"refusés : {len(refus)}. Reste : {len(reste) - faits}.")
    print("Pour les voir dans l'app : python3 extraire.py --apply (ou bash deploy.sh).")


if __name__ == "__main__":
    main()
