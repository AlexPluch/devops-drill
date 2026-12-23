import { test } from "node:test";
import assert from "node:assert/strict";
import * as M from "../app/js/moteur.js";
import * as P from "../app/js/parcours.js";
import * as R from "../app/js/recompenses.js";
import * as S from "../app/js/stockage.js";
import { rendre } from "../app/js/md.js";

const J = "2026-12-23";
let n = 0;
const lot = (module, theme, nb, cp = 1) => Array.from({ length: nb }, () => ({ id: `c${n++}`, module, theme, cp }));
const vues = (cartes, intervalle, due = "2027-01-30") => {
  const p = M.progressionVide();
  for (const c of cartes) p.cartes[c.id] = { rep: 1, ef: 2.5, intervalle, due, echecs: 0 };
  return p;
};
const serie = (jours, dernier, gels) => ({ ...M.progressionVide(), serie: { jours, record: jours, dernier, gels } });

test("étapes : 10 cartes au plus, parts égales, aucune carte perdue", () => {
  const cartes = [...lot("A", "Un", 14), ...lot("A", "Deux", 10), ...lot("B", "Un", 5)];
  const e = P.etapesDuModule(cartes, "A");
  assert.deepEqual(e.map((x) => x.cartes.length), [7, 7, 10]);
  assert.deepEqual(e.map((x) => x.titre), ["Un (1/2)", "Un (2/2)", "Deux"]);
  assert.deepEqual(e.flatMap((x) => x.cartes), cartes.slice(0, 24));
});

test("étapes : petit thème rattaché, titre vague remplacé, numéro de section retiré", () => {
  const e = P.etapesDuModule([...lot("A", "Flashcards Docker", 5), ...lot("A", "Mini", 2), ...lot("A", "8. Déploiement", 6)], "A");
  assert.deepEqual(e.map((x) => [x.titre, x.cartes.length]), [["Étape 1", 7], ["Déploiement", 6]]);
});

test("parcours : une seule étape en cours, puis faite et maîtrisée", () => {
  const cartes = [...lot("A", "Un", 5), ...lot("A", "Deux", 5), ...lot("A", "Trois", 5)];
  const etapes = P.etapesDuModule(cartes, "A");
  const statuts = (p) => P.etatDuParcours(etapes, p, J).map((x) => x.statut);
  assert.deepEqual(statuts(M.progressionVide()), ["en-cours", "a-venir", "a-venir"]);
  assert.deepEqual(statuts(vues(cartes.slice(0, 5), 1)), ["faite", "en-cours", "a-venir"]);
  assert.deepEqual(statuts(vues(cartes, 8)), ["maitrisee", "maitrisee", "maitrisee"]);
  assert.equal(P.etatDuParcours(etapes, vues(cartes.slice(0, 5), 1, J), J)[0].dues, 5);
});

test("gel : un jour manqué consomme un gel, la série continue", () => {
  const p = serie(5, "2026-12-21", 1);
  assert.equal(M.serieActuelle(p, J), 5);
  const q = M.terminerLecon(p, J);
  assert.deepEqual([q.serie.jours, q.serie.gels], [6, 0]);
  assert.equal(R.nouveautesSerie(p, q).gelsUtilises, 1);
});

test("gel : trou plus long que les gels, la série repart et les gels restent", () => {
  const p = serie(5, "2026-12-19", 2); // 3 jours manqués
  assert.equal(M.serieActuelle(p, J), 0);
  const q = M.terminerLecon(p, J);
  assert.deepEqual([q.serie.jours, q.serie.gels], [1, 2]);
  assert.equal(R.nouveautesSerie(p, q).gelsUtilises, 0);
});

test("gel : gagné tous les 7 jours, 2 au plus, une fois par jour", () => {
  let p = serie(6, "2026-12-22", 0);
  const q = M.terminerLecon(p, J);
  assert.deepEqual([q.serie.jours, q.serie.gels], [7, 1]);
  assert.deepEqual(R.nouveautesSerie(p, q), { palier: 7, gelGagne: true, gelsUtilises: 0 });
  const r = M.terminerLecon(q, J);
  assert.equal(r.serie.gels, 1);
  assert.deepEqual(R.nouveautesSerie(q, r), { palier: null, gelGagne: false, gelsUtilises: 0 });
  assert.equal(M.terminerLecon(serie(13, "2026-12-22", 2), J).serie.gels, 2);
  // gel utilisé et gagné le même jour : les deux sont annoncés
  p = serie(6, "2026-12-21", 1);
  assert.deepEqual(R.nouveautesSerie(p, M.terminerLecon(p, J)), { palier: 7, gelGagne: true, gelsUtilises: 1 });
});

test("gel : progression d'avant la V2 (sans gels) toujours valide", () => {
  const p = serie(4, "2026-12-22");
  delete p.serie.gels;
  assert.equal(S.valider(p), null);
  assert.equal(M.terminerLecon(p, J).serie.jours, 5);
  assert.equal(M.serieActuelle({ ...p, serie: { ...p.serie, dernier: "2026-12-21" } }, J), 0);
  assert.match(S.valider({ ...p, serie: { ...p.serie, gels: -1 } }), /gels/);
});

test("badges : exploré à 100 % vues, maîtrisé à 80 % acquises, gardés ensuite", () => {
  const cartes = lot("A", "Un", 10);
  const donnees = { modules: [{ id: "A", nom: "Alpha" }], competences: [{ cp: 1, nom: "K" }, { cp: 11, nom: "vide" }], cartes };
  const p = vues(cartes, 1);
  for (const c of cartes.slice(0, 7)) p.cartes[c.id].intervalle = 8;
  let r = R.attribuerBadges(donnees, p, J);
  assert.deepEqual(r.nouveaux.map((b) => b.id), ["vu:A"]);
  r.progression.cartes[cartes[7].id].intervalle = 8; // 8 sur 10
  r = R.attribuerBadges(donnees, r.progression, J);
  assert.deepEqual(r.nouveaux.map((b) => b.id), ["acquis:A", "cp:1"]);
  for (const c of cartes) r.progression.cartes[c.id].intervalle = 1; // tout oublié
  assert.equal(R.listerBadges(donnees, r.progression).filter((b) => b.date).length, 3);
  assert.equal(S.valider(r.progression), null);
});

test("typographie : espaces insécables hors du code", () => {
  assert.equal(rendre("Le « cerveau » ?"), "<p>Le «\u00a0cerveau\u00a0»\u00a0?</p>");
  assert.equal(rendre("CPU > 80 % (max)"), "<p>CPU &gt; 80\u00a0% (max)</p>");
  assert.equal(rendre("`a ? b : c`"), "<p><code>a ? b : c</code></p>");
});
