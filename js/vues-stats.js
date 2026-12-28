// vues-stats.js : le HTML du tableau de bord. Fonctions pures.

import { echapper, rendre } from "./md.js";
import { icone } from "./icones.js";
import { mascotte } from "./mascotte.js";

const date = (jour) => { const [a, m, j] = jour.split("-").map(Number); return new Date(a, m - 1, j); };
const dit = (jour, options) => date(jour).toLocaleDateString("fr-FR", options);
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);

export const detailJour = ({ jour, xp }) => `${dit(jour, { weekday: "long", day: "numeric", month: "long" })} : ${xp ? `${xp} XP` : "pas de leçon"}`;

function grille(jours, objectif) {
  const actifs = jours.filter((j) => j.xp).length;
  const mois = [];
  for (let i = 0; i < jours.length; i += 7) {
    const nom = dit(jours[i].jour, { month: "short" });
    mois.push(i && nom === dit(jours[i - 7].jour, { month: "short" }) ? "" : nom);
  }
  // un mois qui n'a qu'une colonne avant le suivant n'a pas la place de son nom
  const noms = mois.map((n, i) => (n && mois[i + 1] ? "" : n));
  return `<section class="carte">
    <h2>Activité</h2>
    <div class="activite">
      <div class="mois" aria-hidden="true">${noms.map((n) => `<span>${n}</span>`).join("")}</div>
      <div class="grille" id="grille" role="img" aria-label="${actifs} jours avec une leçon sur les ${jours.length / 7} dernières semaines">
        ${jours.map((j, i) => (j.futur ? "<i class=\"futur\"></i>" : `<i class="n${j.niveau}" data-jour="${i}" title="${echapper(detailJour(j))}"></i>`)).join("")}</div>
    </div>
    <p class="discret sans-marge legende"><span id="detail-jour" aria-live="polite">Touche un jour pour le détail.</span>
      <span class="echelle" aria-hidden="true">0 ${[0, 1, 2, 3, 4].map((n) => `<i class="n${n}"></i>`).join("")} ${2 * objectif} XP</span></p>
  </section>`;
}

function barres(jours) {
  const max = Math.max(1, ...jours.map((j) => j.nb));
  const total = jours.reduce((s, j) => s + j.nb, 0);
  return `<section class="carte">
    <h2>Révisions à venir</h2>
    ${total ? `<ol class="barres">${jours.map((j, i) => `<li><b>${j.nb}</b><i style="height:${(80 * j.nb) / max}px"></i>
      <span>${i ? dit(j.jour, { weekday: "short" }) : "auj."}</span></li>`).join("")}</ol>` : "<p class=\"discret sans-marge\">Aucune carte à revoir dans les 7 jours. Une leçon en ajoutera.</p>"}
  </section>`;
}

export function vueTableau({ resume, jours, objectif, prevues, competences, conseil, faibles = [], objectifs = [] }) {
  const tuile = (valeur, nom) => `<div class="chiffre"><b>${valeur.toLocaleString("fr-FR")}</b><span>${nom}</span></div>`;
  return `<header class="entete"><button class="quitter" id="retour" aria-label="Retour à l'accueil">${icone("retour", 26)}</button><h1>Tableau de bord</h1><span class="rond"></span></header>
    <section class="chiffres" aria-label="Résumé">
      ${tuile(resume.vues, `cartes vues sur ${resume.total}`)}${tuile(resume.acquises, "cartes acquises")}
      ${tuile(resume.joursActifs, "jours de leçon")}${tuile(resume.xp, "XP au total")}
    </section>
    ${conseil ? `<div class="dialogue">${mascotte("pense", 88)}<p class="bulle">${resume.vues ? "À renforcer" : "Pour commencer"} : la CP ${conseil.cp}. Touche-la plus bas, je te prépare une leçon.</p></div>` : ""}
    ${grille(jours, objectif)}
    ${barres(prevues)}
    ${faibles.length ? `<section class="carte"><h2>Points faibles · ${faibles.length}</h2>
      <p class="discret sans-marge">Ratées au moins deux fois et pas encore acquises.</p>
      <ul class="faibles">${faibles.slice(0, 5).map((c) => `<li class="md">${rendre(c.question)}</li>`).join("")}</ul>
      <button class="bouton" id="faibles">${icone("cible")} Les travailler</button></section>` : ""}
    <section class="carte"><h2>Objectif du jour</h2>
      <div class="objectifs" role="group" aria-label="Objectif d'XP par jour">${objectifs.map((o) => `<button class="bouton" data-objectif="${o}" aria-pressed="${o === objectif}"><b>${o}</b> XP</button>`).join("")}</div>
      <p class="discret sans-marge">Une bonne réponse vaut 10 XP : ${objectif} XP, c'est environ ${Math.ceil(objectif / 10)} cartes.</p></section>
    <h2>Compétences RNCP</h2>
    <p class="discret">Touche une compétence pour t'entraîner dessus.</p>
    <ul class="modules">${competences.map((c) => `<li><button class="module competence ${conseil?.cp === c.cp ? "conseil" : ""}" data-cp="${c.cp}" ${c.total ? "" : "disabled"}>
      <span class="nom">CP ${c.cp} · ${echapper(c.nom)}</span>${c.dues ? `<span class="badge">${c.dues} à revoir</span>` : ""}
      <span class="detail">${c.total ? `${c.vues}/${c.total} vues · ${c.acquises} acquises` : "Pas encore de cartes"}</span>
      ${c.total ? `<span class="jauge"><i style="width:${pct(c.acquises, c.total)}%"></i></span>` : ""}
    </button></li>`).join("")}</ul>`;
}
