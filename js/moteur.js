// moteur.js : la logique de l'app, sans DOM (testable avec node --test).
//
// Contenu :
//   - dates locales (« 2026-12-21 ») et calcul en jours ;
//   - SM-2 : quand revoir une carte, selon la note donnée à la réponse ;
//   - leçon du jour : cartes à revoir d'abord, puis quelques nouvelles ;
//   - choix de l'exercice (flashcard, QCM, saisie) et fabrication du QCM ;
//   - vérification d'une commande tapée ;
//   - série de jours et XP.
// L'état complet tient dans un objet « progression » que stockage.js sauve dans localStorage.

export const VERSION_PROGRESSION = 1;
export const TAILLE_LECON = 10;
export const NOUVELLES_PAR_LECON = 6;
export const XP_BONNE = 10;
export const XP_RATEE = 2;
export const OBJECTIF_XP_DEFAUT = 50;
export const GELS_MAX = 2;
export const JOURS_PAR_GEL = 7; // un gel gagné à chaque multiple de 7 jours de série

// ---------- Dates (jours locaux, pas d'heure : une carte est « due » un jour donné) ----------

export function jourLocal(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export function ajouterJours(jour, n) {
  const [a, m, j] = jour.split("-").map(Number);
  return jourLocal(new Date(a, m - 1, j + n)); // le constructeur gère fin de mois et d'année
}

export function ecartJours(de, a) {
  const t = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d); // UTC : pas de décalage d'une heure au changement d'heure
  };
  return Math.round((t(a) - t(de)) / 86400000);
}

// ---------- SM-2 ----------
// Chaque carte vue a un état { rep, ef, intervalle, due, echecs } :
//   rep        : nombre de bonnes réponses d'affilée
//   ef         : « facilité » (2,5 au départ, jamais sous 1,3) ; plus elle est haute, plus
//                l'intervalle grandit vite
//   intervalle : jours jusqu'à la prochaine révision
//   due        : jour de la prochaine révision
// La note q va de 0 (rien su) à 5 (parfait). Sous 3, la carte est ratée : on repart de zéro
// et elle revient demain. Sinon l'intervalle passe à 1 jour, puis 3, puis intervalle × ef.
// (SM-2 d'origine : 1 puis 6 ; 3 rapproche la 2e révision pour une formation en cours.)

export const NOTES = { aRevoir: 1, hesitant: 3, savais: 5, juste: 4, faux: 1 };

export function etatInitial() {
  return { rep: 0, ef: 2.5, intervalle: 0, due: null, echecs: 0 };
}

