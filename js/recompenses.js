// recompenses.js : paliers de série et badges, sans DOM.
//
// Les badges récompensent l'apprentissage (cartes vues, cartes acquises), pas le temps passé.
// Un badge gagné est enregistré avec sa date dans progression.badges : il reste acquis même si
// une carte est oubliée ensuite.

export const PALIERS = [3, 7, 14, 30, 100, 200, 365];
export const SEUIL_MAITRISE = 0.8; // part des cartes acquises (revues avec succès sur 7 jours ou plus)

const part = (cartes, garder) => (cartes.length ? cartes.filter(garder).length / cartes.length : 0);

// Tous les badges possibles avec leur avancement (0 à 1). Une compétence sans carte n'en a pas.
export function listerBadges({ modules = [], competences = [], cartes }, progression) {
  const vue = (c) => Boolean(progression.cartes[c.id]);
  const acquise = (c) => (progression.cartes[c.id]?.intervalle ?? 0) >= 7;
  const badges = [];
  for (const m of modules) {
    const siennes = cartes.filter((c) => c.module === m.id);
    badges.push({ id: `vu:${m.id}`, genre: "module", module: m.id, nom: `${m.nom} exploré`, avancement: part(siennes, vue), cible: 1 });
    badges.push({ id: `acquis:${m.id}`, genre: "maitrise", module: m.id, nom: `${m.nom} maîtrisé`, avancement: part(siennes, acquise), cible: SEUIL_MAITRISE });
  }
  for (const k of competences) {
    const siennes = cartes.filter((c) => c.cp === k.cp);
    if (siennes.length) badges.push({ id: `cp:${k.cp}`, genre: "competence", cp: k.cp, nom: k.nom, avancement: part(siennes, acquise), cible: SEUIL_MAITRISE });
  }
  return badges.map((b) => ({ ...b, avancement: Math.min(1, b.avancement / b.cible), date: progression.badges?.[b.id] ?? null }));
}

// Enregistre les badges qui viennent d'être atteints. Renvoie { progression, nouveaux }.
export function attribuerBadges(donnees, progression, aujourdhui) {
  const nouveaux = listerBadges(donnees, progression).filter((b) => !b.date && b.avancement >= 1);
  if (!nouveaux.length) return { progression, nouveaux };
  const badges = { ...progression.badges, ...Object.fromEntries(nouveaux.map((b) => [b.id, aujourdhui])) };
  return { progression: { ...progression, badges }, nouveaux };
}

// Ce qui a changé dans la série entre l'avant et l'après d'une leçon.
export function nouveautesSerie(avant, apres) {
  const a = avant.serie, b = apres.serie;
  if (a.dernier === b.dernier) return { palier: null, gelGagne: false, gelsUtilises: 0 }; // déjà compté aujourd'hui
  const gagne = Boolean(b.gelGagneLe && b.gelGagneLe === b.dernier);
  return {
    palier: PALIERS.includes(b.jours) ? b.jours : null,
    gelGagne: gagne,
    gelsUtilises: Math.max(0, (a.gels ?? 0) + (gagne ? 1 : 0) - (b.gels ?? 0)),
  };
}

export const prochainPalier = (jours) => PALIERS.find((p) => p > jours) ?? null;
