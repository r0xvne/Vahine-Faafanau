// Fichier généré par outils/build-sw.py : ne pas modifier à la main.
// Met tout le site en mémoire sur l'appareil pour qu'il marche sans internet.
const VERSION = "20261130-143650";
const CACHE = "faafanau-" + VERSION;
const FICHIERS = [
 "./",
 "config.js",
 "cours-incontinence.html",
 "cours-metrorragies-t1.html",
 "cours-rcf-fiche.html",
 "cours-rcf-polycopie.html",
 "cours-reeducation-perineale.html",
 "cours-rubeole.html",
 "cours-toxo-rubeole.html",
 "icone-180.png",
 "icone-192.png",
 "icone-512.png",
 "icone-maskable-512.png",
 "index.html",
 "installer.html",
 "jeu-legislation.html",
 "jeu-metrorragies-t3.html",
 "jeu-perinee.html",
 "jeu-rcf.html",
 "jeu-revisions-maieutique.html",
 "jeu-schemas-perinee.html",
 "jeu-statique-pelvienne.html",
 "jeux.js",
 "manifest.webmanifest",
 "sortable.min.js",
 "supabase.js",
 "sync.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(FICHIERS.map((f) => c.add(new Request(f, { cache: "reload" })).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("faafanau-") && k !== CACHE && k !== "faafanau-polices").map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Polices Google : en mémoire dès la première visite
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open("faafanau-polices").then((c) =>
      c.match(req).then((r) => r || fetch(req).then((rep) => { c.put(req, rep.clone()); return rep; }).catch(() => new Response("", { status: 503 })))
    ));
    return;
  }
  if (url.origin !== self.location.origin) return; // base de données : toujours en direct

  // Fichiers du site : réponse immédiate depuis l'appareil, mise à jour en arrière-plan
  e.respondWith(caches.open(CACHE).then((c) =>
    c.match(req, { ignoreSearch: true }).then((enCache) => {
      const reseau = fetch(req).then((rep) => {
        if (rep && rep.ok) c.put(new Request(url.pathname), rep.clone());
        return rep;
      }).catch(() => null);
      if (enCache) { e.waitUntil(reseau); return enCache; }
      return reseau.then((rep) => rep || c.match("./index.html") || new Response("Hors ligne", { status: 503 }));
    })
  ));
});
