// mascotte.js : la mascotte, un petit terminal dont le visage est un prompt. Dessin original.
// Une humeur = un visage en texte, une couleur d'écran et une position des bras.

const HUMEURS = {
  neutre: { visage: '&gt;<tspan class="curseur">_</tspan>', couleur: "#4ade80", bras: "bas" },
  pense: { visage: "o_o", couleur: "#7dd3fc", bras: "bas" },
  content: { visage: "^_^", couleur: "#4ade80", bras: "haut" },
  fete: { visage: "^o^", couleur: "#fde047", bras: "haut" },
  rate: { visage: "&gt;_&lt;", couleur: "#fbbf24", bras: "bas" },
};
const BRAS = { bas: "M10 48L3 60M94 48l7 12", haut: "M10 48L2 32M94 48l8-16" };

export function mascotte(humeur = "neutre", taille = 104) {
  const h = HUMEURS[humeur] ?? HUMEURS.neutre;
  return `<svg class="mascotte ${humeur}" width="${taille}" height="${Math.round(taille * 0.92)}" viewBox="0 0 104 96" aria-hidden="true">
    <g stroke="#3b82f6" stroke-linecap="round" fill="none"><path d="M34 80v10M70 80v10" stroke-width="7"/><path d="${BRAS[h.bras]}" stroke-width="6"/></g>
    <rect x="10" y="10" width="84" height="70" rx="16" fill="#3b82f6"/>
    <rect x="17" y="26" width="70" height="46" rx="9" fill="#0b1220"/>
    <circle cx="23" cy="18" r="3" fill="#f87171"/><circle cx="32" cy="18" r="3" fill="#fbbf24"/><circle cx="41" cy="18" r="3" fill="#4ade80"/>
    <text x="52" y="58" text-anchor="middle" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="26" font-weight="700" fill="${h.couleur}">${h.visage}</text>
  </svg>`;
}
