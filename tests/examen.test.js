import { test } from "node:test";
import assert from "node:assert/strict";
import * as X from "../app/js/examen.js";
import * as M from "../app/js/moteur.js";
import * as S from "../app/js/stockage.js";

// Hasard reproductible (générateur congruentiel) : un test ne doit pas échouer une fois sur cent.
const hasard = (graine = 1) => () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
const lot = (cp, n) => Array.from({ length: n }, (_, i) => ({ id: `${cp}-${i}`, cp }));
const compter = (questions) => questions.reduce((o, q) => ({ ...o, [q.cp]: (o[q.cp] || 0) + 1 }), {});
const COMPETENCES = [{ cp: 1, at: 1, nom: "A" }, { cp: 2, at: 1, nom: "B" }, { cp: 3, at: 2, nom: "C" }];
const { rate, partiel, reussi } = X.NOTES_EXAMEN;

test("tirage : équilibré entre compétences malgré des tailles très différentes", () => {
  const cartes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((cp) => lot(cp, cp === 8 ? 200 : 10));
  const q = X.tirerQuestions(cartes, { alea: hasard() });
  assert.equal(q.length, 20);
  assert.equal(new Set(q.map((x) => x.id)).size, 20);
  assert.ok(Object.values(compter(q)).every((n) => n === 2));
  assert.ok(q.every((x) => x.note === null));
});

test("tirage : une compétence épuisée laisse sa place aux autres", () => {
  const q = X.tirerQuestions([...lot(1, 1), ...lot(2, 30)], { alea: hasard() });
  assert.deepEqual(compter(q), { 1: 1, 2: 19 });
});

test("tirage : moins de cartes que de questions, et cartes sans compétence écartées", () => {
  const q = X.tirerQuestions([...lot(1, 3), { id: "x", cp: null }, { id: "y" }], { alea: hasard() });
  assert.equal(q.length, 3);
  assert.deepEqual(X.tirerQuestions([], { alea: hasard() }), []);
});

test("tirage : cartes jamais posées d'abord, puis les plus anciennes", () => {
  const recentes = ["1-0", "1-1", "1-2"]; // 1-0 est la plus ancienne ; 1-3 jamais posée
  const q = X.tirerQuestions(lot(1, 4), { nb: 2, recentes, alea: hasard() });
  assert.deepEqual(q.map((x) => x.id), ["1-3", "1-0"]);
});

test("tirage : une question sur le projet par compétence, puis les autres cartes", () => {
  const projet = [1, 2].flatMap((cp) => lot(cp, 3).map((c) => ({ ...c, id: `p${c.id}`, module: X.MODULE_PROJET })));
  const cartes = [...lot(1, 50), ...lot(2, 50), ...lot(3, 50), ...projet];
  const q = X.tirerQuestions(cartes, { nb: 3, alea: hasard() });
  assert.deepEqual(compter(q), { 1: 1, 2: 1, 3: 1 }); // la CP 3 n'a pas de carte projet
  assert.deepEqual(q.map((x) => x.id[0] === "p").sort(), [false, true, true]);
  // d'un examen à l'autre, la question projet change
  const q2 = X.tirerQuestions(cartes, { nb: 3, recentes: q.map((x) => x.id), alea: hasard() });
  assert.ok(q2.every((x) => !q.some((y) => y.id === x.id)));
});

test("chrono : calculé sur l'heure de fin, jamais négatif", () => {
  const e = X.creerExamen(lot(1, 2), 1000, { alea: hasard() });
  assert.equal(X.tempsRestant(e, 1000), 30 * 60 * 1000);
  assert.equal(X.tempsRestant(e, 1000 + 10 * 60 * 1000), 20 * 60 * 1000); // écran éteint 10 min
  assert.equal(X.tempsRestant(e, e.fin + 5000), 0);
});

test("chrono : affichage", () => {
  assert.equal(X.formaterTemps(30 * 60 * 1000), "30:00");
  assert.equal(X.formaterTemps(65 * 1000), "1:05");
  assert.equal(X.formaterTemps(1), "0:01");
  assert.equal(X.formaterTemps(0), "0:00");
});

test("note : enregistrée sans modifier l'examen reçu, puis question suivante", () => {
  const e = X.creerExamen(lot(1, 2), 0, { alea: hasard() });
  const e2 = X.noterQuestion(e, 0, reussi, 10);
  assert.equal(e.questions[0].note, null);
  assert.equal(e2.questions[0].note, 1);
  assert.equal(X.questionSuivante(e2), 1);
  assert.equal(X.estTermine(e2, 10), false);
  assert.equal(X.estTermine(X.noterQuestion(e2, 1, rate, 20), 20), true); // un raté est bien traité
});

