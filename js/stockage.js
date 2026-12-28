// stockage.js : sauvegarde de la progression dans le navigateur (localStorage), export et
// import en JSON. Le stockage est passé en paramètre pour pouvoir le tester sans navigateur.

import { dateValide } from "./echeance.js";
import { ecartJours, progressionVide, VERSION_PROGRESSION } from "./moteur.js";

export const CLE = "devops-drill:progression";

// Vérifie la forme d'une progression avant de l'accepter (import d'un fichier, données
// abîmées) : on refuse plutôt que d'écraser une bonne progression par une mauvaise.
export function valider(p) {
  if (!p || typeof p !== "object") return "ce n'est pas un objet JSON";
  if (p.version !== VERSION_PROGRESSION) return `version ${p.version} inconnue (attendue : ${VERSION_PROGRESSION})`;
  if (!p.cartes || typeof p.cartes !== "object") return "champ « cartes » absent";
  for (const [id, e] of Object.entries(p.cartes)) {
    if (typeof e?.rep !== "number" || typeof e?.ef !== "number" || typeof e?.due !== "string") {
      return `état de la carte ${id} invalide`;
    }
  }
  if (!p.serie || !p.xp || typeof p.objectifXp !== "number") return "champs « serie », « xp » ou « objectifXp » absents";
  // champs ajoutés en V2 : facultatifs, pour accepter les progressions et exports d'avant
  if (p.serie.gels !== undefined && !(Number.isInteger(p.serie.gels) && p.serie.gels >= 0)) return "nombre de gels invalide";
  if (p.badges !== undefined && (p.badges === null || typeof p.badges !== "object")) return "champ « badges » invalide";
  if (p.examens !== undefined && !(Array.isArray(p.examens) && p.examens.every((e) => typeof e?.jour === "string" && Array.isArray(e.questions)))) return "historique des examens invalide";
  if (p.lecons !== undefined && !(typeof p.lecons?.jour === "string" && Number.isInteger(p.lecons.nb))) return "nombre de leçons invalide";
  if (p.dateExamen !== undefined && p.dateExamen !== null && !dateValide(p.dateExamen)) return "date d'examen invalide";
  return null;
}

export const CLE_SECOURS = "devops-drill:secours";     // dernière progression lue sans erreur
export const CLE_ILLISIBLE = "devops-drill:illisible"; // texte abîmé, gardé pour réparation à la main

function lire(brut) {
  try {
    const p = JSON.parse(brut);
    return valider(p) === null ? p : null;
  } catch {
    return null;
  }
}

// Lit la progression au démarrage. Renvoie { progression, etat } :
//   « ok » ; « vide » (première visite) ; « secours » (données abîmées, copie restaurée) ;
//   « perdue » (données abîmées, pas de copie valable).
// Chaque lecture réussie renouvelle la copie de secours. Un texte illisible est mis de côté : la
// prochaine sauvegarde l'écraserait.
export function ouvrir(stockage = globalThis.localStorage) {
  const poser = (cle, texte) => { try { stockage.setItem(cle, texte); } catch { /* stockage plein */ } };
  const brut = stockage?.getItem(CLE);
  const secours = () => lire(stockage?.getItem(CLE_SECOURS));
  const p = brut ? lire(brut) : null;
  if (p) {
    poser(CLE_SECOURS, brut);
    return { progression: p, etat: "ok" };
  }
  if (brut) poser(CLE_ILLISIBLE, brut);
  const copie = secours();
  if (copie) return { progression: copie, etat: "secours" };
  return { progression: progressionVide(), etat: brut ? "perdue" : "vide" };
}

// Rappel d'export : les données ne vivent que sur cet appareil. Utile à partir de 30 cartes vues,
// puis tous les 14 jours.
export const CLE_EXPORT = "devops-drill:export";
export const JOURS_ENTRE_EXPORTS = 14;

export function rappelExport(progression, aujourdhui, dernier) {
  if (Object.keys(progression.cartes).length < 30) return null;
  if (!dernier) return "jamais";
  return ecartJours(dernier, aujourdhui) >= JOURS_ENTRE_EXPORTS ? "ancien" : null;
}

export function sauver(progression, stockage = globalThis.localStorage) {
  stockage.setItem(CLE, JSON.stringify(progression));
}

// Examen en cours, à part de la progression : si le téléphone ferme l'app, on peut le reprendre.
export const CLE_EXAMEN = "devops-drill:examen";

export function sauverExamenEnCours(examen, stockage = globalThis.localStorage) {
  if (examen) stockage.setItem(CLE_EXAMEN, JSON.stringify(examen));
  else stockage.removeItem(CLE_EXAMEN);
}

export function chargerExamenEnCours(stockage = globalThis.localStorage) {
  try {
    const e = JSON.parse(stockage.getItem(CLE_EXAMEN));
    return e && typeof e.fin === "number" && Array.isArray(e.questions) && e.questions.length ? e : null;
  } catch {
    return null;
  }
}

export function exporter(progression) {
  return JSON.stringify({ ...progression, exporte: new Date().toISOString() }, null, 1);
}

// Renvoie { progression } si le texte est valide, sinon { erreur }.
export function importer(texte) {
  let p;
  try {
    p = JSON.parse(texte);
  } catch {
    return { erreur: "fichier illisible (JSON invalide)" };
  }
  delete p?.exporte;
  const erreur = valider(p);
  return erreur ? { erreur } : { progression: p };
}
