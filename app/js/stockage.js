// stockage.js : sauvegarde de la progression dans le navigateur (localStorage), export et
// import en JSON. Le stockage est passé en paramètre pour pouvoir le tester sans navigateur.

import { progressionVide, VERSION_PROGRESSION } from "./moteur.js";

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
  return null;
}

export function charger(stockage = globalThis.localStorage) {
  const brut = stockage?.getItem(CLE);
  if (!brut) return progressionVide();
  try {
    const p = JSON.parse(brut);
    return valider(p) === null ? p : progressionVide();
  } catch {
    return progressionVide();
  }
}

export function sauver(progression, stockage = globalThis.localStorage) {
  stockage.setItem(CLE, JSON.stringify(progression));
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
