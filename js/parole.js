// parole.js : lecture à voix haute de l'anglais des cartes de la CP 11, par la voix de l'appareil.
//
// Seules les voix locales sont utilisées (localService) : elles marchent hors ligne, alors que
// les autres envoient le texte à un service en ligne. Sans voix anglaise locale, pas de bouton.

import { echapper } from "./md.js";
import { icone } from "./icones.js";

const CP_ANGLAIS = 11;
const synthese = globalThis.speechSynthesis;
synthese?.getVoices(); // la liste se charge en arrière-plan : on la demande dès l'ouverture

// Dans ces cartes, l'anglais est en italique (*…*) et le français non.
export function anglaisDe(markdown) {
  return [...markdown.matchAll(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g)]
    .map((m) => m[2].replace(/`/g, "").trim()).join("\n");
}

export function choisirVoix(voix) {
  const locales = voix.filter((v) => v.localService && /^en([-_]|$)/i.test(v.lang));
  return locales.find((v) => /^en[-_]US/i.test(v.lang)) ?? locales[0] ?? null;
}

const voixAnglaise = () => choisirVoix(synthese?.getVoices() ?? []);

// Une fois la réponse affichée, on lit son anglais ; si elle est en français, celui de la question.
export function texteALire(carte, avecReponse) {
  if (carte.cp !== CP_ANGLAIS) return "";
  return (avecReponse && anglaisDe(carte.reponse)) || anglaisDe(carte.question);
}

export function boutonEcoute(carte, avecReponse = false) {
  const texte = texteALire(carte, avecReponse);
  if (!texte || !voixAnglaise()) return "";
  return `<button class="ecouter" type="button" data-dire="${echapper(texte)}">${icone("son", 22)} Écouter</button>`;
}

export function dire(texte) {
  const voix = voixAnglaise();
  if (!voix) return;
  synthese.cancel(); // un second appui recommence au début
  const phrase = new SpeechSynthesisUtterance(texte);
  Object.assign(phrase, { voice: voix, lang: voix.lang, rate: 0.9 });
  synthese.speak(phrase);
}

export const taire = () => synthese?.cancel();
