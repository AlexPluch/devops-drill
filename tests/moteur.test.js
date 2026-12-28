// Tests du moteur et du stockage : node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import * as M from "../app/js/moteur.js";
import * as S from "../app/js/stockage.js";

const J = "2026-12-21";

function carte(id, module, reponse, types) {
  return { id, module, question: `Q ${id}`, reponse, types: types ?? M_types(reponse) };
}
function M_types(r) {
  const t = ["flashcard"];
  if (/^`[^`]+`\s*[.;]?$/.test(r)) t.push("saisie");
  if (!r.includes("\n") && r.length <= 90) t.push("qcm");
  return t;
}

test("dates : ajout de jours avec changement de mois et d'année", () => {
  assert.equal(M.ajouterJours("2026-12-31", 1), "2027-01-01");
  assert.equal(M.ajouterJours("2027-02-28", 1), "2027-03-01");
  assert.equal(M.ecartJours("2026-12-30", "2027-01-02"), 3);
  // changement d'heure (fin mars) : toujours 1 jour
  assert.equal(M.ecartJours("2027-03-27", "2027-03-28"), 1);
});

test("SM-2 : intervalles 1, 3 puis × facilité quand tout est su", () => {
  let e = M.etatInitial();
  const intervalles = [];
  let jour = J;
  for (let i = 0; i < 5; i++) {
    e = M.sm2(e, M.NOTES.savais, jour);
    intervalles.push(e.intervalle);
    jour = e.due;
  }
  // ef monte de 0,1 à chaque 5 : 2,6 puis 2,7… → 3 × 2,8 ≈ 8, 8 × 2,9 ≈ 23
  assert.deepEqual(intervalles, [1, 3, 8, 23, 69]);
  assert.equal(e.rep, 5);
});

test("SM-2 : une carte ratée repart à zéro et revient demain", () => {
  let e = M.sm2(M.etatInitial(), 5, J);
  e = M.sm2(e, 5, e.due);
  const avant = e.ef;
  e = M.sm2(e, M.NOTES.aRevoir, "2026-12-25");
  assert.equal(e.rep, 0);
  assert.equal(e.intervalle, 1);
  assert.equal(e.due, "2026-12-26");
  assert.equal(e.echecs, 1);
  assert.ok(e.ef < avant, "la facilité baisse");
});

test("SM-2 : la facilité ne descend jamais sous 1,3", () => {
  let e = M.etatInitial();
  for (let i = 0; i < 20; i++) e = M.sm2(e, 0, J);
  assert.equal(e.ef, 1.3);
});

test("leçon : cartes dues d'abord (la plus en retard en tête), puis 6 nouvelles au plus", () => {
  const cartes = Array.from({ length: 20 }, (_, i) => carte(`c${i}`, "07 - Docker", `réponse ${i}`));
  const p = M.progressionVide();
  p.cartes.c5 = { ...M.etatInitial(), rep: 1, intervalle: 1, due: "2026-12-20" };
  p.cartes.c3 = { ...M.etatInitial(), rep: 1, intervalle: 1, due: "2026-12-18" };
  p.cartes.c9 = { ...M.etatInitial(), rep: 1, intervalle: 3, due: "2026-12-24" }; // pas encore due
  const lecon = M.composerLecon(cartes, p, J).map((c) => c.id);
  assert.deepEqual(lecon, ["c3", "c5", "c0", "c1", "c2", "c4", "c6", "c7"]);
});

test("leçon : filtre par module et taille maximale", () => {
  const cartes = [
    ...Array.from({ length: 15 }, (_, i) => carte(`d${i}`, "07 - Docker", `r${i}`)),
    carte("g1", "02 - Git", "`git log`"),
  ];
  const p = M.progressionVide();
  for (let i = 0; i < 12; i++) p.cartes[`d${i}`] = { ...M.etatInitial(), rep: 1, due: "2026-12-01" };
  const lecon = M.composerLecon(cartes, p, J, { module: "07 - Docker" });
  assert.equal(lecon.length, M.TAILLE_LECON);
  assert.ok(lecon.every((c) => c.module === "07 - Docker"));
});

test("exercice : découverte en flashcard, puis saisie > qcm > flashcard", () => {
  const cmd = carte("a", "02 - Git", "`git status`.");
  const courte = carte("b", "02 - Git", "Le dépôt distant.");
  const longue = carte("c", "02 - Git", "x".repeat(200));
  const vu = { rep: 1 };
  assert.equal(M.choisirExercice(cmd, undefined), "flashcard");
  assert.equal(M.choisirExercice(cmd, vu), "saisie");
  assert.equal(M.choisirExercice(courte, vu), "qcm");
  assert.equal(M.choisirExercice(longue, vu), "flashcard");
});

test("QCM : 4 choix distincts, une seule bonne, leurres de même nature", () => {
  const cartes = [
    carte("a", "07 - Docker", "`docker ps -a`"),
    carte("b", "07 - Docker", "`docker images`"),
    carte("c", "07 - Docker", "`docker logs`"),
    carte("d", "07 - Docker", "Une image en couches."), // phrase : pas un leurre pour une commande
    carte("e", "02 - Git", "`git log`"),
  ];
  let graine = 1;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const q = M.fabriquerQcm(cartes[0], cartes, alea);
  assert.equal(q.choix.length, 4);
  assert.equal(new Set(q.choix).size, 4);
  assert.equal(q.choix[q.bonne], "`docker ps -a`");
  assert.ok(q.choix.every((c) => !c.endsWith(".")), "pas de point final qui trahit");
  assert.ok(q.choix.every((c) => c.startsWith("`")), "que des commandes");
  assert.ok(q.choix.includes("`git log`"), "complété par un autre module");
});

