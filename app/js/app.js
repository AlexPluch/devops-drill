// app.js : les trois écrans (accueil, séance, fin) et le branchement sur le moteur.
// Tout l'affichage passe par rendre() (Markdown échappé) ou textContent : jamais de HTML brut
// venu des cartes.

import * as M from "./moteur.js";
import * as S from "./stockage.js";
import { rendre, rendreLigne, echapper } from "./md.js";
import * as P from "./parcours.js";
import * as R from "./recompenses.js";
import { vueEcheance, vueParcours, vueSucces, teinte } from "./ecrans.js";
import * as X from "./examen.js";
import { vueDepart, vueQuestion, vueBilan } from "./vues-examen.js";
import * as T from "./statistiques.js";
import { vueTableau, detailJour } from "./vues-stats.js";
import { fabriquerTrou, tourDeTrou, TROU } from "./trous.js";
import * as E from "./echeance.js";
import { chercher } from "./recherche.js";
import { boutonEcoute, dire, taire } from "./parole.js";
import { brancherClavier } from "./clavier.js";
import { icone, iconeModule } from "./icones.js";
import { mascotte } from "./mascotte.js";
import { jouer, confettis, sonActif, basculerSon } from "./effets.js";

const app = document.getElementById("app");
const SITE = "https://alexpluch.github.io/devops-notes-site/";
let donnees = null;      // { modules, cartes }
const ouverture = S.ouvrir();
let progression = ouverture.progression;
const aujourdhui = () => M.jourLocal();

// ---------- Utilitaires ----------
const h = (html) => { taire(); app.innerHTML = html; app.scrollTop = 0; window.scrollTo(0, 0); };
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const nomModule = (id) => id.replace(/^(\d+) - /, "$1 · ");
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

function sauver() {
  try { S.sauver(progression); } catch { /* stockage plein ou interdit : l'app continue */ }
}

const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];
const bulle = (humeur, texte, taille = 88) => `<div class="dialogue">${mascotte(humeur, taille)}<p class="bulle">${echapper(texte)}</p></div>`;

// Ce que dit la mascotte. Jamais de reproche : une erreur est une carte à revoir, c'est tout.
const MOTS = {
  juste: ["Exit code 0 !", "Pipeline vert !", "Build réussi !", "Déployé !", "200 OK !"],
  faux: ["Presque ! On la revoit à la fin.", "Pas grave, on relance le job.", "Un petit rollback et ça repart."],
};

function boutonSon() {
  const on = sonActif();
  return `<button class="rond" id="son" aria-label="${on ? "Couper le son" : "Activer le son"}">${icone(on ? "son" : "muet")}</button>`;
}

function brancherSon() {
  document.getElementById("son").onclick = () => {
    basculerSon();
    document.getElementById("son").outerHTML = boutonSon();
    brancherSon();
    document.getElementById("son").focus();
  };
}

// Bouton « Écouter » : un seul gestionnaire, quel que soit l'écran.
app.addEventListener("click", (e) => {
  const bouton = e.target.closest("[data-dire]");
  if (bouton) dire(bouton.dataset.dire);
});

// ---------- Navigation ----------
// Le bouton « retour » du téléphone ferme l'app s'il n'y a rien dans l'historique. Tout écran
// autre que l'accueil y ajoute donc une entrée (une seule) ; « retour » ramène à l'accueil, ou au
// parcours si on quitte une leçon de module.
function entrerEcran() {
  if (!history.state?.ecran) history.pushState({ ecran: true }, "");
}

function versAccueil() {
  if (history.state?.ecran) history.back(); // déclenche popstate, qui affiche l'accueil
  else accueil();
}

const confirmerSortie = () => confirm("Quitter la leçon ? Les réponses déjà données sont gardées.");

function sortirDeSeance() {
  const retour = seance?.retour ?? versAccueil;
  seance = null;
  retour();
}

window.addEventListener("popstate", () => {
  if (examen) {
    if (!confirmerAbandon()) return entrerEcran();
    abandonnerExamen();
    return accueil();
  }
  if (!seance) return accueil();
  if (!confirmerSortie()) return entrerEcran(); // on reste : l'entrée consommée est remise
  sortirDeSeance();
});

// ---------- Accueil ----------
function motDAccueil(serie, obj, dues) {
  if (serie && M.gelsNecessaires(progression.serie, aujourdhui())) return "Ta série est protégée par un gel. Une leçon et elle repart !";
  if (obj.atteint) return "Objectif du jour atteint. Le reste, c'est du bonus !";
  if (obj.fait) return `Encore ${obj.objectif - obj.fait} XP et l'objectif du jour est atteint.`;
  if (dues) return `${pluriel(dues, "carte")} à revoir aujourd'hui. On s'y met ?`;
  return serie ? "Prêt pour la leçon du jour ?" : "Une première leçon pour lancer la série ?";
}

