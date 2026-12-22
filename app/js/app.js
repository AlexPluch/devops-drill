// app.js : les trois écrans (accueil, séance, fin) et le branchement sur le moteur.
// Tout l'affichage passe par rendre() (Markdown échappé) ou textContent : jamais de HTML brut
// venu des cartes.

import * as M from "./moteur.js";
import * as S from "./stockage.js";
import { rendre, rendreLigne, echapper } from "./md.js";

const app = document.getElementById("app");
const SITE = "https://alexpluch.github.io/devops-notes-site/";
let donnees = null;      // { modules, cartes }
let progression = S.charger();
const aujourdhui = () => M.jourLocal();

// ---------- Utilitaires ----------
const h = (html) => { app.innerHTML = html; app.scrollTop = 0; window.scrollTo(0, 0); };
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const nomModule = (id) => id.replace(/^(\d+) - /, "$1 · ");
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

function sauver() {
  try { S.sauver(progression); } catch { /* stockage plein ou interdit : l'app continue */ }
}

// ---------- Accueil ----------
function accueil() {
  const j = aujourdhui();
  const serie = M.serieActuelle(progression, j);
  const obj = M.objectifDuJour(progression, j);
  const tout = M.composerLecon(donnees.cartes, progression, j);
  const duesTotal = donnees.cartes.filter((c) => M.estDue(progression.cartes[c.id], j)).length;

  const modules = donnees.modules.map((m) => {
    const r = M.resumeModule(donnees.cartes, progression, j, m.id);
    const badge = r.dues ? `<span class="badge">${r.dues} à revoir</span>`
      : r.neuves ? `<span class="badge">${pluriel(r.neuves, "nouvelle")}</span>`
      : `<span class="badge vide">à jour</span>`;
    return `<li><button class="module" data-module="${echapper(m.id)}">
      <span class="nom">${echapper(nomModule(m.id))}</span>${badge}
      <span class="detail">${r.acquises} acquises · ${r.vues} vues sur ${r.total}</span>
      <span class="jauge"><i style="width:${pct(r.acquises, r.total)}%"></i></span>
    </button></li>`;
  }).join("");

  h(`
    <header class="entete">
      <h1>DevOps Drill</h1>
      <span class="discret">${donnees.cartes.length} cartes</span>
    </header>
    <section class="compteurs" aria-label="Ta progression">
      <div class="compteur"><b>${serie} j</b><span>série (record ${progression.serie.record} j)</span></div>
      <div class="compteur"><b>${obj.fait} / ${obj.objectif} XP</b><span>objectif du jour${obj.atteint ? " atteint" : ""}</span>
        <div class="jauge ${obj.atteint ? "ok" : ""}"><i style="width:${Math.min(100, pct(obj.fait, obj.objectif))}%"></i></div></div>
    </section>
    <button class="bouton principal" id="lecon-jour" ${tout.length ? "" : "disabled"}>
      ${tout.length ? `Leçon du jour · ${duesTotal ? pluriel(duesTotal, "carte") + " à revoir" : "nouvelles cartes"}` : "Tout est à jour, reviens demain"}
    </button>
    <h2>Modules</h2>
    <ul class="modules">${modules}</ul>
    <footer class="discret">
      <p>Les cartes viennent de mes notes de formation. <a href="${SITE}" target="_blank" rel="noopener">Le site des cours</a></p>
      <p><button class="lien-bouton" id="exporter">Exporter ma progression</button> ·
         <button class="lien-bouton" id="importer">Importer</button>
         <input type="file" id="fichier" accept="application/json" hidden></p>
    </footer>`);

  document.getElementById("lecon-jour").onclick = () => demarrer(null);
  app.querySelectorAll(".module").forEach((b) => { b.onclick = () => demarrer(b.dataset.module); });
  document.getElementById("exporter").onclick = exporter;
  document.getElementById("importer").onclick = () => document.getElementById("fichier").click();
  document.getElementById("fichier").onchange = importer;
}

function exporter() {
  const blob = new Blob([S.exporter(progression)], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob), download: `devops-drill-${aujourdhui()}.json`,
  });
  a.click();
  URL.revokeObjectURL(a.href);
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

// ---------- Séance ----------
// file : cartes à présenter. Une carte ratée revient une fois en fin de séance (sans recompter
// dans SM-2 ni dans l'XP) : on ne quitte pas une leçon sur une erreur.
let seance = null;

function demarrer(module) {
  const lecon = M.composerLecon(donnees.cartes, progression, aujourdhui(), { module });
  if (!lecon.length) { alert("Rien à réviser dans ce module aujourd'hui."); return; }
  seance = {
    module,
    file: lecon.map((c) => ({ carte: c, exercice: M.choisirExercice(c, progression.cartes[c.id]), premiere: true })),
    position: 0, justes: 0, ratees: 0, xpDebut: progression.xp.total,
  };
  afficherCarte();
}

function enteteSeance() {
  const { position, file } = seance;
  return `<div class="barre-seance">
    <button class="quitter" id="quitter" aria-label="Quitter la leçon">×</button>
    <div class="jauge"><i style="width:${pct(position, file.length)}%"></i></div>
    <span class="discret">${position + 1}/${file.length}</span>
  </div>`;
}