test("QCM : leurres du même thème en priorité", () => {
  const cartes = [
    { ...carte("a", "11 - AWS", "Une zone de disponibilité."), theme: "Infra mondiale" },
    { ...carte("b", "11 - AWS", "Une Région AWS."), theme: "Infra mondiale" },
    { ...carte("c", "11 - AWS", "Un point de présence."), theme: "Infra mondiale" },
    { ...carte("d", "11 - AWS", "Un datacenter."), theme: "Infra mondiale" },
    { ...carte("e", "11 - AWS", "Le modèle de responsabilité."), theme: "Sécurité" },
  ];
  const q = M.fabriquerQcm(cartes[0], cartes);
  assert.ok(!q.choix.includes("Le modèle de responsabilité"), "autre thème écarté quand le thème suffit");
});

test("saisie : tolère espaces, point final, prompt et guillemets ; casse stricte", () => {
  const c = carte("a", "01 - Terminal", '`grep -r "TODO" .`');
  assert.ok(M.verifierSaisie('grep -r "TODO" .', c));
  assert.ok(M.verifierSaisie('  $ grep  -r “TODO” .  ', c));
  assert.ok(!M.verifierSaisie('grep -R "TODO" .', c));
  const p = carte("b", "01 - Terminal", "`pwd`.");
  assert.ok(M.verifierSaisie("pwd", p));
  assert.ok(M.verifierSaisie("rate", { reponse: "`rate()`" }));
});

test("série : continue le lendemain, reste le même jour, casse après un trou", () => {
  let p = M.progressionVide();
  p = M.terminerLecon(p, "2026-12-20");
  p = M.terminerLecon(p, "2026-12-21");
  p = M.terminerLecon(p, "2026-12-21");
  assert.equal(p.serie.jours, 2);
  assert.equal(M.serieActuelle(p, "2026-12-22"), 2, "encore possible aujourd'hui");
  assert.equal(M.serieActuelle(p, "2026-12-23"), 0, "perdue après un jour sans leçon");
  p = M.terminerLecon(p, "2026-12-24");
  assert.equal(p.serie.jours, 1);
  assert.equal(p.serie.record, 2);
});

test("XP et objectif du jour, sans modifier la progression reçue", () => {
  const p0 = M.progressionVide();
  let p = M.enregistrerReponse(p0, "a", M.NOTES.juste, J);
  p = M.enregistrerReponse(p, "b", M.NOTES.faux, J);
  assert.equal(p.xp.total, M.XP_BONNE + M.XP_RATEE);
  assert.deepEqual(M.objectifDuJour(p, J), { fait: 12, objectif: 50, atteint: false });
  assert.deepEqual(p0.cartes, {}, "pas d'effet de bord");
});

test("stockage : aller-retour, données abîmées, import refusé", () => {
  const memoire = new Map();
  const st = { getItem: (k) => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, v) };
  assert.equal(S.ouvrir(st).etat, "vide");
  const p = M.enregistrerReponse(M.progressionVide(), "a", 5, J);
  S.sauver(p, st);
  assert.deepEqual(S.ouvrir(st), { progression: p, etat: "ok" });
  memoire.set(S.CLE, "{pas du json");
  assert.deepEqual(S.ouvrir(st), { progression: p, etat: "secours" }, "la copie de secours est restaurée");
  assert.equal(memoire.get(S.CLE_ILLISIBLE), "{pas du json", "le texte abîmé est gardé");
  memoire.delete(S.CLE);
  assert.equal(S.ouvrir(st).etat, "secours", "clé effacée : la copie sert aussi");
  memoire.set(S.CLE, "abîmé"); memoire.set(S.CLE_SECOURS, "abîmé aussi");
  assert.equal(S.ouvrir(st).etat, "perdue");
  assert.deepEqual(S.ouvrir(st).progression.cartes, {}, "repart de zéro sans planter");
  assert.ok(S.importer("nimporte quoi").erreur);
  assert.match(S.importer(JSON.stringify({ version: 99 })).erreur, /version/);
  assert.deepEqual(S.importer(S.exporter(p)).progression, p);
});

