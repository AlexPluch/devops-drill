// clavier.js : raccourcis sur PC. Ils cliquent sur les boutons déjà à l'écran, donc aucune règle
// de l'app n'est recopiée ici.
//   Espace ou Entrée : voir la réponse, continuer ; 1 à 4 : choix du QCM ou note ; Échap : retour.

// Renvoie le bouton visé par une touche, ou null.
export function cible(touche, doc) {
  if (touche === "Escape") return doc.querySelector("#quitter, #retour");
  if (touche === " " || touche === "Enter") return doc.querySelector("#voir, #continuer");
  if (/^[1-4]$/.test(touche)) {
    const bouton = doc.querySelectorAll(".choix .bouton, .notes .bouton")[Number(touche) - 1];
    return bouton && !bouton.disabled ? bouton : null;
  }
  return null;
}

export function brancherClavier(doc = document) {
  doc.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const actif = doc.activeElement;
    if (actif?.matches("input, textarea, select") && e.key !== "Escape") return; // on tape du texte
    // Espace et Entrée agissent déjà sur l'élément qui a le focus
    if ((e.key === " " || e.key === "Enter") && actif?.matches("button, a, summary")) return;
    const bouton = cible(e.key, doc);
    if (!bouton) return;
    e.preventDefault();
    bouton.click();
  });
}
