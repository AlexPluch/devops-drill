import { test } from "node:test";
import assert from "node:assert/strict";
import * as M from "../app/js/moteur.js";
import * as T from "../app/js/statistiques.js";

const J = "2026-12-23"; // un mercredi
const etat = (intervalle, due) => ({ rep: 1, ef: 2.5, intervalle, due, echecs: 0 });
const prog = (cartes = {}, parJour = {}) => ({ ...M.progressionVide(), cartes, xp: { total: 0, parJour } });

test("activité : semaines du lundi au dimanche, niveaux selon l'objectif, futur marqué", () => {
  const g = T.activite(prog({}, { "2026-12-21": 10, "2026-12-22": 50, [J]: 100, "2026-12-20": 49 }), J);
  assert.equal(g.length, 84);
  assert.equal(g[0].jour, "2026-10-05");
  assert.deepEqual(g.slice(-8).map((x) => [x.niveau, x.futur]),
    [[2, false], [1, false], [3, false], [4, false], [0, true], [0, true], [0, true], [0, true]]);
});

test("activité : un dimanche reste dans la semaine en cours", () => {
  assert.equal(T.activite(prog(), "2026-12-27").at(-1).jour, "2026-12-27");
});

test("prévisions : retards comptés aujourd'hui, au-delà de 7 jours ignoré", () => {
  const cartes = ["a", "b", "c", "d", "e"].map((id) => ({ id }));
  const p = prog({ a: etat(1, "2026-12-01"), b: etat(1, J), c: etat(3, "2026-12-29"), d: etat(9, "2026-12-30") });
  assert.deepEqual(T.previsions(cartes, p, J).map((x) => x.nb), [2, 0, 0, 0, 0, 0, 1]);
});

test("compétences : la moins avancée ignore celles sans carte ou finies", () => {
  const donnees = {
    competences: [1, 2, 3, 4].map((cp) => ({ cp })),
    cartes: [{ id: "a", cp: 1 }, { id: "b", cp: 2 }, { id: "c", cp: 2 }, { id: "d", cp: 4 }, { id: "e", cp: 4 }],
  };
  const p = prog({ a: etat(8, "2027-01-01"), b: etat(1, J) });
  const liste = T.parCompetence(donnees, p, J);
  assert.deepEqual(liste.map((c) => [c.total, c.vues, c.acquises, c.dues]), [[1, 1, 1, 0], [2, 1, 0, 1], [0, 0, 0, 0], [2, 0, 0, 0]]);
  assert.equal(T.moinsAvancee(liste).cp, 4);
});

test("leçon d'une compétence : cartes dues et nouvelles, sinon entraînement sur les plus fragiles", () => {
  const cartes = [{ id: "a", cp: 1 }, { id: "b", cp: 1 }, { id: "z", cp: 2 }];
  assert.deepEqual(T.leconCompetence(cartes, prog({ a: etat(1, J) }), J, 1), { lecon: [cartes[0], cartes[1]], entrainement: false });
  const appris = prog({ a: etat(9, "2027-01-01"), b: etat(3, "2026-12-26") });
  assert.deepEqual(T.leconCompetence(cartes, appris, J, 1), { lecon: [cartes[1], cartes[0]], entrainement: true });
});

test("points faibles : ratées au moins deux fois et pas acquises, la plus ratée d'abord", () => {
  const e = (echecs, intervalle) => ({ ...etat(intervalle, J), echecs });
  const cartes = ["a", "b", "c", "d", "e"].map((id) => ({ id }));
  const p = prog({ a: e(2, 1), b: e(1, 1), c: e(4, 1), d: e(5, 7) });
  assert.deepEqual(T.pointsFaibles(cartes, p).map((c) => c.id), ["c", "a"]);
});
