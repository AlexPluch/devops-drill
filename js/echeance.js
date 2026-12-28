// echeance.js : combien de leçons par jour pour voir les cartes essentielles avant l'examen.
// Sans DOM. L'examen est en avril 2027 ; le jour exact se règle sur l'accueil.

import { ajouterJours, ecartJours, leconsDuJour, NOUVELLES_PAR_LECON, TAILLE_LECON } from "./moteur.js";

export const EXAMEN_PROVISOIRE = "2027-04-01";
export const RYTHME_MAX = 5;
const REVISION_FINALE = 7; // dernière semaine sans objectif de nouvelles cartes
const REUSSITE = 0.78;     // prudent : avec 85 % de bonnes réponses, l'estimation colle au vrai moteur
const INTERVALLES = [1, 3, 8, 23, 69]; // tout su, d'après SM-2 (voir moteur.js)

export function dateValide(d) {
  return typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && ajouterJours(d, 0) === d;
}

// Nouvelles cartes vues en « jours » jours à « rythme » leçons par jour. On ne peut pas diviser
// simplement : les cartes déjà vues reviennent et prennent la place des nouvelles. On déroule
// donc les jours, en comptant des cartes et non en les choisissant.
export function nouvellesPossibles(progression, aujourdhui, jours, rythme) {
  // agenda[jour][étape] = nombre de cartes à revoir ce jour-là
  const agenda = Array.from({ length: jours + 1 }, () => INTERVALLES.map(() => 0));
  for (const e of Object.values(progression.cartes)) {
    const j = Math.max(0, ecartJours(aujourdhui, e.due));
    if (j < jours) agenda[j][Math.min(e.rep, INTERVALLES.length - 1)] += 1;
  }
  const prevoir = (jour, etape, nb) => { if (jour < jours) agenda[jour][etape] += nb; };
  let total = 0;
  for (let j = 0; j < jours; j++) {
    let place = rythme * TAILLE_LECON;
    agenda[j].forEach((nb, etape) => {
      const revues = Math.min(nb, place);
      place -= revues;
      agenda[j + 1][etape] += nb - revues; // en retard : demain
      const suivante = Math.min(etape + 1, INTERVALLES.length - 1);
      prevoir(j + INTERVALLES[etape], suivante, revues * REUSSITE);
      prevoir(j + 1, 0, revues * (1 - REUSSITE));
    });
    const neuves = Math.min(place, rythme * NOUVELLES_PAR_LECON);
    total += neuves;
    prevoir(j + 1, 1, neuves * REUSSITE);
    prevoir(j + 1, 0, neuves * (1 - REUSSITE));
  }
  return Math.floor(total);
}

// Tout ce qu'affiche la carte « Examen ». dateExamen : absente = date provisoire, null = pas d'examen.
export function echeance(cartes, progression, aujourdhui) {
  const date = progression.dateExamen === undefined ? EXAMEN_PROVISOIRE : progression.dateExamen;
  if (!date) return { date: null };
  const jours = ecartJours(aujourdhui, date);
  const essentielles = cartes.filter((c) => c.essentielle);
  const vues = essentielles.filter((c) => progression.cartes[c.id]).length;
  const restantes = essentielles.length - vues;
  const utiles = Math.max(0, jours - REVISION_FINALE);
  let rythme = 1;
  let verra = 0;
  if (restantes && utiles) {
    for (; rythme <= RYTHME_MAX; rythme++) {
      verra = nouvellesPossibles(progression, aujourdhui, utiles, rythme);
      if (verra >= restantes) break;
    }
  }
  const manquera = rythme > RYTHME_MAX;
  return {
    date, jours, provisoire: progression.dateExamen === undefined, total: essentielles.length, vues, restantes,
    rythme: Math.min(rythme, RYTHME_MAX), verra, manquera, derniereSemaine: jours <= REVISION_FINALE,
    faites: leconsDuJour(progression, aujourdhui),
  };
}
