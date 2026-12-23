// Un fichier oublié dans la liste de sw.js casse l'app hors ligne sans rien dire en ligne.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const APP = new URL("../app/", import.meta.url);
const coquille = readFileSync(new URL("sw.js", APP), "utf8").match(/COQUILLE = \[([\s\S]*?)\];/)[1]
  .match(/"([^"]+)"/g).map((s) => s.slice(1, -1));

test("hors ligne : chaque script, style et police de app/ est dans la coquille", () => {
  const attendus = ["js", "css", "polices", "tiers"].flatMap((d) =>
    readdirSync(new URL(`${d}/`, APP)).filter((f) => !f.endsWith(".txt")).map((f) => `${d}/${f}`));
  assert.deepEqual(attendus.filter((f) => !coquille.includes(f)), []);
});

test("hors ligne : la coquille ne cite aucun fichier absent (l'installation échouerait)", () => {
  // cartes.json est généré par extraire.py, absent d'un dépôt fraîchement cloné
  const absents = coquille.filter((f) => f !== "./" && f !== "cartes.json" && !existsSync(new URL(f, APP)));
  assert.deepEqual(absents, []);
});