function accueil() {
  const j = aujourdhui();
  const serie = M.serieActuelle(progression, j);
  const obj = M.objectifDuJour(progression, j);
  const tout = M.composerLecon(donnees.cartes, progression, j, { equilibre: true });
  const faibles = T.pointsFaibles(donnees.cartes, progression).length;
  const duesTotal = donnees.cartes.filter((c) => M.estDue(progression.cartes[c.id], j)).length;

  const modules = donnees.modules.map((m) => {
    const r = M.resumeModule(donnees.cartes, progression, j, m.id);
    const badge = r.dues ? `<span class="badge">${r.dues} à revoir</span>`
      : r.neuves ? `<span class="badge">${pluriel(r.neuves, "nouvelle")}</span>`
      : `<span class="badge vide">à jour</span>`;
    return `<li><button class="module" data-module="${echapper(m.id)}" style="${teinte(m.id)}">
      <span class="tuile">${iconeModule(m.id, 28)}</span>
      <span class="nom">${echapper(nomModule(m.id))}</span>${badge}
      <span class="detail">${r.vues}/${r.total} vues · ${r.acquises} acquises</span>
      <span class="jauge"><i style="width:${pct(r.acquises, r.total)}%"></i></span>
    </button></li>`;
  }).join("");

  h(`
    <header class="entete"><h1>DevOps Drill</h1><span class="actions"><button class="rond" id="tableau" aria-label="Tableau de bord">${icone("courbe", 26)}</button><button class="rond" id="succes" aria-label="Succès">${icone("trophee", 26)}</button>${boutonSon()}</span></header>
    ${bandeaux(j)}
    <section class="compteurs" aria-label="Ta progression">
      <div class="compteur serie ${serie ? "" : "eteinte"}">${icone("flamme", 34)}<div><b>${serie} j</b><span>record ${progression.serie.record} j</span></div>
        <span class="gels" aria-label="${pluriel(progression.serie.gels ?? 0, "gel")} de série">${icone("flocon", 20)} ${progression.serie.gels ?? 0} / ${M.GELS_MAX}</span></div>
      <div class="compteur xp">${icone("eclair", 34)}<div><b>${obj.fait} / ${obj.objectif}</b><span>XP du jour</span></div>
        <div class="jauge ${obj.atteint ? "ok" : ""}"><i style="width:${Math.min(100, pct(obj.fait, obj.objectif))}%"></i></div></div>
    </section>
    ${bulle(obj.atteint ? "content" : "neutre", motDAccueil(serie, obj, duesTotal))}
    <button class="bouton principal grand" id="lecon-jour" ${tout.length ? "" : "disabled"}>
      ${tout.length ? `${icone("jouer")} Leçon du jour` : "Tout est à jour, reviens demain"}
    </button>
    ${vueEcheance(E.echeance(donnees.cartes, progression, j))}
    ${donnees.competences?.length ? `<button class="bouton" id="examen">${icone("micro")} Examen blanc RNCP</button>` : ""}
    ${faibles >= 3 ? `<button class="bouton" id="faibles">${icone("cible")} Points faibles · ${pluriel(faibles, "carte")}</button>` : ""}
    <div class="titre-action"><h2>Modules</h2><button class="lien-bouton" id="rechercher">${icone("loupe", 20)} Rechercher</button></div>
    <ul class="modules">${modules}</ul>
    <footer class="discret">
      <p>${donnees.cartes.length} cartes. Elles viennent de mes notes de formation et de quiz écrits pour l'app. <a href="${SITE}" target="_blank" rel="noopener">Le site des cours</a></p>
      <p><button class="lien-bouton" id="exporter">Exporter ma progression</button> ·
         <button class="lien-bouton" id="importer">Importer</button>
         <input type="file" id="fichier" accept="application/json" hidden></p>
    </footer>`);

  brancherSon();
  brancherBandeaux();
  brancherEcheance();
  document.getElementById("rechercher").onclick = () => recherche();
  const boutonFaibles = document.getElementById("faibles");
  if (boutonFaibles) boutonFaibles.onclick = demarrerFaibles;
  document.getElementById("lecon-jour").onclick = () => demarrer(null);
  app.querySelectorAll(".module").forEach((b) => { b.onclick = () => parcours(b.dataset.module); });
  document.getElementById("succes").onclick = succes;
  document.getElementById("tableau").onclick = tableau;
  const boutonExamen = document.getElementById("examen");
  if (boutonExamen) boutonExamen.onclick = departExamen;
  document.getElementById("exporter").onclick = exporter;
  document.getElementById("importer").onclick = () => document.getElementById("fichier").click();
  document.getElementById("fichier").onchange = importer;
}

