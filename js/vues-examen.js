// vues-examen.js : le HTML de l'examen blanc (départ, question, bilan). Fonctions pures.

import { echapper, rendre } from "./md.js";
import { icone } from "./icones.js";
import { mascotte } from "./mascotte.js";
import { boutonEcoute } from "./parole.js";
import { NOTES_EXAMEN, formaterTemps } from "./examen.js";

export const ACTIVITES = {
  1: "Automatiser le déploiement d'une infrastructure dans le cloud",
  2: "Déployer en continu une application",
  3: "Superviser les services déployés",
};
const jour = (d) => d.split("-").reverse().join("/");
const retour = `<button class="quitter" id="retour" aria-label="Retour">${icone("retour", 26)}</button>`;
const jauge = (score) => `<div class="jauge"><i style="width:${score ?? 0}%"></i></div>`;

export function vueDepart({ nb, minutes, eclair, historique, reste }) {
  return `<header class="entete">${retour}<h1>Examen blanc</h1><span class="rond"></span></header>
    <div class="dialogue">${mascotte("neutre", 88)}<p class="bulle">Je joue le jury. Réponds à voix haute, comme le jour J.</p></div>
    <section class="carte">
      <h2>Entretien technique du titre RNCP</h2>
      <ul class="consignes">
        <li>${icone("cartes")}<span><b>${nb} questions</b>, réparties sur les compétences du référentiel, dont une sur ton projet pour chacune.</span></li>
        <li>${icone("chrono")}<span><b>${minutes} minutes</b> au total. Le temps continue si tu quittes l'app.</span></li>
        <li>${icone("micro")}<span>Réponds <b>à voix haute</b>, puis compare avec ta note.</span></li>
        <li>${icone("cible")}<span>Note-toi honnêtement : une question ratée revient demain dans tes révisions.</span></li>
      </ul>
    </section>
    <button class="bouton principal grand" id="commencer">${icone("jouer")} ${reste ? `Reprendre (${formaterTemps(reste)})` : "Commencer"}</button>
    ${reste ? "" : `<button class="bouton" id="eclair">${icone("eclair")} Entretien éclair · ${eclair.nb} questions, ${eclair.minutes} min</button>`}
    ${historique.length ? `<h2>Mes examens</h2><ul class="historique">${historique.map((e) => `<li><button class="module ligne-examen" data-examen="${e.index}">
      <b>${e.score} %</b><span>${jour(e.jour)}</span><span class="discret">${e.traitees}/${e.total} traitées</span></button></li>`).join("")}</ul>` : ""}`;
}

export function vueQuestion({ carte, competence, numero, total, reponse }) {
  return `<div class="barre-seance">
      <button class="quitter" id="quitter" aria-label="Abandonner l'examen">${icone("fermer")}</button>
      <div class="jauge"><i style="width:${Math.round((100 * (numero - 1)) / total)}%"></i></div>
      <span class="chrono" id="chrono" role="timer" aria-live="off"></span>
    </div>
    <article class="carte avec-mascotte">
      <span class="perchoir">${mascotte(reponse ? "neutre" : "pense", 72)}</span>
      <span class="contexte">Question ${numero} sur ${total}<br>CP ${competence.cp} · ${echapper(competence.nom)}</span>
      <div class="question md">${rendre(carte.question)}</div>
      ${reponse ? `<div class="reponse md">${rendre(carte.reponse)}</div>` : ""}
      ${boutonEcoute(carte, reponse)}
    </article>
    <div class="pousse"></div>
    ${reponse ? `<p class="discret centre">Ta réponse à voix haute était…</p>
    <div class="rangee notes">
      <button class="bouton ko" data-note="${NOTES_EXAMEN.rate}">Ratée</button>
      <button class="bouton moyen" data-note="${NOTES_EXAMEN.partiel}">Partielle</button>
      <button class="bouton ok" data-note="${NOTES_EXAMEN.reussi}">Réussie</button>
    </div>` : `<button class="bouton principal" id="voir">J'ai répondu, voir la note</button>`}`;
}

function liste(titre, cartes) {
  return cartes.length ? `<h2>${titre} · ${cartes.length}</h2>${cartes.map((c) => `<details class="carte revoir">
      <summary class="md">${rendre(c.question)}</summary>
      <div class="reponse md">${rendre(c.reponse)}</div>
      <a href="${echapper(c.cours)}" target="_blank" rel="noopener">Revoir le cours</a>
    </details>`).join("")}` : "";
}

// precedent : score de l'examen d'avant, ou null. gains : bandeaux déjà mis en forme.
export function vueBilan({ examen, bilan, carteDe, precedent, gains = "" }) {
  const cartes = (ids) => ids.map(carteDe).filter(Boolean); // une carte a pu disparaître des notes
  const ecart = precedent === null ? "" : bilan.score === precedent ? "Même score que la fois d'avant."
    : `${bilan.score > precedent ? "+" : "−"}${Math.abs(bilan.score - precedent)} points par rapport à la fois d'avant.`;
  const mesurees = bilan.parCompetence.filter((c) => c.score !== null);
  const complet = examen.questions.length > 11; // un entretien éclair ne peut pas couvrir les 11 compétences
  const plusBas = Math.min(...mesurees.map((c) => c.score));
  const faibles = plusBas < 100 ? mesurees.filter((c) => c.score === plusBas) : [];
  return `<section class="carte fin">
      ${mascotte(bilan.score >= 50 ? "fete" : "content", 120)}
      <h1>${bilan.score} %</h1>
      <p class="sans-marge">${bilan.traitees} questions traitées sur ${bilan.total}, en ${Math.max(1, Math.round(examen.duree / 60000))} min.</p>
      ${ecart ? `<p class="discret sans-marge">${ecart}</p>` : ""}
    </section>
    ${gains}
    <section class="carte">
      <h2>Par compétence</h2>
      ${bilan.parActivite.filter((a) => complet || a.score !== null).map((a) => `<h3>${ACTIVITES[a.at] ?? `Activité ${a.at}`} · ${a.score === null ? "non couverte" : `${a.score} %`}</h3>
        <ul class="scores">${bilan.parCompetence.filter((c) => c.at === a.at && (complet || c.score !== null)).map((c) => `<li class="${faibles.includes(c) ? "faible" : ""}">
          <span>CP ${c.cp} · ${echapper(c.nom)}</span><b>${c.score === null ? "non couverte" : `${c.score} %`}</b>${c.score === null ? "" : jauge(c.score)}</li>`).join("")}</ul>`).join("")}
    </section>
    ${faibles.length ? `<button class="bouton" data-cp="${faibles[0].cp}">${icone("cible")} Travailler la CP ${faibles[0].cp}</button>` : ""}
    ${liste("Ratées, à revoir demain", cartes(bilan.ratees))}
    ${liste("Partielles", cartes(bilan.partielles))}
    ${liste("Non traitées", cartes(bilan.nonTraitees))}
    <button class="bouton principal" id="retour">Continuer</button>`;
}
