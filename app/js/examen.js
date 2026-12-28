// examen.js : la logique de l'examen blanc RNCP, sans DOM (testable avec node --test).
//
// L'examen simule l'entretien technique : 20 questions en 30 minutes, réponse à voix haute,
// puis auto-évaluation. Un examen est un objet simple :
//   { debut, fin, questions: [{ id, cp, note }] }
// debut et fin sont des heures en millisecondes ; note vaut null tant que la question n'est
// pas traitée. Les fonctions ne modifient jamais l'objet reçu : elles en renvoient un nouveau.

import { melanger, sm2, NOTES, XP_BONNE, XP_RATEE } from "./moteur.js";

export const NB_QUESTIONS = 20;
export const DUREE_MS = 30 * 60 * 1000;
// Entretien éclair : pour s'entraîner à l'oral un jour sans 30 minutes devant soi.
export const ECLAIR = { nb: 5, duree: 8 * 60 * 1000, projets: 3 };
export const MODULE_PROJET = "14 - Mon projet"; // les questions du jury sur mon projet
export const NOTES_EXAMEN = { rate: 0, partiel: 0.5, reussi: 1 };

// ---------- Tirage ----------
// Tour par tour : à chaque tour, une carte par compétence (dans un ordre mélangé), jusqu'à
// nb questions. Un tirage au hasard sur toutes les cartes donnerait surtout du CI-CD et de l'AWS.
// Dans une compétence, les cartes absentes de « recentes » passent d'abord, puis celles posées
// il y a le plus longtemps. recentes : identifiants déjà posés, du plus ancien au plus récent.
// Au premier tour, chaque compétence pose une question sur mon projet s'il y en a une (« projets »
// au plus) : le vrai
// jury part du projet, et ces cartes seraient sinon noyées dans les autres.
// Une compétence épuisée est sautée ; une carte sans compétence (cp null) n'est jamais tirée.
export function tirerQuestions(cartes, { nb = NB_QUESTIONS, recentes = [], alea = Math.random, projets = Infinity } = {}) {
  const rang = new Map(recentes.map((id, i) => [id, i])); // dernier passage de chaque carte
  const parCp = new Map();
  for (const c of cartes) {
    if (!c.cp) continue;
    if (!parCp.has(c.cp)) parCp.set(c.cp, []);
    parCp.get(c.cp).push(c);
  }
  for (const [cp, liste] of parCp) {
    // le tri est stable : à rang égal (jamais posées), l'ordre mélangé est conservé
    parCp.set(cp, melanger(liste, alea).sort((a, b) => (rang.get(a.id) ?? -1) - (rang.get(b.id) ?? -1)));
  }
  const questions = [];
  for (let tour = 1; questions.length < nb; tour++) {
    const restantes = [...parCp.keys()].filter((cp) => parCp.get(cp).length);
    if (!restantes.length) break;
    for (const cp of melanger(restantes, alea).slice(0, nb - questions.length)) {
      const liste = parCp.get(cp);
      const duProjet = (c) => c.module === MODULE_PROJET;
      const veut = tour === 1 && questions.length < projets;
      // hors projet (entretien éclair), une question de cours si la compétence en a
      const i = Math.max(0, liste.findIndex((c) => (tour === 1 ? duProjet(c) === veut : true)));
      questions.push({ id: liste.splice(i, 1)[0].id, cp, note: null });
    }
  }
  return questions;
}

export function creerExamen(cartes, maintenant, { duree = DUREE_MS, ...tirage } = {}) {
  return { debut: maintenant, fin: maintenant + duree, questions: tirerQuestions(cartes, tirage) };
}

// ---------- Chrono ----------
// Le temps restant se calcule depuis l'heure de fin, pas en décomptant des secondes : un
// téléphone suspend les minuteries quand l'écran s'éteint, l'heure, elle, continue d'avancer.
export function tempsRestant(examen, maintenant) {
  return Math.max(0, examen.fin - maintenant);
}

