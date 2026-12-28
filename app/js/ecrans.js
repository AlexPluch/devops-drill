// ecrans.js : le HTML du parcours d'un module et des succès. Fonctions pures : elles reçoivent
// des données et renvoient du texte HTML ; app.js l'affiche et branche les boutons.

import { echapper } from "./md.js";
import { icone, iconeModule } from "./icones.js";
import { mascotte } from "./mascotte.js";

// Une couleur par module (texte blanc lisible dessus, contraste d'au moins 4,5).
const TEINTES = {
  "01": "#2563eb", "02": "#c2410c", "03": "#7c3aed", "04": "#0f766e", "05": "#be185d",
  "06": "#475569", "07": "#0369a1", "08": "#4338ca", "09": "#4d7c0f", 10: "#15803d", 11: "#b45309", 12: "#a21caf", 13: "#0e7490", 14: "#b91c1c",
};
export const teinte = (id) => `--teinte:${TEINTES[id.slice(0, 2)] ?? "#2563eb"}`;

const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const DECALAGES = [0, 1, 2, 1, 0, -1, -2, -1]; // le chemin serpente de gauche à droite
const DIT = { maitrisee: "maîtrisée", faite: "faite", "en-cours": "en cours", "a-venir": "à venir" };

export function vueParcours({ module, nom, etapes, dues }) {
  const faites = etapes.filter((e) => e.statut === "faite" || e.statut === "maitrisee").length;
  const noeuds = etapes.map((e, i) => {
    const d = DECALAGES[i % DECALAGES.length];
    const dessin = e.statut === "maitrisee" ? icone("trophee", 32) : e.statut === "faite" ? icone("juste", 34)
      : e.statut === "en-cours" ? icone("jouer", 32) : iconeModule(module, 28);
    return `<li class="etape ${e.statut}" style="--d:${d}">
      <button class="noeud" data-etape="${i}" aria-label="${echapper(e.titre)}, ${DIT[e.statut]}, ${e.vues} cartes vues sur ${e.cartes.length}${e.dues ? `, ${e.dues} à revoir` : ""}">
        ${dessin}${e.dues ? `<span class="pastille">${e.dues}</span>` : ""}</button>
      ${e.statut === "en-cours" ? `<span class="compagnon ${d > 0 ? "gauche" : ""}">${mascotte("neutre", 76)}</span>` : ""}
      <span class="titre" aria-hidden="true">${echapper(e.titre)}${e.vues && e.vues < e.cartes.length ? ` · ${e.vues}/${e.cartes.length}` : ""}</span>
    </li>`;
  }).join("");
  return `<div class="page-parcours" style="${teinte(module)}">
    <header class="banniere">
      <button class="quitter" id="retour" aria-label="Retour à l'accueil">${icone("retour", 26)}</button>
      <div><h1>${echapper(nom)}</h1><span>${faites} / ${etapes.length} étapes</span></div>
      <div class="jauge"><i style="width:${pct(faites, etapes.length)}%"></i></div>
    </header>
    ${dues ? `<button class="bouton principal" id="reviser">${icone("cartes")} Réviser ${dues} carte${dues > 1 ? "s" : ""}</button>` : ""}
    <ol class="chemin">${noeuds}</ol>
  </div>`;
}

const jour = (d) => d.split("-").reverse().join("/");

function carteBadge(b) {
  const dessin = b.genre === "competence" ? icone("diplome", 30) : b.genre === "maitrise" ? icone("trophee", 30) : iconeModule(b.module, 30);
  const detail = b.date ? `Gagné le ${jour(b.date)}` : `${Math.floor(b.avancement * 100)} %`;
  return `<li class="badge-carte ${b.date ? "gagne" : ""}" style="${b.module ? teinte(b.module) : ""}">
    <span class="medaillon">${dessin}</span><b>${b.cp ? `CP ${b.cp} · ` : ""}${echapper(b.nom)}</b><span>${detail}</span>
    ${b.date ? "" : `<span class="jauge"><i style="width:${Math.floor(b.avancement * 100)}%"></i></span>`}</li>`;
}

export function vueSucces({ badges, serie, record, gels, gelsMax, paliers, prochain }) {
  const groupe = (titre, explication, genres) => {
    const siens = badges.filter((b) => genres.includes(b.genre));
    return siens.length ? `<h2>${titre} · ${siens.filter((b) => b.date).length}/${siens.length}</h2><p class="discret">${explication}</p>
      <ul class="badges">${siens.map(carteBadge).join("")}</ul>` : "";
  };
  return `<header class="entete"><button class="quitter" id="retour" aria-label="Retour à l'accueil">${icone("retour", 26)}</button><h1>Succès</h1><span class="rond"></span></header>
    <section class="carte">
      <div class="paliers">${paliers.map((p) => `<span class="palier ${record >= p ? "gagne" : ""}">${icone("flamme", 28)}<b>${p}</b></span>`).join("")}</div>
      <p class="sans-marge">${prochain ? `Série de ${serie} j. Prochain palier : ${prochain} jours.` : `Série de ${serie} j. Tous les paliers sont passés !`}</p>
      <p class="sans-marge ligne-gel">${icone("flocon", 26)} <span><b>${gels} gel${gels > 1 ? "s" : ""} sur ${gelsMax}.</b> Un gel protège ta série un jour sans leçon. Tu en gagnes un tous les 7 jours.</span></p>
    </section>
    ${groupe("Modules", "Exploré : toutes les cartes vues. Maîtrisé : 80 % acquises.", ["module", "maitrise"])}
    ${groupe("Compétences RNCP", "80 % des cartes de la compétence acquises.", ["competence"])}`;
}