export function sm2(etat, q, aujourdhui) {
  const e = { ...etatInitial(), ...etat };
  // la facilité bouge à chaque réponse : +0,1 pour un 5, -0,14 pour un 3, -0,54 pour un 1
  const ef = Math.max(1.3, e.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  let rep, intervalle, echecs = e.echecs;
  if (q < 3) {
    rep = 0;
    intervalle = 1;
    echecs += 1;
  } else {
    rep = e.rep + 1;
    intervalle = rep === 1 ? 1 : rep === 2 ? 3 : Math.round(e.intervalle * ef);
  }
  return { rep, ef: Math.round(ef * 100) / 100, intervalle, due: ajouterJours(aujourdhui, intervalle), echecs };
}

// ---------- Leçon ----------

export function progressionVide() {
  return {
    version: VERSION_PROGRESSION,
    cartes: {}, // id → état SM-2
    serie: { jours: 0, record: 0, dernier: null, gels: 0 },
    xp: { total: 0, parJour: {} },
    objectifXp: OBJECTIF_XP_DEFAUT,
  };
}

export function estDue(etat, aujourdhui) {
  return Boolean(etat && etat.due && etat.due <= aujourdhui);
}

// Les cartes essentielles d'abord (essentielles.txt), puis les autres.
function choisirNeuves(neuves, cartes, progression, nb) {
  const essentielles = equilibrer(neuves.filter((c) => c.essentielle), cartes, progression, nb);
  return essentielles.concat(equilibrer(neuves.filter((c) => !c.essentielle), cartes, progression, nb - essentielles.length));
}

// Nouvelles cartes à tour de rôle entre compétences, la moins vue d'abord ; dans une compétence,
// à tour de rôle entre modules. Dans l'ordre des notes, une leçon par jour laisserait les derniers
// modules (supervision, anglais, projet) invisibles pendant plus d'un an.
export function equilibrer(neuves, cartes, progression, nb) {
  const cle = (c) => String(c.cp ?? "sans");
  const vues = new Map(); // « cp » et « cp|module » → nombre de cartes vues ou déjà choisies
  const compter = (c) => { for (const k of [cle(c), `${cle(c)}|${c.module}`]) vues.set(k, (vues.get(k) ?? 0) + 1); };
  cartes.forEach((c) => { if (progression.cartes[c.id]) compter(c); });
  const files = new Map(); // « cp|module » → cartes à voir, dans l'ordre des notes
  for (const c of neuves) {
    const k = `${cle(c)}|${c.module}`;
    if (!files.has(k)) files.set(k, []);
    files.get(k).push(c);
  }
  const n = (k) => vues.get(k) ?? 0;
  const choisies = [];
  while (choisies.length < nb && files.size) {
    const [k] = [...files.keys()].sort((a, b) => n(a.split("|")[0]) - n(b.split("|")[0]) || n(a) - n(b));
    const c = files.get(k).shift();
    if (!files.get(k).length) files.delete(k);
    compter(c);
    choisies.push(c);
  }
  return choisies;
}

// Cartes d'un module (ou de tous si module est null) :
//   1. les cartes dues, la plus en retard d'abord ;
//   2. puis des cartes jamais vues, sans dépasser NOUVELLES_PAR_LECON : dans l'ordre des notes,
//      ou réparties entre compétences si « equilibre » est vrai (leçon du jour).
export function composerLecon(cartes, progression, aujourdhui, { module = null, taille = TAILLE_LECON, nouvelles = NOUVELLES_PAR_LECON, equilibre = false } = {}) {
  const dans = cartes.filter((c) => module === null || c.module === module);
  const dues = dans
    .filter((c) => estDue(progression.cartes[c.id], aujourdhui))
    .sort((a, b) => progression.cartes[a.id].due.localeCompare(progression.cartes[b.id].due));
  const neuves = dans.filter((c) => !progression.cartes[c.id]);
  const lecon = dues.slice(0, taille);
  const place = Math.max(0, Math.min(nouvelles, taille - lecon.length));
  return lecon.concat(equilibre ? choisirNeuves(neuves, dans, progression, place) : neuves.slice(0, place));
}

export function resumeModule(cartes, progression, aujourdhui, module) {
  const dans = cartes.filter((c) => c.module === module);
  let vues = 0, dues = 0, acquises = 0;
  for (const c of dans) {
    const e = progression.cartes[c.id];
    if (!e) continue;
    vues += 1;
    if (estDue(e, aujourdhui)) dues += 1;
    if (e.intervalle >= 7) acquises += 1; // revue avec succès sur au moins une semaine
  }
  return { total: dans.length, vues, dues, acquises, neuves: dans.length - vues };
}

// ---------- Exercice ----------
// Une carte jamais vue se découvre en flashcard. Ensuite on préfère l'exercice le plus actif
// que la carte permet : saisie de la commande, sinon QCM, sinon flashcard.
export function choisirExercice(carte, etat) {
  if (!etat) return "flashcard";
  if (carte.types.includes("saisie")) return "saisie";
  if (carte.types.includes("qcm")) return "qcm";
  return "flashcard";
}

const estCode = (r) => /^`[^`]+`\s*[.;]?$/.test(r);

export function melanger(liste, alea) {
  const t = [...liste];
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [t[i], t[j]] = [t[j], t[i]];
  }
  return t;
}

// QCM : la bonne réponse + 3 leurres, réponses d'autres cartes « qcm » de même nature (commande
// avec commande, phrase avec phrase), pris dans cet ordre pour être plausibles :
//   1. même thème (même section de la note) ;
//   2. même module, longueur la plus proche d'abord (une réponse bien plus longue se repère) ;
//   3. autres modules, longueur la plus proche.
// La ponctuation finale est retirée de tous les choix (un point ne doit pas trahir la réponse).
// Renvoie { choix: [textes], bonne: index }.
export const sansPointFinal = (r) => r.replace(/\s*[.;]\s*$/, "");

export function fabriquerQcm(carte, cartes, alea = Math.random, nb = 4) {
  // QCM généré par IA locale (qcm_ia.py) : bonne réponse résumée et leurres faits pour la carte.
  if (carte.qcm) {
    // Ponctuation finale retirée partout : un point sur la seule bonne réponse la trahirait.
    const bonne = sansPointFinal(carte.qcm.bonne);
    const choix = melanger([bonne, ...carte.qcm.leurres.slice(0, nb - 1).map(sansPointFinal)], alea);
    return { choix, bonne: choix.indexOf(bonne), ia: true };
  }
  const nature = estCode(carte.reponse);
  const bonne = sansPointFinal(carte.reponse);
  const norm = (s) => s.toLowerCase().replace(/[`*.\s]+/g, " ").trim();
  const vus = new Set([norm(bonne)]);
  // Leurres pris dans les réponses courtes des autres cartes (pas dans les résumés IA).
  const courte = (c) => !c.reponse.includes("\n") && c.reponse.length <= 90;
  const possibles = cartes.filter((c) => c.id !== carte.id && courte(c) && estCode(c.reponse) === nature);
  const proches = (liste) => melanger(liste, alea)
    .sort((a, b) => Math.abs(a.reponse.length - bonne.length) - Math.abs(b.reponse.length - bonne.length));
  const memeTheme = (c) => c.module === carte.module && carte.theme && c.theme === carte.theme;
  const ordre = [
    ...melanger(possibles.filter(memeTheme), alea),
    ...proches(possibles.filter((c) => c.module === carte.module && !memeTheme(c))),
    ...proches(possibles.filter((c) => c.module !== carte.module)),
  ];
  const leurres = [];
  for (const c of ordre) {
    if (leurres.length >= nb - 1) break;
    const texte = sansPointFinal(c.reponse);
    if (vus.has(norm(texte))) continue;
    vus.add(norm(texte));
    leurres.push(texte);
  }
  const choix = melanger([bonne, ...leurres], alea);
  return { choix, bonne: choix.indexOf(bonne) };
}