test("QCM généré par IA : ses propres choix, bonne réponse bien repérée", async () => {
  const { fabriquerQcm } = await import("../app/js/moteur.js");
  const carte = { id: "x", module: "11", reponse: "Longue réponse de la note.\nSur deux lignes.", types: ["flashcard", "qcm"],
    qcm: { bonne: "Résumé fidèle", leurres: ["Faux 1", "Faux 2", "Faux 3"], ia: "qwen2.5:7b" } };
  const r = fabriquerQcm(carte, [carte], () => 0.3);
  assert.equal(r.choix.length, 4);
  assert.equal(r.choix[r.bonne], "Résumé fidèle");
  assert.equal(r.ia, true);
  assert.deepEqual([...r.choix].sort(), ["Faux 1", "Faux 2", "Faux 3", "Résumé fidèle"]);
});

test("QCM classique : les résumés longs convertis par l'IA ne servent pas de leurres", async () => {
  const { fabriquerQcm } = await import("../app/js/moteur.js");
  const mk = (id, reponse, extra = {}) => ({ id, module: "11", theme: "t", reponse, types: ["flashcard", "qcm"], ...extra });
  const cible = mk("a", "Amazon EBS");
  const longue = mk("b", "Une réponse longue\nsur deux lignes", { qcm: { bonne: "x", leurres: ["y", "z", "w"] } });
  const autres = [mk("c", "Amazon S3"), mk("d", "Amazon EFS"), mk("e", "RDS")];
  const r = fabriquerQcm(cible, [cible, longue, ...autres], () => 0.5);
  assert.ok(!r.choix.some((c) => c.includes("\n")));
  assert.equal(r.choix.length, 4);
});

test("QCM généré : aucun choix ne garde son point final", async () => {
  const { fabriquerQcm } = await import("../app/js/moteur.js");
  const carte = { id: "x", reponse: "r", types: ["qcm"], qcm: { bonne: "Bonne réponse.", leurres: ["Faux un", "Faux deux.", "Faux trois"] } };
  const r = fabriquerQcm(carte, [carte], () => 0.1);
  assert.ok(r.choix.every((c) => !c.endsWith(".")));
  assert.equal(r.choix[r.bonne], "Bonne réponse");
});

test("leçon du jour équilibrée : la compétence la moins vue d'abord, puis tour de rôle", () => {
  const cartes = [1, 2, 3].flatMap((cp) => Array.from({ length: 10 }, (_, i) => ({ id: `${cp}-${i}`, cp, module: `m${cp}` })));
  const vu = M.enregistrerReponse(M.progressionVide(), "1-0", 5, "2026-12-20");
  const demain = { ...vu, cartes: { "1-0": { ...vu.cartes["1-0"], due: "2027-01-30" } } };
  assert.deepEqual(M.composerLecon(cartes, demain, J, { equilibre: true }).map((c) => c.id), ["2-0", "3-0", "1-1", "2-1", "3-1", "1-2"]);
  assert.deepEqual(M.composerLecon(cartes, demain, J).map((c) => c.id).slice(0, 2), ["1-1", "1-2"], "sans l'option : l'ordre des notes");
});

test("leçon équilibrée : modules d'une même compétence à tour de rôle, cartes sans compétence comprises", () => {
  const cartes = [["a", 1, "m1"], ["b", 1, "m1"], ["c", 1, "m2"], ["d", null, "m9"]].map(([id, cp, module]) => ({ id, cp, module }));
  assert.deepEqual(M.composerLecon(cartes, M.progressionVide(), J, { equilibre: true }).map((c) => c.id), ["a", "d", "c", "b"]);
});

test("rappel d'export : à partir de 30 cartes, puis tous les 14 jours", () => {
  const p = { cartes: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i, {}])) };
  assert.equal(S.rappelExport({ cartes: {} }, "2026-12-28", null), null);
  assert.equal(S.rappelExport(p, "2026-12-28", null), "jamais");
  assert.equal(S.rappelExport(p, "2026-12-28", "2026-12-15"), null);
  assert.equal(S.rappelExport(p, "2026-12-28", "2026-12-14"), "ancien");
});
