// trous.js : exercice « texte à trou », fabriqué à partir d'une réponse, sans DOM ni IA.
//
// On masque un terme que la note met en valeur (`code` ou **gras**) et on propose 4 termes. La
// correction est automatique, donc un mauvais trou apprendrait une erreur : au moindre doute,
// pas de trou, et la carte reste une flashcard.

import { melanger } from "./moteur.js";

// Réponses à dire ou à écrire avec ses mots : un trou n'y a pas de sens.
const MODULES_EXCLUS = /^(13|14) - /;
export const TROU = "\u2026\u2026\u2026";
const plier = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
const echapperRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// \b ne connaît ni les accents ni « - » : on vérifie nous-mêmes que le mot est entier
const motEntier = (terme) => new RegExp(`(?<![\\p{L}\\p{N}_-])${echapperRegex(terme)}(?![\\p{L}\\p{N}_-])`, "giu");

// Forme du terme : les leurres doivent avoir la même, sinon la bonne réponse saute aux yeux.
export function formeDe(terme, code) {
  if (!code) return /^[A-Z0-9][A-Z0-9/&-]+$/.test(terme) ? "sigle" : "nom";
  if (/^\$/.test(terme)) return "variable";
  if (/^-/.test(terme)) return "option";
  if (/^[\w$.]+\(.*\)$/.test(terme)) return "fonction";
  if (/^\/|\/$/.test(terme)) return "chemin";
  if (/^:?\d[\d.:/]*$/.test(terme)) return "nombre-code";
  if (/^\.?[\w-]+(\.[\w-]+)+$/.test(terme)) return "fichier";
  if (/:$/.test(terme)) return "cle";
  return terme.includes(" ") ? "commande" : "mot-code";
}

// Gras : seulement un sigle (CI, SLO) ou un nom propre (Neptune, GitHub Actions). Essayé sur les
// vraies cartes : un mot courant (« perdues », « non ») se devine à la grammaire, les leurres
// n'ayant ni le bon genre ni la bonne nature. Une majuscule de début de phrase ne compte pas.
function nomPropre(terme, reponse) {
  if (/^\p{Lu}[\p{Lu}\p{N}/&-]+$/u.test(terme)) return true;
  if (/\p{Ll}\p{Lu}/u.test(terme)) return true;
  if (!/^\p{Lu}/u.test(terme)) return false;
  const avant = reponse.slice(0, reponse.indexOf(`**${terme}**`)).trimEnd();
  return /[\p{L}\p{N},(*`]$/u.test(avant) && !/^(oui|non|pas|deux|trois|toujours|jamais)\b/i.test(terme);
}

function termesDe(carte) {
  if (carte.reponse.includes("```")) return [];
  return [...carte.reponse.matchAll(/`([^`]+)`|\*\*([^*`]+)\*\*/g)].map((m) => {
    const code = m[1] !== undefined;
    const texte = (m[1] ?? m[2]).trim();
    return { texte, code, forme: formeDe(texte, code) };
  }).filter((t) => t.texte.length >= 2 && t.texte.length <= 32 && /[\p{L}\p{N}]/u.test(t.texte)
    && !/[…<>]/.test(t.texte) && (t.code || nomPropre(t.texte, carte.reponse)));
}

// Vocabulaire : chaque terme, avec les modules où il est mis en valeur.
const memoire = new WeakMap();
function vocabulaire(cartes) {
  if (memoire.has(cartes)) return memoire.get(cartes);
  const voc = new Map();
  for (const c of cartes) {
    if (MODULES_EXCLUS.test(c.module)) continue;
    for (const t of termesDe(c)) {
      const cle = `${t.code ? "c" : "g"}|${plier(t.texte)}`;
      if (!voc.has(cle)) voc.set(cle, { ...t, modules: new Set() });
      voc.get(cle).modules.add(c.module);
    }
  }
  memoire.set(cartes, voc);
  return voc;
}

// Une flashcard déjà réussie revient une fois sur deux en trou. L'autre fois reste une flashcard :
// retrouver toute la réponse de mémoire apprend plus que reconnaître un terme.
export const tourDeTrou = (etat) => Boolean(etat) && etat.rep % 2 === 1;

// Renvoie { texte (Markdown avec le trou), choix, bonne } ou null si la carte ne s'y prête pas.
export function fabriquerTrou(carte, cartes, alea = Math.random, nb = 4) {
  if (MODULES_EXCLUS.test(carte.module)) return null;
  const voc = vocabulaire(cartes);
  const question = plier(carte.question);
  const reponse = plier(carte.reponse);
  const siens = termesDe(carte);
  const possibles = siens.filter((t) => {
    if (question.includes(plier(t.texte))) return false;
    // il doit rester assez de texte autour du trou pour comprendre la phrase
    return carte.reponse.replace(motEntier(t.texte), "").replace(/[^\p{L}\p{N}]/gu, "").length >= 25;
  });
  for (const t of melanger(possibles, alea)) {
    const leurres = [...voc.values()].filter((v) => v.code === t.code && v.forme === t.forme && v.modules.has(carte.module)
      // jamais un terme déjà présent dans la question ou la réponse, ni une variante du bon
      && !reponse.includes(plier(v.texte)) && !question.includes(plier(v.texte))
      && !plier(v.texte).includes(plier(t.texte)) && !plier(t.texte).includes(plier(v.texte)));
    if (leurres.length < nb - 1) continue;
    const proches = melanger(leurres, alea)
      .sort((a, b) => Math.abs(a.texte.length - t.texte.length) - Math.abs(b.texte.length - t.texte.length))
      .slice(0, 8); // parmi les 8 plus proches en longueur : des leurres variés d'une fois à l'autre
    const habiller = (x) => (t.code ? `\`${x}\`` : x);
    const bon = habiller(t.texte);
    const choix = melanger([bon, ...melanger(proches, alea).slice(0, nb - 1).map((v) => habiller(v.texte))], alea);
    const texte = carte.reponse
      .replaceAll(t.code ? `\`${t.texte}\`` : `**${t.texte}**`, TROU)
      .replace(motEntier(t.texte), TROU);
    return { texte, choix, bonne: choix.indexOf(bon) };
  }
  return null;
}
