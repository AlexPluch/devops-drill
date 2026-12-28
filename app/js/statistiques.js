// statistiques.js : les chiffres du tableau de bord, sans DOM. Tout se déduit de la progression
// déjà enregistrée (XP par jour, état des cartes) : rien de plus à sauver.

import { ajouterJours, composerLecon, ecartJours, estDue, TAILLE_LECON } from "./moteur.js";

export const SEMAINES = 12;
const ACQUISE = 7; // jours d'intervalle, comme dans le parcours et les badges

// Grille d'activité : une colonne par semaine (lundi en haut), la semaine en cours à droite.
// niveau : 0 rien, 1 moins de la moitié de l'objectif, 2 moins que l'objectif, 3 atteint, 4 doublé.
export function activite(progression, aujourdhui, semaines = SEMAINES) {
  const [a, m, j] = aujourdhui.split("-").map(Number);
  const rang = (new Date(a, m - 1, j).getDay() + 6) % 7; // 0 = lundi
  const debut = ajouterJours(aujourdhui, -rang - 7 * (semaines - 1));
  const objectif = progression.objectifXp;
  return Array.from({ length: semaines * 7 }, (_, i) => {
    const jour = ajouterJours(debut, i);
    const xp = progression.xp.parJour[jour] ?? 0;
    const niveau = !xp ? 0 : xp < objectif / 2 ? 1 : xp < objectif ? 2 : xp < 2 * objectif ? 3 : 4;
    return { jour, xp, niveau, futur: jour > aujourdhui };
  });
}

// Révisions prévues : les retards comptent aujourd'hui.
export function previsions(cartes, progression, aujourdhui, jours = 7) {
  const parJour = Array.from({ length: jours }, (_, i) => ({ jour: ajouterJours(aujourdhui, i), nb: 0 }));
  for (const c of cartes) {
    const due = progression.cartes[c.id]?.due;
    if (!due) continue;
    const i = Math.max(0, ecartJours(aujourdhui, due));
    if (i < jours) parJour[i].nb += 1;
  }
  return parJour;
}

const compter = (cartes, progression, aujourdhui) => {
  const etats = cartes.map((c) => progression.cartes[c.id]).filter(Boolean);
  return {
    total: cartes.length, vues: etats.length,
    acquises: etats.filter((e) => e.intervalle >= ACQUISE).length,
    dues: etats.filter((e) => estDue(e, aujourdhui)).length,
  };
};

export function resume({ cartes }, progression, aujourdhui) {
  return {
    ...compter(cartes, progression, aujourdhui),
    xp: progression.xp.total,
    joursActifs: Object.values(progression.xp.parJour).filter((x) => x > 0).length,
  };
}

export function parCompetence({ cartes, competences = [] }, progression, aujourdhui) {
  return competences.map((k) => ({ ...k, ...compter(cartes.filter((c) => c.cp === k.cp), progression, aujourdhui) }));
}

// La compétence à travailler : la plus petite part de cartes acquises, puis de cartes vues.
export function moinsAvancee(liste) {
  const part = (c, champ) => c[champ] / c.total;
  return liste.filter((c) => c.total && c.acquises < c.total)
    .sort((x, y) => part(x, "acquises") - part(y, "acquises") || part(x, "vues") - part(y, "vues") || x.cp - y.cp)[0] ?? null;
}

// Cartes ratées au moins deux fois et pas encore bien acquises, la plus ratée d'abord.
export function pointsFaibles(cartes, progression) {
  const e = (c) => progression.cartes[c.id];
  return cartes.filter((c) => e(c) && e(c).echecs >= 2 && e(c).intervalle < ACQUISE)
    .sort((a, b) => e(b).echecs - e(a).echecs || e(a).ef - e(b).ef);
}

export const OBJECTIFS = [30, 50, 100, 150]; // XP par jour ; une bonne réponse en vaut 10

// Leçon sur une compétence : ses cartes dues et nouvelles. S'il n'y en a pas, entraînement sur
// les plus fragiles (intervalle le plus court), sans rien enregistrer.
export function leconCompetence(cartes, progression, aujourdhui, cp) {
  const siennes = cartes.filter((c) => c.cp === cp);
  const lecon = composerLecon(siennes, progression, aujourdhui, { equilibre: true });
  if (lecon.length) return { lecon, entrainement: false };
  const fragiles = [...siennes].sort((a, b) => progression.cartes[a.id].intervalle - progression.cartes[b.id].intervalle);
  return { lecon: fragiles.slice(0, TAILLE_LECON), entrainement: true };
}