test("note : ignorée après la fin, refusée si invalide", () => {
  const e = X.creerExamen(lot(1, 2), 0, { duree: 100, alea: hasard() });
  assert.equal(X.noterQuestion(e, 0, reussi, 100), e);
  assert.equal(X.estTermine(e, 100), true);
  assert.throws(() => X.noterQuestion(e, 0, 3, 10), RangeError);
  assert.throws(() => X.noterQuestion(e, 9, rate, 10), RangeError);
});

test("bilan : score global, par activité, par compétence", () => {
  const b = X.faireBilan({ questions: [
    { id: "a", cp: 1, note: reussi }, { id: "b", cp: 1, note: partiel },
    { id: "c", cp: 2, note: rate }, { id: "d", cp: 2, note: null },
  ] }, COMPETENCES);
  assert.deepEqual([b.score, b.total, b.traitees], [38, 4, 3]); // 1,5 / 4
  assert.deepEqual(b.parCompetence.map((c) => c.score), [75, 0, null]); // CP 3 : non couverte, pas 0 %
  assert.deepEqual(b.parActivite.map((a) => [a.at, a.score]), [[1, 38], [2, null]]);
  assert.deepEqual([b.ratees, b.partielles, b.nonTraitees], [["c"], ["b"], ["d"]]);
});

test("enregistrement : historique, carte ratée due demain, les autres inchangées, XP", () => {
  const p0 = M.progressionVide();
  const etat = { rep: 3, ef: 2.5, intervalle: 20, due: "2027-01-10", echecs: 0 };
  p0.cartes = { a: { ...etat }, b: { ...etat }, c: { ...etat } };
  const e = { debut: 0, fin: 1800000, questions: [
    { id: "a", cp: 1, note: reussi }, { id: "b", cp: 1, note: rate }, { id: "c", cp: 2, note: partiel }, { id: "d", cp: 2, note: null }] };
  const p = X.enregistrerExamen(p0, e, "2026-12-23", 600000);
  assert.deepEqual([p.examens.length, p.examens[0].jour, p.examens[0].duree], [1, "2026-12-23", 600000]);
  assert.deepEqual([p.cartes.b.due, p.cartes.b.echecs], ["2026-12-24", 1]);
  assert.deepEqual([p.cartes.a, p.cartes.c, p.cartes.d], [etat, etat, undefined]);
  assert.equal(p.xp.total, 2 * M.XP_BONNE + M.XP_RATEE);
  assert.equal(p0.examens, undefined);
  assert.equal(S.valider(p), null);
  assert.deepEqual(X.cartesDejaPosees(p), ["a", "b", "c", "d"]);
  assert.equal(X.enregistrerExamen(p, e, "2026-12-23", 9e9).examens[1].duree, 1800000); // app rouverte bien après
});

test("enregistrement : sans réponse rien n'est gardé, 100 examens au plus", () => {
  const vide = { debut: 0, fin: 1, questions: [{ id: "a", cp: 1, note: null }] };
  let p = M.progressionVide();
  assert.equal(X.enregistrerExamen(p, vide, "2026-12-23", 1), p);
  const e = { debut: 0, fin: 1, questions: [{ id: "a", cp: 1, note: reussi }] };
  for (let i = 0; i < 105; i++) p = X.enregistrerExamen(p, e, "2026-12-23", 1);
  assert.equal(p.examens.length, X.EXAMENS_GARDES);
});

test("reprise : examen en cours gardé, abîmé ou effacé", () => {
  const m = new Map();
  const st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  const e = X.creerExamen(lot(1, 3), 0, { alea: hasard() });
  S.sauverExamenEnCours(e, st);
  assert.deepEqual(S.chargerExamenEnCours(st), e);
  S.sauverExamenEnCours(null, st);
  assert.equal(S.chargerExamenEnCours(st), null);
  m.set(S.CLE_EXAMEN, "{abîmé");
  assert.equal(S.chargerExamenEnCours(st), null);
  assert.match(S.valider({ ...M.progressionVide(), examens: [{}] }), /examens/);
});

test("entretien éclair : 5 compétences différentes, 3 questions sur le projet au plus, 8 min", () => {
  const cartes = [1, 2, 3, 4, 5, 6, 7].flatMap((cp) => [...lot(cp, 5).map((c) => ({ ...c, module: "cours" })),
    { id: `p${cp}`, cp, module: X.MODULE_PROJET }]);
  const e = X.creerExamen(cartes, 1000, { ...X.ECLAIR, alea: hasard(5) });
  assert.equal(e.fin - e.debut, 8 * 60000);
  assert.equal(new Set(e.questions.map((q) => q.cp)).size, 5);
  assert.equal(e.questions.filter((q) => q.id.startsWith("p")).length, 3);
});