// Réglage de la date d'examen, sous la carte « Examen » de l'accueil.
function brancherEcheance() {
  const champ = document.getElementById("date-examen");
  const regler = (date) => { progression = { ...progression, dateExamen: date }; sauver(); accueil(); };
  document.getElementById("regler-date").onclick = () => {
    const reglage = document.getElementById("reglage-date");
    reglage.hidden = !reglage.hidden;
    document.getElementById("regler-date").setAttribute("aria-expanded", String(!reglage.hidden));
    if (!reglage.hidden) champ.focus();
  };
  document.getElementById("valider-date").onclick = () => { if (E.dateValide(champ.value)) regler(champ.value); };
  const sans = document.getElementById("sans-date");
  if (sans) sans.onclick = () => regler(null);
}

// Messages en haut de l'accueil : nouvelle version, données réparées, rappel d'export.
let versionPrete = false;
let messageOuverture = { secours: "Ta progression était illisible : la copie de secours a été restaurée. Il manque peut-être ta dernière séance.",
  perdue: "Ta progression était illisible et il n'y avait pas de copie de secours. Si tu as un export, importe-le en bas de cette page." }[ouverture.etat] ?? "";

function dernierExport() {
  try { return localStorage.getItem(S.CLE_EXPORT); } catch { return null; }
}

function bandeaux(j) {
  const rappel = S.rappelExport(progression, j, dernierExport());
  const bandeau = (genre, texte, id, action) => `<div class="bandeau ${genre}" role="status"><span>${texte}</span><button class="lien-bouton" id="${id}">${action}</button></div>`;
  return (versionPrete ? bandeau("info", "Une nouvelle version est prête.", "recharger", "Recharger") : "")
    + (messageOuverture ? bandeau("alerte", messageOuverture, "compris", "Compris") : "")
    + (rappel ? bandeau("info", rappel === "jamais" ? "Ta progression n'existe que sur cet appareil." : "Ton dernier export date de plus de deux semaines.", "exporter-vite", "Exporter") : "");
}

function brancherBandeaux() {
  const sur = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; };
  sur("recharger", () => location.reload());
  sur("compris", () => { messageOuverture = ""; accueil(); });
  sur("exporter-vite", () => { exporter(); accueil(); });
}

function exporter() {
  const blob = new Blob([S.exporter(progression)], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob), download: `devops-drill-${aujourdhui()}.json`,
  });
  a.click();
  URL.revokeObjectURL(a.href);
  try { localStorage.setItem(S.CLE_EXPORT, aujourdhui()); } catch { /* le rappel reviendra */ }
}

async function importer(e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = S.importer(await f.text());
  if (r.erreur) { alert(`Import refusé : ${r.erreur}. Ta progression actuelle est intacte.`); return; }
  if (!confirm("Remplacer ta progression actuelle par celle du fichier ?")) return;
  progression = r.progression;
  sauver();
  accueil();
}

// ---------- Parcours d'un module, succès ----------
function parcours(module) {
  entrerEcran();
  const j = aujourdhui();
  const etapes = P.etatDuParcours(P.etapesDuModule(donnees.cartes, module), progression, j);
  h(vueParcours({ module, nom: nomModule(module), etapes, dues: M.resumeModule(donnees.cartes, progression, j, module).dues }));
  document.getElementById("retour").onclick = versAccueil;
  const reviser = document.getElementById("reviser");
  if (reviser) reviser.onclick = () => demarrer(module);
  app.querySelectorAll(".noeud").forEach((b) => { b.onclick = () => demarrerEtape(module, etapes[b.dataset.etape]); });
  if (etapes.findIndex((e) => e.statut === "en-cours") > 2) app.querySelector(".etape.en-cours").scrollIntoView({ block: "center" });
}

function succes() {
  entrerEcran();
  const serie = M.serieActuelle(progression, aujourdhui());
  h(vueSucces({
    badges: R.listerBadges(donnees, progression), serie, record: progression.serie.record,
    gels: progression.serie.gels ?? 0, gelsMax: M.GELS_MAX, paliers: R.PALIERS, prochain: R.prochainPalier(serie),
  }));
  document.getElementById("retour").onclick = versAccueil;
}

