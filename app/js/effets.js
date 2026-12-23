// effets.js : sons, vibrations et confettis. Rien ici n'est nécessaire pour apprendre : si le
// navigateur ne sait pas faire, l'effet est simplement absent.
//
// Les sons sont calculés par le navigateur (Web Audio), sans fichier : chaque son est une suite
// de notes [fréquence en Hz, départ en s, durée en s, volume]. Les navigateurs n'autorisent le
// son qu'après un geste : le contexte audio est donc créé au premier son, qui suit un appui.

import confetti from "../tiers/confetti.js";

const CLE = "devops-drill:son"; // réglage de l'appareil : à part de la progression exportée
const SONS = {
  appui: [[440, 0, 0.06, 0.07]],
  juste: [[523, 0, 0.18], [659, 0.09, 0.18], [784, 0.18, 0.35]], // do, mi, sol : accord montant
  moyen: [[440, 0, 0.14, 0.1], [494, 0.1, 0.2, 0.1]],
  faux: [[262, 0, 0.2, 0.12], [208, 0.13, 0.32, 0.12]], // deux notes graves, douces
  fin: [[523, 0, 0.15], [659, 0.12, 0.15], [784, 0.24, 0.15], [1047, 0.36, 0.6]],
};
const VIBRATIONS = { appui: 8, juste: 20, moyen: 15, faux: [30, 50, 30], fin: [30, 60, 30, 60, 80] };

let contexte = null;
let actif = lire();

function lire() {
  try { return localStorage.getItem(CLE) !== "non"; } catch { return true; }
}

export const sonActif = () => actif;

export function basculerSon() {
  actif = !actif;
  try { localStorage.setItem(CLE, actif ? "oui" : "non"); } catch { /* réglage non gardé */ }
  if (actif) jouer("juste");
  return actif;
}

// Le bouton muet coupe aussi les vibrations : on le touche pour être discret.
export function jouer(nom) {
  if (!actif) return;
  navigator.vibrate?.(VIBRATIONS[nom]);
  const Contexte = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Contexte) return;
  try {
    contexte ??= new Contexte();
    contexte.resume();
    for (const [frequence, depart, duree, volume = 0.16] of SONS[nom]) {
      const t = contexte.currentTime + depart;
      const osc = contexte.createOscillator();
      const gain = contexte.createGain();
      osc.type = nom === "faux" ? "sine" : "triangle";
      osc.frequency.value = frequence;
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duree); // extinction progressive, sans « clic »
      osc.connect(gain).connect(contexte.destination);
      osc.start(t);
      osc.stop(t + duree);
    }
  } catch { /* audio refusé : l'app continue sans son */ }
}

const COULEURS = ["#3b82f6", "#fbbf24", "#4ade80", "#f472b6"];

export function confettis(grand = false) {
  const base = { colors: COULEURS, disableForReducedMotion: true };
  if (!grand) return void confetti({ ...base, particleCount: 28, spread: 60, startVelocity: 28, scalar: 0.8, origin: { y: 0.45 } });
  confetti({ ...base, particleCount: 80, angle: 60, spread: 65, origin: { x: 0, y: 0.7 } });
  confetti({ ...base, particleCount: 80, angle: 120, spread: 65, origin: { x: 1, y: 0.7 } });
}
