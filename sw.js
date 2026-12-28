// sw.js : service worker de DevOps Drill (marche hors ligne).
//
// Le navigateur installe ce script à part de la page ; il intercepte ensuite chaque requête
// de l'app et peut répondre depuis un cache local.
// - Coquille de l'app (HTML, CSS, JS, icônes) : mise en cache à l'installation, servie depuis
//   le cache. Pour livrer une nouvelle version de l'app, changer VERSION : le navigateur voit
//   que sw.js a changé, installe le nouveau, qui recharge la coquille et efface l'ancien cache.
// - cartes.json : servi depuis le cache tout de suite, et rafraîchi en arrière-plan depuis le
//   réseau (« stale-while-revalidate ») : les nouvelles cartes apparaissent à l'ouverture suivante.

const VERSION = "8f17042d5a";
const CACHE = `devops-drill-${VERSION}`;
const COQUILLE = [
  "./", "index.html", "manifest.webmanifest", "css/app.css",
  "js/app.js", "js/moteur.js", "js/stockage.js", "js/md.js",
  "js/examen.js", "js/icones.js", "js/mascotte.js", "js/parcours.js", "js/recompenses.js", "js/ecrans.js", "js/vues-examen.js", "js/statistiques.js", "js/vues-stats.js", "js/parole.js", "js/trous.js", "js/echeance.js", "js/recherche.js", "js/clavier.js", "js/effets.js", "tiers/confetti.js",
  "polices/nunito-latin-wght-normal.woff2",
  "icones/icone-192.png", "icones/icone-512.png", "icones/apple-touch-icon.png",
  "cartes.json",
];

// cache: "reload" ignore le cache HTTP du navigateur : sinon l'installation pourrait mélanger des
// fichiers de l'ancienne version et de la nouvelle.
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(COQUILLE.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k.startsWith("devops-drill-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // le reste passe tel quel

  if (url.pathname.endsWith("/cartes.json")) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const enCache = await c.match("cartes.json");
      const reseau = fetch(e.request).then((r) => { if (r.ok) c.put("cartes.json", r.clone()); return r; });
      if (enCache) { e.waitUntil(reseau.catch(() => {})); return enCache; }
      return reseau;
    }));
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true })
      .then((r) => r || fetch(e.request))
      .catch(() => (e.request.mode === "navigate" ? caches.match("index.html") : Response.error())),
  );
});