// ---------- Tableau de bord ----------
function tableau() {
  entrerEcran();
  const j = aujourdhui();
  const jours = T.activite(progression, j);
  const competences = T.parCompetence(donnees, progression, j);
  h(vueTableau({
    resume: T.resume(donnees, progression, j), jours, objectif: progression.objectifXp,
    prevues: T.previsions(donnees.cartes, progression, j), competences, conseil: T.moinsAvancee(competences),
    faibles: T.pointsFaibles(donnees.cartes, progression), objectifs: T.OBJECTIFS,
  }));
  app.querySelectorAll("[data-objectif]").forEach((b) => { b.onclick = () => {
    progression = { ...progression, objectifXp: Number(b.dataset.objectif) };
    sauver();
    const y = window.scrollY;
    tableau();
    window.scrollTo(0, y);
    app.querySelector("[data-objectif][aria-pressed=true]").focus({ preventScroll: true });
  }; });
  const boutonFaibles = document.getElementById("faibles");
  if (boutonFaibles) boutonFaibles.onclick = demarrerFaibles;
  document.getElementById("retour").onclick = versAccueil;
  document.getElementById("grille").onclick = (e) => {
    const jour = jours[e.target.dataset.jour];
    if (!jour) return;
    app.querySelector(".grille .choisi")?.classList.remove("choisi");
    e.target.classList.add("choisi");
    document.getElementById("detail-jour").textContent = detailJour(jour);
  };
  app.querySelectorAll("[data-cp]").forEach((b) => { b.onclick = () => demarrerCompetence(Number(b.dataset.cp)); });
}

function demarrerCompetence(cp) {
  const { lecon, entrainement } = T.leconCompetence(donnees.cartes, progression, aujourdhui(), cp);
  lancer(lecon, null, entrainement, tableau);
}

// Points faibles : une carte due compte normalement ; une carte pas encore due est revue pour
// s'entraîner, sans toucher à sa date.
function demarrerFaibles() {
  const j = aujourdhui();
  const lecon = T.pointsFaibles(donnees.cartes, progression).slice(0, M.TAILLE_LECON);
  const due = (c) => M.estDue(progression.cartes[c.id], j);
  lancer(lecon, null, !lecon.some(due), versAccueil, (c) => !due(c));
}

// ---------- Recherche ----------
function recherche() {
  entrerEcran();
  h(`<header class="entete"><button class="quitter" id="retour" aria-label="Retour à l'accueil">${icone("retour", 26)}</button><h1>Rechercher</h1><span class="rond"></span></header>
    <input class="saisie champ-recherche" id="cherche" type="search" placeholder="docker volume, WHERE, rollback…" aria-label="Mots à chercher dans les cartes" autocapitalize="off" spellcheck="false">
    <p class="discret sans-marge" id="nombre" role="status">Cherche dans les questions et les réponses.</p>
    <div class="resultats" id="resultats"></div>`);
  document.getElementById("retour").onclick = versAccueil;
  const champ = document.getElementById("cherche");
  champ.focus();
  champ.oninput = () => {
    const { total, cartes } = chercher(donnees.cartes, champ.value);
    document.getElementById("nombre").textContent = champ.value.trim().length < 2 ? "Tape au moins deux lettres."
      : !total ? "Aucune carte. Essaie un mot plus court."
      : total > cartes.length ? `${total} cartes, les ${cartes.length} premières sont affichées.` : pluriel(total, "carte");
    document.getElementById("resultats").innerHTML = cartes.map((c) => `<details class="carte revoir">
      <summary class="md">${rendre(c.question)}</summary>
      <div class="reponse md">${rendre(c.reponse)}</div>
      <span class="discret">${echapper(nomModule(c.module))}</span>
      <a href="${echapper(c.cours)}" target="_blank" rel="noopener">Revoir le cours</a></details>`).join("");
  };
}

// ---------- Séance ----------
// file : cartes à présenter. Une carte ratée revient une fois en fin de séance (sans recompter
// dans SM-2 ni dans l'XP) : on ne quitte pas une leçon sur une erreur.
let seance = null;

function demarrer(module) {
  const lecon = M.composerLecon(donnees.cartes, progression, aujourdhui(), { module, equilibre: module === null });
  if (!lecon.length) { alert("Rien à réviser aujourd'hui."); return; }
  lancer(lecon, module);
}

// Étape : ses cartes dues et nouvelles, toutes d'un coup (10 au plus). S'il n'y en a pas, on
// peut la refaire en entraînement : rien n'est enregistré, car réviser avant la date prévue
// allongerait les intervalles sans preuve que la carte tient dans le temps.
function demarrerEtape(module, etape) {
  const lecon = M.composerLecon(etape.cartes, progression, aujourdhui(), { taille: P.TAILLE_ETAPE, nouvelles: P.TAILLE_ETAPE });
  lancer(lecon.length ? lecon : etape.cartes, module, !lecon.length);
}