export function formaterTemps(ms) {
  const s = Math.ceil(ms / 1000); // arrondi au-dessus : « 0:00 » seulement quand c'est fini
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// ---------- Notes ----------
// Après la fin du temps, la note est ignorée : la question reste « non traitée ».
export function noterQuestion(examen, index, note, maintenant) {
  if (!Object.values(NOTES_EXAMEN).includes(note)) throw new RangeError(`note inconnue : ${note}`);
  if (!examen.questions[index]) throw new RangeError(`question inconnue : ${index}`);
  if (tempsRestant(examen, maintenant) === 0) return examen;
  return { ...examen, questions: examen.questions.map((q, i) => (i === index ? { ...q, note } : q)) };
}

export function questionSuivante(examen) {
  const i = examen.questions.findIndex((q) => q.note === null);
  return i === -1 ? null : i;
}

export function estTermine(examen, maintenant) {
  return tempsRestant(examen, maintenant) === 0 || questionSuivante(examen) === null;
}

// ---------- Bilan ----------
// Score = points obtenus / nombre de questions, en %. Une question non traitée vaut 0, comme
// devant le jury. score null = aucune question posée (« non couverte »), à ne pas confondre avec 0 %.
function resultat(questions) {
  const points = questions.reduce((s, q) => s + (q.note ?? 0), 0);
  return {
    total: questions.length,
    traitees: questions.filter((q) => q.note !== null).length,
    score: questions.length ? Math.round((100 * points) / questions.length) : null,
  };
}

export function faireBilan(examen, competences) {
  const { questions } = examen;
  const parCompetence = competences.map((c) => ({ ...c, ...resultat(questions.filter((q) => q.cp === c.cp)) }));
  const parActivite = [...new Set(competences.map((c) => c.at))].map((at) => {
    const cps = new Set(competences.filter((c) => c.at === at).map((c) => c.cp));
    return { at, ...resultat(questions.filter((q) => cps.has(q.cp))) };
  });
  const ids = (garder) => questions.filter(garder).map((q) => q.id);
  return {
    ...resultat(questions),
    parActivite,
    parCompetence,
    ratees: ids((q) => q.note === NOTES_EXAMEN.rate),
    partielles: ids((q) => q.note === NOTES_EXAMEN.partiel),
    nonTraitees: ids((q) => q.note === null),
  };
}

// ---------- Historique ----------
export const EXAMENS_GARDES = 100;

// Range un examen terminé dans la progression :
//   - historique : questions et notes seulement, le bilan se recalcule avec faireBilan ;
//   - une carte ratée revient demain ; les autres gardent leur date de révision ;
//   - XP comme en leçon. Un examen sans aucune réponse n'est pas enregistré.
export function enregistrerExamen(progression, examen, aujourdhui, maintenant) {
  if (!examen.questions.some((q) => q.note !== null)) return progression;
  const p = structuredClone(progression);
  p.examens = [...(p.examens ?? []), {
    jour: aujourdhui, duree: Math.min(maintenant, examen.fin) - examen.debut, questions: examen.questions,
  }].slice(-EXAMENS_GARDES);
  let gain = 0;
  for (const q of examen.questions) {
    if (q.note === null) continue;
    gain += q.note > 0 ? XP_BONNE : XP_RATEE;
    if (q.note === NOTES_EXAMEN.rate) p.cartes[q.id] = sm2(p.cartes[q.id], NOTES.faux, aujourdhui);
  }
  p.xp.total += gain;
  p.xp.parJour[aujourdhui] = (p.xp.parJour[aujourdhui] || 0) + gain;
  return p;
}

// Cartes déjà posées, de la plus ancienne à la plus récente (pour tirerQuestions).
export function cartesDejaPosees(progression) {
  return (progression.examens ?? []).flatMap((e) => e.questions.map((q) => q.id));
}