// Saisie : la réponse attendue est la commande entre backticks. On tolère les espaces en
// trop, le point final, les guillemets droits ou typographiques et un « $ » de prompt.
// La casse compte (une commande Linux est sensible à la casse).
export function commandeAttendue(reponse) {
  const m = reponse.match(/^`([^`]+)`/);
  return m ? m[1] : reponse;
}

export function normaliserCommande(s) {
  return s.trim()
    .replace(/^\$\s*/, "")
    .replace(/[\u201C\u201D\u00AB\u00BB]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s*[.;]\s*$/, "")
    .replace(/\(\)$/, "") // « rate » vaut « rate() »
    .replace(/\s+/g, " ");
}

export function verifierSaisie(tapee, carte) {
  return normaliserCommande(tapee) === normaliserCommande(commandeAttendue(carte.reponse));
}

// ---------- Réponse, série, XP ----------

// Enregistre une réponse : met à jour l'état SM-2 de la carte et l'XP du jour.
// Renvoie une nouvelle progression (on ne modifie pas l'objet reçu).
export function enregistrerReponse(progression, carteId, q, aujourdhui) {
  const p = structuredClone(progression);
  p.cartes[carteId] = sm2(p.cartes[carteId], q, aujourdhui);
  const gain = q >= 3 ? XP_BONNE : XP_RATEE;
  p.xp.total += gain;
  p.xp.parJour[aujourdhui] = (p.xp.parJour[aujourdhui] || 0) + gain;
  return p;
}

// À la fin d'une leçon : la série continue si la dernière leçon date d'hier, reste égale si
// elle date d'aujourd'hui, repart à 1 sinon.
// Gel de série : chaque jour manqué consomme un gel, s'il y en a assez pour tout le trou. Les
// jours gelés ne comptent pas dans la série. « gels » est absent des progressions d'avant : 0.
export function gelsNecessaires(serie, aujourdhui) {
  if (!serie.dernier) return 0;
  return Math.max(0, ecartJours(serie.dernier, aujourdhui) - 1);
}

export const leconsDuJour = (progression, aujourdhui) => (progression.lecons?.jour === aujourdhui ? progression.lecons.nb : 0);

export function terminerLecon(progression, aujourdhui) {
  const p = structuredClone(progression);
  p.lecons = { jour: aujourdhui, nb: leconsDuJour(progression, aujourdhui) + 1 };
  const s = p.serie;
  if (s.dernier === aujourdhui) return p;
  const manques = gelsNecessaires(s, aujourdhui);
  const gels = s.gels ?? 0;
  const continue_ = s.dernier && ecartJours(s.dernier, aujourdhui) >= 1 && manques <= gels;
  s.gels = continue_ ? gels - manques : gels;
  s.jours = continue_ ? s.jours + 1 : 1;
  if (s.jours % JOURS_PAR_GEL === 0 && s.gels < GELS_MAX) {
    s.gels += 1;
    s.gelGagneLe = aujourdhui;
  }
  s.record = Math.max(s.record, s.jours);
  s.dernier = aujourdhui;
  return p;
}

// Série affichée : perdue si plus de jours ont été manqués qu'il n'y a de gels.
export function serieActuelle(progression, aujourdhui) {
  const { jours, dernier, gels = 0 } = progression.serie;
  if (!dernier) return 0;
  return gelsNecessaires(progression.serie, aujourdhui) <= gels ? jours : 0;
}

export function objectifDuJour(progression, aujourdhui) {
  const fait = progression.xp.parJour[aujourdhui] || 0;
  return { fait, objectif: progression.objectifXp, atteint: fait >= progression.objectifXp };
}