// Une flashcard peut devenir un texte à trou, si sa réponse s'y prête.
function preparer(carte) {
  const etat = progression.cartes[carte.id];
  const exercice = M.choisirExercice(carte, etat);
  const trou = exercice === "flashcard" && tourDeTrou(etat) ? fabriquerTrou(carte, donnees.cartes) : null;
  return { carte, premiere: true, exercice: trou ? "trou" : exercice, trou };
}

// retour : l'écran affiché en quittant la leçon. libre(carte) : vrai si la réponse à cette carte
// ne doit pas être enregistrée.
function lancer(lecon, module, entrainement = false, retour = module ? () => parcours(module) : versAccueil, libre = () => false) {
  entrerEcran();
  seance = {
    entrainement,
    retour,
    module,
    file: lecon.map((c) => ({ ...preparer(c), libre: libre(c) })),
    position: 0, justes: 0, ratees: 0, daffilee: 0, xpDebut: progression.xp.total,
  };
  jouer("appui");
  afficherCarte();
}

function enteteSeance() {
  const { position, file } = seance;
  return `<div class="barre-seance">
    <button class="quitter" id="quitter" aria-label="Quitter la leçon">${icone("fermer")}</button>
    <div class="jauge"><i style="width:${pct(position, file.length)}%"></i></div>
    <span class="discret">${position + 1}/${file.length}</span>
  </div>`;
}

function blocCarte(item, avecReponse = false, aTrou = "") {
  const c = item.carte;
  const ctx = [nomModule(c.module), c.theme].filter(Boolean).map(echapper).join(" · ");
  return `<article class="carte avec-mascotte">
    <span class="perchoir">${mascotte(avecReponse ? "content" : "pense", 72)}</span>
    <span class="contexte">${ctx}${item.premiere ? "" : " · à retenter"}</span>
    <div class="question md">${rendre(c.question)}</div>
    ${avecReponse ? `<div class="reponse md">${rendre(c.reponse)}</div>` : ""}
    ${aTrou ? `<div class="reponse md">${rendre(aTrou).replaceAll(TROU, `<span class="trou" role="img" aria-label="mot à trouver">?</span>`)}</div>` : ""}
    ${boutonEcoute(c, avecReponse)}
  </article>`;
}

function afficherCarte() {
  const item = seance.file[seance.position];
  const ex = item.exercice;
  if (ex === "qcm") return qcm(item);
  if (ex === "trou") return trou(item);
  if (ex === "saisie") return saisie(item);
  return flashcard(item);
}

function brancherQuitter() {
  document.getElementById("quitter").onclick = () => {
    if (confirmerSortie()) sortirDeSeance();
  };
}

function flashcard(item) {
  h(`${enteteSeance()}${blocCarte(item)}<div class="pousse"></div>
    <button class="bouton principal" id="voir">Voir la réponse</button>`);
  brancherQuitter();
  document.getElementById("voir").onclick = () => {
    jouer("appui");
    h(`${enteteSeance()}${blocCarte(item, true)}<div class="pousse"></div>
      <p class="discret" style="text-align:center;margin:0">Tu la savais ?</p>
      <div class="rangee notes">
        <button class="bouton ko" data-q="${M.NOTES.aRevoir}">À revoir</button>
        <button class="bouton moyen" data-q="${M.NOTES.hesitant}">Hésitant</button>
        <button class="bouton ok" data-q="${M.NOTES.savais}">Je savais</button>
      </div>`);
    brancherQuitter();
    app.querySelectorAll(".notes .bouton").forEach((b) => { b.onclick = () => {
      const q = Number(b.dataset.q);
      jouer(q === M.NOTES.savais ? "juste" : q === M.NOTES.hesitant ? "moyen" : "faux");
      repondre(item, q);
    }; });
  };
}

function qcm(item) {
  const { choix, bonne, ia } = M.fabriquerQcm(item.carte, donnees.cartes);
  poserChoix(item, blocCarte(item), choix, bonne, { montrer: Boolean(ia), ia });
}

// Texte à trou : la réponse complète s'affiche toujours ensuite, c'est elle qu'on apprend.
function trou(item) {
  const { texte, choix, bonne } = item.trou;
  poserChoix(item, blocCarte(item, false, texte), choix, bonne, { montrer: true });
}

