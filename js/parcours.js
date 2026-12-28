// parcours.js : découpe les cartes d'un module en étapes courtes, sans DOM.
//
// Une étape = au plus 10 cartes qui se suivent dans les notes et partagent un thème. Un thème
// de 14 cartes donne 2 étapes de 7 (et non 10 + 4). Rien n'est enregistré : l'état d'une étape
// se déduit de celui de ses cartes, donc le parcours suit les notes quand elles changent.

import { estDue } from "./moteur.js";

export const TAILLE_ETAPE = 10;
const PETIT_THEME = 4; // en dessous, le thème rejoint l'étape précédente si elle a la place

// Titres de notes qui n'apprennent rien au lecteur : l'étape s'appelle alors « Étape n ».
const TITRE_VAGUE = /^(flashcards|questions|toutes les questions|quizz?|faq)\b/i;

export function etapesDuModule(cartes, module) {
  const groupes = [];
  for (const c of cartes) {
    if (c.module !== module) continue;
    const dernier = groupes.at(-1);
    if (dernier && dernier.theme === c.theme) dernier.cartes.push(c);
    else groupes.push({ theme: c.theme, cartes: [c] });
  }
  const etapes = [];
  for (const g of groupes) {
    const precedente = etapes.at(-1);
    if (g.cartes.length < PETIT_THEME && precedente && precedente.cartes.length + g.cartes.length <= TAILLE_ETAPE) {
      precedente.cartes.push(...g.cartes);
      continue;
    }
    const parts = Math.ceil(g.cartes.length / TAILLE_ETAPE);
    // un titre crié en majuscules redevient une phrase
    const theme = g.theme && g.theme === g.theme.toUpperCase() && g.theme.length > 8 ? g.theme[0] + g.theme.slice(1).toLowerCase() : g.theme;
    const vague = !g.theme || TITRE_VAGUE.test(g.theme);
    for (let i = 0; i < parts; i++) {
      const tranche = g.cartes.slice(Math.round((i * g.cartes.length) / parts), Math.round(((i + 1) * g.cartes.length) / parts));
      etapes.push({ titre: vague ? null : theme.replace(/^\d+\.\s*/, "") + (parts > 1 ? ` (${i + 1}/${parts})` : ""), cartes: tranche });
    }
  }
  return etapes.map((e, i) => ({ ...e, numero: i + 1, titre: e.titre ?? `Étape ${i + 1}` }));
}

// statut : « maitrisee » (toutes les cartes espacées d'au moins 7 jours), « faite » (toutes
// vues), « en-cours » (la première qui n'est pas finie) ou « a-venir ». Aucune n'est verrouillée.
export function etatDuParcours(etapes, progression, aujourdhui) {
  let trouvee = false;
  return etapes.map((e) => {
    const etats = e.cartes.map((c) => progression.cartes[c.id]);
    const vues = etats.filter(Boolean).length;
    let statut = "a-venir";
    if (vues === e.cartes.length) statut = etats.every((x) => x.intervalle >= 7) ? "maitrisee" : "faite";
    else if (!trouvee) { statut = "en-cours"; trouvee = true; }
    return { ...e, vues, dues: etats.filter((x) => estDue(x, aujourdhui)).length, statut };
  });
}