function blocCarte(item, avecReponse = false) {
  const c = item.carte;
  const ctx = [nomModule(c.module), c.theme].filter(Boolean).map(echapper).join(" · ");
  return `<article class="carte">
    <span class="contexte">${ctx}${item.premiere ? "" : " · à retenter"}</span>
    <div class="question md">${rendre(c.question)}</div>
    ${avecReponse ? `<div class="reponse md">${rendre(c.reponse)}</div>` : ""}
  </article>`;
}

function afficherCarte() {
  const item = seance.file[seance.position];
  const ex = item.exercice;
  if (ex === "qcm") return qcm(item);
  if (ex === "saisie") return saisie(item);
  return flashcard(item);
}

function brancherQuitter() {
  document.getElementById("quitter").onclick = () => {
    if (confirm("Quitter la leçon ? Les réponses déjà données sont gardées.")) { seance = null; accueil(); }
  };
}

function flashcard(item) {
  h(`${enteteSeance()}${blocCarte(item)}<div class="pousse"></div>
    <button class="bouton principal" id="voir">Voir la réponse</button>`);
  brancherQuitter();
  document.getElementById("voir").onclick = () => {
    h(`${enteteSeance()}${blocCarte(item, true)}<div class="pousse"></div>
      <p class="discret" style="text-align:center;margin:0">Tu la savais ?</p>
      <div class="rangee notes">
        <button class="bouton ko" data-q="${M.NOTES.aRevoir}">À revoir</button>
        <button class="bouton moyen" data-q="${M.NOTES.hesitant}">Hésitant</button>
        <button class="bouton ok" data-q="${M.NOTES.savais}">Je savais</button>
      </div>`);
    brancherQuitter();
    app.querySelectorAll(".notes .bouton").forEach((b) => { b.onclick = () => repondre(item, Number(b.dataset.q)); });
  };
}

function qcm(item) {
  const { choix, bonne, ia } = M.fabriquerQcm(item.carte, donnees.cartes);
  h(`${enteteSeance()}${blocCarte(item)}
    <div class="choix">${choix.map((t, i) => `<button class="bouton md" data-i="${i}">${rendreLigne(t)}</button>`).join("")}</div>
    <div id="suite"></div>`);
  brancherQuitter();
  const boutons = app.querySelectorAll(".choix .bouton");
  boutons.forEach((b) => {
    b.onclick = () => {
      const juste = Number(b.dataset.i) === bonne;
      boutons.forEach((x, i) => { x.disabled = true; if (i === bonne) x.classList.add("bonne"); });
      if (!juste) b.classList.add("mauvaise");
      verdict(item, juste, Boolean(ia), ia);
    };
  });
}

function saisie(item) {
  h(`${enteteSeance()}${blocCarte(item)}
    <form id="form-saisie" autocomplete="off">
      <label class="discret" for="tape">Tape la commande</label>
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
  document.getElementById("suite").outerHTML = `
    <div class="verdict ${juste ? "ok" : "ko"}">
      <strong>${juste ? "Juste !" : "Pas tout à fait."}</strong>
      ${!juste || montrerReponse ? `<div class="md">${ia ? "<span class=\"discret\">Dans ta note :</span>" : ""}${rendre(item.carte.reponse)}</div>` : ""}
      ${ia ? `<span class="discret mention-ia">QCM généré par IA locale (${echapper(item.carte.qcm.ia)}) : la note fait foi.</span>` : ""}
      ${juste ? "" : `<span class="discret">${lien}</span>`}
    </div>
    <button class="bouton principal" id="continuer">Continuer</button>`;
  const bouton = document.getElementById("continuer");
  bouton.focus();
  bouton.onclick = () => repondre(item, juste ? M.NOTES.juste : M.NOTES.faux);
}

function repondre(item, q) {
  if (item.premiere) {
    progression = M.enregistrerReponse(progression, item.carte.id, q, aujourdhui());
    sauver();
    if (q >= 3) seance.justes += 1; else seance.ratees += 1;
  }
  if (q < 3) seance.file.push({ ...item, premiere: false });
  seance.position += 1;
  if (seance.position < seance.file.length) afficherCarte();
  else fin();
}

// ---------- Fin ----------
function fin() {
  const j = aujourdhui();
  progression = M.terminerLecon(progression, j);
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
      <div class="gros" aria-hidden="true">✓</div>
      <h1>Leçon terminée</h1>
      <div class="bilan">
        <div class="compteur"><b>+${gain}</b><span>XP</span></div>
        <div class="compteur"><b>${pct(seance.justes, total)} %</b><span>justes</span></div>
        <div class="compteur"><b>${M.serieActuelle(progression, j)} j</b><span>série</span></div>
      </div>
      <p class="discret">${obj.atteint ? "Objectif du jour atteint." : `Encore ${obj.objectif - obj.fait} XP pour l'objectif du jour.`}</p>
    </section>
    ${plusLoin}
    <div class="pousse"></div>
    <button class="bouton principal" id="retour">Retour à l'accueil</button>`);
  seance = null;
  document.getElementById("retour").onclick = accueil;
}

// ---------- Démarrage ----------
// Service worker : l'app marche ensuite hors ligne. Il n'est actif qu'en HTTPS ou sur localhost.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Service worker non installé :", e));
}
try {
  const r = await fetch("cartes.json", { cache: "no-cache" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  donnees = await r.json();
  accueil();
} catch (e) {
  h(`<h1>DevOps Drill</h1><p>Impossible de charger les cartes (${echapper(String(e.message))}).</p>`);
}
