import { test } from "node:test";
import assert from "node:assert/strict";
import { anglaisDe, choisirVoix, texteALire, boutonEcoute } from "../app/js/parole.js";

test("anglais : l'italique seulement, ni le gras ni le français", () => {
  assert.equal(anglaisDe("Que veut dire *root cause* ?"), "root cause");
  assert.equal(anglaisDe("**Titre** : *Tag it `keep`.*\nÀ retenir : *unless*"), "Tag it keep.\nunless");
  assert.equal(anglaisDe("Du **gras** seul"), "");
});

test("texte lu : réponse si elle a de l'anglais, sinon question ; CP 11 seulement", () => {
  const vocab = { cp: 11, question: "Que veut dire *outage* ?", reponse: "Une panne" };
  const phrase = { cp: 11, question: "Écris « merci »", reponse: "*Thank you*" };
  assert.equal(texteALire(vocab, true), "outage");
  assert.deepEqual([texteALire(phrase, false), texteALire(phrase, true)], ["", "Thank you"]);
  assert.equal(texteALire({ ...vocab, cp: 9 }, true), "");
});

test("voix : anglaise et locale, américaine de préférence ; sans voix, pas de bouton", () => {
  const v = (lang, localService) => ({ lang, localService });
  assert.equal(choisirVoix([v("fr-FR", true), v("en-US", false)]), null);
  assert.equal(choisirVoix([v("en-GB", true), v("en_US", true)]).lang, "en_US");
  assert.equal(boutonEcoute({ cp: 11, question: "*outage*", reponse: "x" }), "");
});
