// recherche.js : chercher dans les cartes, sans DOM.

const plier = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Tous les mots doivent être présents (accents et casse ignorés). Une carte dont la question
// contient les mots passe avant celle où ils ne sont que dans la réponse.
export function chercher(cartes, texte, max = 30) {
  const mots = plier(texte).split(/\s+/).filter(Boolean);
  if (!mots.length || plier(texte).trim().length < 2) return { total: 0, cartes: [] };
  const trouvees = [];
  for (const c of cartes) {
    const question = plier(c.question);
    const tout = `${question} ${plier(c.reponse)} ${plier(c.theme ?? "")} ${plier(c.module)}`;
    if (!mots.every((m) => tout.includes(m))) continue;
    trouvees.push([mots.filter((m) => question.includes(m)).length, c]);
  }
  trouvees.sort((a, b) => b[0] - a[0]); // tri stable : à égalité, l'ordre des modules
  return { total: trouvees.length, cartes: trouvees.slice(0, max).map(([, c]) => c) };
}
