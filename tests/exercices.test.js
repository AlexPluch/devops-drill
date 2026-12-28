// Textes à trou, recherche et raccourcis clavier.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fabriquerTrou, tourDeTrou, TROU } from "../app/js/trous.js";
import { chercher } from "../app/js/recherche.js";
import { cible } from "../app/js/clavier.js";

const alea = (g = 1) => () => ((g = (g * 16807) % 2147483647) / 2147483647);
const carte = (id, question, reponse, module = "07 - Docker") => ({ id, question, reponse, module, theme: "T" });
const autres = ["rmi", "build", "pull", "push", "exec"].map((m) => carte(m, `Que fait ${m} ?`, `On lance \`docker ${m} image\` depuis le terminal.`));
const bonne = carte("x", "Comment arrêter un conteneur ?", "On lance `docker stop nom` dans un terminal, puis on vérifie le résultat obtenu.");

test("trou : le terme disparaît du texte, 4 choix distincts, la bonne réponse est repérée", () => {
  const t = fabriquerTrou(bonne, [bonne, ...autres], alea());
  assert.ok(t.texte.includes(TROU) && !t.texte.includes("docker stop"));
  assert.equal(new Set(t.choix).size, 4);
  assert.equal(t.choix[t.bonne], "`docker stop nom`");
});

test("trou : refusé si la question donne la réponse, si le contexte est trop court ou sans leurres", () => {
  const cartes = (c) => [c, ...autres];
  const donne = { ...bonne, question: "Que fait `docker stop nom` ?" };
  const court = { ...bonne, reponse: "`docker stop nom`" };
  assert.equal(fabriquerTrou(donne, cartes(donne), alea()), null);
  assert.equal(fabriquerTrou(court, cartes(court), alea()), null);
  assert.equal(fabriquerTrou(bonne, [bonne, autres[0]], alea()), null);
});

test("trou : jamais sur un mot courant en gras, ni sur les cartes d'anglais ou de projet", () => {
  const gras = { ...bonne, reponse: "Les données sont **perdues** quand le conteneur est supprimé sans volume." };
  assert.equal(fabriquerTrou(gras, [gras, ...autres], alea()), null);
  const projet = { ...bonne, module: "14 - Mon projet" };
  assert.equal(fabriquerTrou(projet, [projet, ...autres.map((c) => ({ ...c, module: projet.module }))], alea()), null);
});

test("trou : une fois sur deux, jamais sur une carte nouvelle ou qui vient d'être ratée", () => {
  assert.deepEqual([undefined, { rep: 0 }, { rep: 1 }, { rep: 2 }, { rep: 3 }].map(tourDeTrou), [false, false, true, false, true]);
});

test("recherche : accents et casse ignorés, tous les mots, question avant réponse", () => {
  const cartes = [carte("r", "Autre", "Une réplication des données"), carte("q", "La Réplication ?", "Copier des données")];
  assert.deepEqual(chercher(cartes, "replication DONNEES").cartes.map((c) => c.id), ["q", "r"]);
  assert.equal(chercher(cartes, "réplication absent").total, 0);
  assert.equal(chercher(cartes, "a").total, 0);
  assert.deepEqual([chercher(cartes, "donnees", 1).total, chercher(cartes, "donnees", 1).cartes.length], [2, 1]);
});

test("clavier : chaque touche vise un bouton présent, un choix désactivé est ignoré", () => {
  const choix = [{ disabled: false }, { disabled: true }];
  const doc = { querySelector: (s) => s, querySelectorAll: () => choix };
  assert.equal(cible("1", doc), choix[0]);
  assert.equal(cible("2", doc), null);
  assert.equal(cible("4", doc), null);
  assert.equal(cible("a", doc), null);
  assert.match(cible(" ", doc), /#voir/);
  assert.match(cible("Escape", doc), /#quitter/);
});
