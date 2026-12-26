// md.js : rendu Markdown minimal des cartes (gras, italique, code, blocs de code, listes,
// liens). Le HTML est échappé AVANT toute mise en forme : un « <script> » écrit dans une note
// s'affiche comme du texte, il ne s'exécute jamais.

export function echapper(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function enLigne(s) {
  // le code d'abord, mis de côté pour que ** ou _ à l'intérieur ne soient pas interprétés
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  // espaces insécables de la typographie française, hors code : pas de « ? » seul à la ligne
  s = s.replace(/« /g, "«\u00a0").replace(/ (?=[»?!:;%](?:\s|$|[.,)<]))/g, "\u00a0");
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
}

export function rendre(markdown) {
  const lignes = echapper(markdown).split("\n");
  const html = [];
  let liste = null, code = null, para = [];
  const finPara = () => {
    if (para.length) html.push(`<p>${para.map(enLigne).join("<br>")}</p>`);
    para = [];
  };
  const finListe = () => {
    if (liste) html.push(`</${liste}>`);
    liste = null;
  };
  for (const l of lignes) {
    if (code !== null) {
      if (l.trim().startsWith("```")) {
        html.push(`<pre><code>${code.join("\n")}</code></pre>`);
        code = null;
      } else code.push(l);
      continue;
    }
    if (l.trim().startsWith("```")) { finPara(); finListe(); code = []; continue; }
    const puce = l.match(/^\s*(?:[-*+]|(\d+)[.)])\s+(.*)$/);
    if (puce) {
      const [, n, texte] = puce;
      const type = n ? "ol" : "ul";
      finPara();
      if (liste !== type) {
        finListe();
        // une liste coupée par un bloc de code reprend à son numéro
        html.push(n > 1 ? `<ol start="${n}">` : `<${type}>`);
        liste = type;
      }
      html.push(`<li>${enLigne(texte)}</li>`);
      continue;
    }
    if (!l.trim()) { finPara(); finListe(); continue; }
    finListe();
    para.push(l.replace(/^&gt;\s?/, "")); // citation simple : on garde le texte
  }
  if (code !== null) html.push(`<pre><code>${code.join("\n")}</code></pre>`);
  finPara(); finListe();
  return html.join("");
}

// Rendu d'une seule ligne, sans paragraphe (pour l'intérieur d'un bouton).
export function rendreLigne(markdown) {
  return enLigne(echapper(markdown.replace(/\s*\n\s*/g, " ")));
}