function poserChoix(item, bloc, choix, bonne, { montrer, ia = false }) {
  h(`${enteteSeance()}${bloc}
    <div class="choix">${choix.map((t, i) => `<button class="bouton md" data-i="${i}">${rendreLigne(t)}</button>`).join("")}</div>
    <div id="suite"></div>`);
  brancherQuitter();
  const boutons = app.querySelectorAll(".choix .bouton");
  boutons.forEach((b) => {
    b.onclick = () => {
      const juste = Number(b.dataset.i) === bonne;
      boutons.forEach((x, i) => { x.disabled = true; if (i === bonne) x.classList.add("bonne"); });
      if (!juste) b.classList.add("mauvaise");
      verdict(item, juste, montrer, ia);
    };
  });
}

function saisie(item) {
  h(`${enteteSeance()}${blocCarte(item)}
    <form id="form-saisie" autocomplete="off">
      <label class="discret" for="tape">Tape ta réponse</label>
      <input class="saisie" id="tape" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="$ ">
    </form>
    <div class="pousse"></div>
    <div class="rangee" id="actions-saisie">
      <button class="bouton" id="sais-pas">Je ne sais pas</button>
      <button class="bouton principal" id="verifier">Vérifier</button>
    </div>
    <div id="suite"></div>`);
  brancherQuitter();
  const champ = document.getElementById("tape");
  champ.focus();
  const valider = (abandon) => {
    const juste = !abandon && M.verifierSaisie(champ.value, item.carte);
    champ.disabled = true;
    document.getElementById("actions-saisie").remove();
    verdict(item, juste, true);
  };
  document.getElementById("form-saisie").onsubmit = (e) => { e.preventDefault(); if (champ.value.trim()) valider(false); };
  document.getElementById("verifier").onclick = () => { if (champ.value.trim()) valider(false); };
  document.getElementById("sais-pas").onclick = () => valider(true);
}

