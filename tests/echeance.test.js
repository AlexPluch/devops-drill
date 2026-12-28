import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "../app/js/echeance.js";
import * as M from "../app/js/moteur.js";
import * as S from "../app/js/stockage.js";
import { vueEcheance } from "../app/js/ecrans.js";

const J = "2026-12-28";
const lot = (n, plus = {}) => Array.from({ length: n }, (_, i) => ({ id: `${plus.essentielle ? "e" : "n"}${i}`, cp: 1, module: "m", ...plus }));

test("leçon du jour : essentielles d'abord, les autres complètent", () => {
  const cartes = [...lot(10), ...lot(4, { essentielle: true })];
  const ids = M.composerLecon(cartes, M.progressionVide(), J, { equilibre: true }).map((c) => c.id);
  assert.deepEqual(ids, ["e0", "e1", "e2", "e3", "n0", "n1"]);
});

test("date : format et jour réel vérifiés", () => {
  assert.deepEqual(["2027-04-12", "2027-02-31", "12/04/2027", "", null].map(E.dateValide), [true, false, false, false, false]);
});

test("rythme : plus de cartes ou moins de jours demandent plus de leçons", () => {
  const rythme = (n, date) => E.echeance(lot(n, { essentielle: true }), { ...M.progressionVide(), dateExamen: date }, J).rythme;
  assert.equal(rythme(50, "2027-04-01"), 1);
  assert.ok(rythme(250, "2027-04-01") > rythme(50, "2027-04-01"));
  assert.ok(rythme(100, "2027-01-20") > rythme(100, "2027-04-01"));
});

test("rythme : proche du vrai moteur, jamais plus de 10 % au-dessus", () => {
  const cartes = lot(800, { essentielle: true });
  let g = 7;
  const alea = () => ((g = (g * 16807) % 2147483647) / 2147483647);
  let p = M.progressionVide(), j = J;
  for (let n = 0; n < 60; n++, j = M.ajouterJours(j, 1)) {
    for (let k = 0; k < 2; k++) for (const c of M.composerLecon(cartes, p, j)) p = M.enregistrerReponse(p, c.id, alea() < 0.85 ? 5 : 1, j);
  }
  const reel = Object.keys(p.cartes).length;
  const estime = E.nouvellesPossibles(M.progressionVide(), J, 60, 2);
  assert.ok(estime <= reel * 1.1 && estime >= reel * 0.85, `estimé ${estime}, réel ${reel}`);
});

test("échéance : provisoire, sans examen, trop court, dernière semaine, passée", () => {
  const cartes = lot(900, { essentielle: true });
  const e = (dateExamen, jour = J) => E.echeance(cartes, { ...M.progressionVide(), dateExamen }, jour);
  assert.equal(E.echeance(cartes, M.progressionVide(), J).provisoire, true);
  assert.deepEqual(e(null), { date: null });
  assert.ok(e("2027-01-20").manquera && e("2027-01-20").rythme === E.RYTHME_MAX);
  assert.ok(e("2027-01-02").derniereSemaine);
  assert.match(vueEcheance(e("2026-12-01")), /passée/);
  assert.match(vueEcheance(e(J)), /aujourd'hui/);
  assert.match(vueEcheance(e(null)), /Choisir une date/);
});

test("leçons du jour comptées, remises à zéro le lendemain ; nouveaux champs vérifiés à l'import", () => {
  let p = M.terminerLecon(M.terminerLecon(M.progressionVide(), J), J);
  assert.equal(M.leconsDuJour(p, J), 2);
  assert.equal(M.leconsDuJour(p, "2026-12-29"), 0);
  assert.equal(p.serie.jours, 1);
  assert.equal(S.valider({ ...p, dateExamen: "2027-04-12" }), null);
  assert.equal(S.valider({ ...p, dateExamen: null }), null);
  assert.match(S.valider({ ...p, dateExamen: "demain" }), /date/);
  assert.match(S.valider({ ...p, lecons: { jour: J } }), /leçons/);
});