function verdict(item, juste, montrerReponse, ia = false) {
  const lien = `<a href="${echapper(item.carte.cours)}" target="_blank" rel="noopener">Revoir le cours</a>`;
  // 3, 6, 9… bonnes réponses de suite : petite fête
  const suite = juste ? seance.daffilee + 1 : 0;
  const fete = suite > 0 && suite % 3 === 0;
  jouer(juste ? "juste" : "faux");
  if (fete) confettis();
  app.querySelector(".perchoir").innerHTML = mascotte(fete ? "fete" : juste ? "content" : "rate", 72);
  document.getElementById("suite").outerHTML = `
    <div class="verdict ${juste ? "ok" : "ko"}">
      <strong>${icone(juste ? "juste" : "faux", 28)} ${juste ? "Juste." : "À revoir."} ${fete ? `${suite} d'affilée !` : auHasard(juste ? MOTS.juste : MOTS.faux)}</strong>
      ${!juste || montrerReponse ? `<div class="md">${ia ? "<span class=\"discret\">Dans ta note :</span>" : ""}${rendre(item.carte.reponse)}</div>` : ""}
      ${ia ? `<span class="discret mention-ia">QCM généré par IA locale (${echapper(item.carte.qcm.ia)}) : la note fait foi.</span>` : ""}
      ${juste ? "" : `<span class="discret">${lien}</span>`}
    </div>
    <button class="bouton principal ${juste ? "vert" : ""}" id="continuer">Continuer</button>`;
  const bouton = document.getElementById("continuer");
  bouton.focus();
  bouton.onclick = () => repondre(item, juste ? M.NOTES.juste : M.NOTES.faux);
}

function repondre(item, q) {
  if (item.premiere) {
    if (!seance.entrainement && !item.libre) {
      progression = M.enregistrerReponse(progression, item.carte.id, q, aujourdhui());
      sauver();
    }
    if (q >= 3) seance.justes += 1; else seance.ratees += 1;
  }
  seance.daffilee = q >= 3 ? seance.daffilee + 1 : 0;
  if (q < 3 && item.premiere) seance.file.push({ ...item, premiere: false });
  seance.position += 1;
  if (seance.position < seance.file.length) afficherCarte();
  else fin();
}

// ---------- Fin ----------
function fin() {
  const j = aujourdhui();
  const avant = progression;
  const { retour, entrainement } = seance;
  if (!entrainement) progression = M.terminerLecon(progression, j);
  // demande au navigateur de ne pas effacer ces données s'il manque de place (accordé ou non)
  navigator.storage?.persist?.().catch(() => {});
  const attribution = R.attribuerBadges(donnees, progression, j);
  progression = attribution.progression;
  const nouveautes = annoncer(R.nouveautesSerie(avant, progression), attribution.nouveaux);
  sauver();
  const gain = progression.xp.total - seance.xpDebut;
  const obj = M.objectifDuJour(progression, j);
  const total = seance.justes + seance.ratees;
  // vidéos du module de la leçon (pas pour la leçon du jour, qui mélange les modules)
  const videos = (donnees.modules.find((m) => m.id === seance.module) || {}).videos || [];
  const plusLoin = videos.length ? `<section class="carte plus-loin">
      <h2>Pour aller plus loin</h2>
      <ul>${videos.map((v) => `<li><a href="${echapper(v.url)}" target="_blank" rel="noopener noreferrer">${echapper(v.titre)}</a></li>`).join("")}</ul>
      <p class="discret">Vidéos YouTube : il faut une connexion.</p>
    </section>` : "";
  h(`<section class="carte fin">
      ${mascotte("fete", 150)}
      <h1>${entrainement ? "Entraînement terminé !" : seance.ratees ? "Leçon terminée !" : "Sans faute !"}</h1>
      <div class="bilan">
        <div class="compteur xp">${icone("eclair", 30)}<b id="gain">+${gain}</b><span>XP</span></div>
        <div class="compteur justes">${icone("cible", 30)}<b>${pct(seance.justes, total)} %</b><span>justes</span></div>
        <div class="compteur serie">${icone("flamme", 30)}<b>${M.serieActuelle(progression, j)} j</b><span>série</span></div>
      </div>
      <p class="discret">${entrainement ? "Cartes déjà apprises : pas d'XP, et tes dates de révision ne bougent pas." : obj.atteint ? "Objectif du jour atteint." : `Encore ${obj.objectif - obj.fait} XP pour l'objectif du jour.`}</p>
    </section>
    ${nouveautes}
    ${plusLoin}
    <div class="pousse"></div>
    <button class="bouton principal" id="retour">Continuer</button>`);
  seance = null;
  jouer("fin");
  confettis(true);
  compterJusqua(document.getElementById("gain"), gain);
  document.getElementById("retour").onclick = () => retour();
}

// Bandeaux de l'écran de fin : ce qui vient d'être gagné.
function annoncer({ palier, gelGagne, gelsUtilises }, badges) {
  const lignes = [
    gelsUtilises && ["flocon", `Série sauvée : ${pluriel(gelsUtilises, "gel")} utilisé${gelsUtilises > 1 ? "s" : ""}`],
    palier && ["flamme", `Palier atteint : ${palier} jours de suite !`],
    gelGagne && ["flocon", "Gel de série gagné"],
    ...badges.map((b) => [b.genre === "competence" ? "diplome" : "trophee", `Badge : ${b.nom}`]),
  ].filter(Boolean);
  return lignes.length ? `<ul class="gains">${lignes.map(([i, t]) => `<li>${icone(i, 30)}<b>${echapper(t)}</b></li>`).join("")}</ul>` : "";
}

// ---------- Examen blanc ----------
// L'examen en cours est sauvé à chaque réponse. L'heure de fin ne bouge jamais : quitter l'app
// ne met pas le chrono en pause.
let examen = null;
let minuterie = null;
const carteDe = (id) => donnees.cartes.find((c) => c.id === id);
const confirmerAbandon = () => confirm("Abandonner l'examen ? Il ne sera pas enregistré.");

function garderExamen(e) {
  examen = e;
  try { S.sauverExamenEnCours(e); } catch { /* pas de reprise possible, l'examen continue */ }
}

function abandonnerExamen() {
  clearInterval(minuterie);
  garderExamen(null);
}

function departExamen() {
  entrerEcran();
  const enCours = S.chargerExamenEnCours();
  // une carte a pu disparaître des notes entre-temps : l'examen ne peut plus être repris
  const valable = enCours?.questions.every((q) => carteDe(q.id));
  if (enCours && !valable) garderExamen(null);
  if (valable && X.estTermine(enCours, Date.now())) { examen = enCours; return finirExamen(); } // fini pendant l'absence
  const historique = (progression.examens ?? []).map((e, index) => ({ index, jour: e.jour, ...X.faireBilan(e, donnees.competences) })).reverse();
  h(vueDepart({
    nb: X.NB_QUESTIONS, minutes: X.DUREE_MS / 60000, eclair: { nb: X.ECLAIR.nb, minutes: X.ECLAIR.duree / 60000 }, historique, reste: valable ? X.tempsRestant(enCours, Date.now()) : 0,
  }));
  document.getElementById("retour").onclick = versAccueil;
  const lancerExamen = (options = {}) => {
    jouer("appui");
    garderExamen(valable ? enCours : X.creerExamen(donnees.cartes, Date.now(), { recentes: X.cartesDejaPosees(progression), ...options }));
    minuterie = setInterval(battre, 500);
    questionExamen();
  };
  document.getElementById("commencer").onclick = () => lancerExamen();
  const boutonEclair = document.getElementById("eclair");
  if (boutonEclair) boutonEclair.onclick = () => lancerExamen(X.ECLAIR);
  app.querySelectorAll("[data-examen]").forEach((b) => { b.onclick = () => bilanExamen(Number(b.dataset.examen)); });
}

function battre() {
  if (!examen) return clearInterval(minuterie);
  if (X.estTermine(examen, Date.now())) return finirExamen();
  const reste = X.tempsRestant(examen, Date.now());
  const chrono = document.getElementById("chrono");
  if (!chrono) return;
  chrono.textContent = X.formaterTemps(reste);
  chrono.classList.toggle("court", reste < 5 * 60 * 1000);
}

function questionExamen(reponse = false) {
  if (X.estTermine(examen, Date.now())) return finirExamen();
  const index = X.questionSuivante(examen);
  const q = examen.questions[index];
  h(vueQuestion({
    carte: carteDe(q.id), competence: donnees.competences.find((c) => c.cp === q.cp),
    numero: index + 1, total: examen.questions.length, reponse,
  }));
  battre();
  document.getElementById("quitter").onclick = () => { if (confirmerAbandon()) { abandonnerExamen(); versAccueil(); } };
  if (!reponse) {
    document.getElementById("voir").onclick = () => { jouer("appui"); questionExamen(true); };
    return;
  }
  app.querySelectorAll("[data-note]").forEach((b) => {
    b.onclick = () => {
      jouer("appui"); // même son pour les trois notes : devant un jury, pas de verdict immédiat
      garderExamen(X.noterQuestion(examen, index, Number(b.dataset.note), Date.now()));
      questionExamen();
    };
  });
}

function finirExamen() {
  clearInterval(minuterie);
  const fini = examen;
  const j = aujourdhui();
  const avant = progression;
  garderExamen(null);
  progression = X.enregistrerExamen(progression, fini, j, Date.now());
  if (progression === avant) { // aucune réponse : rien à montrer
    alert("Temps écoulé, sans aucune réponse : l'examen n'est pas enregistré.");
    return departExamen();
  }
  progression = M.terminerLecon(progression, j);
  const attribution = R.attribuerBadges(donnees, progression, j);
  progression = attribution.progression;
  sauver();
  bilanExamen(progression.examens.length - 1, annoncer(R.nouveautesSerie(avant, progression), attribution.nouveaux));
  jouer("fin");
  if (X.faireBilan(fini, donnees.competences).score >= 50) confettis(true);
}

function bilanExamen(index, gains = "") {
  const e = progression.examens[index];
  // un entretien éclair se compare au précédent éclair, un examen complet au précédent complet
  const semblable = progression.examens.slice(0, index).findLast((x) => x.questions.length === e.questions.length);
  const precedent = semblable ? X.faireBilan(semblable, donnees.competences).score : null;
  h(vueBilan({ examen: e, bilan: X.faireBilan(e, donnees.competences), carteDe, precedent, gains }));
  document.getElementById("retour").onclick = departExamen;
  const travailler = app.querySelector("[data-cp]");
  if (travailler) travailler.onclick = () => demarrerCompetence(Number(travailler.dataset.cp));
}

// Le nombre d'XP défile de 0 à n (sauf si l'appareil demande moins d'animations).
function compterJusqua(element, n, duree = 700) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const debut = performance.now();
  const image = (t) => {
    const part = Math.min(1, (t - debut) / duree);
    element.textContent = `+${Math.round(n * part)}`;
    if (part < 1 && element.isConnected) requestAnimationFrame(image);
  };
  requestAnimationFrame(image);
}

// ---------- Démarrage ----------
// Service worker : l'app marche ensuite hors ligne. Il n'est actif qu'en HTTPS ou sur localhost.
if ("serviceWorker" in navigator) {
  // Nouvelle version installée en arrière-plan : on le dit sur l'accueil, sans couper une leçon.
  // Sans service worker au départ, c'est la première visite : rien à annoncer.
  const dejaInstalle = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!dejaInstalle) return;
    versionPrete = true;
    if (document.getElementById("lecon-jour")) accueil();
  });
  navigator.serviceWorker.register("sw.js").then((r) => {
    // app restée ouverte en arrière-plan : on cherche une mise à jour à son retour
    document.addEventListener("visibilitychange", () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch((e) => console.warn("Service worker non installé :", e));
}
brancherClavier();
try {
  const r = await fetch("cartes.json", { cache: "no-cache" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  donnees = await r.json();
  history.replaceState(null, ""); // une page rechargée repart de l'accueil
  accueil();
} catch (e) {
  h(`<h1>DevOps Drill</h1><p>Impossible de charger les cartes (${echapper(String(e.message))}).</p>`);
}
