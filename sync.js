// Sauvegarde de la progression d'un jeu ou d'un cours, en ligne et hors ligne.
// À inclure dans le <head> de chaque page, APRÈS config.js, supabase.js et jeux.js :
// <script src="sync.js" data-jeu="ID_DU_JEU"></script>
(function () {
  "use strict";
  var me = document.currentScript;
  var ID = me && me.dataset.jeu;
  var ACCUEIL = (me && me.dataset.accueil) || "index.html";
  var JEU = (window.JEUX || []).filter(function (j) { return j.id === ID; })[0];
  if (!JEU) { console.warn("[sync] jeu inconnu :", ID); return; }

  if ("serviceWorker" in navigator) {
    try { navigator.serviceWorker.register("sw.js").catch(function () {}); } catch (e) {}
  }

  // Arrivée directe sur la page (lien, favori) : on passe d'abord par l'accueil,
  // qui vérifie la connexion et récupère la dernière sauvegarde.
  var ok = false;
  try { ok = sessionStorage.getItem("hub:ok") === "1"; } catch (e) {}
  if (!ok) {
    location.replace(ACCUEIL + "?jeu=" + encodeURIComponent(ID));
    document.write('<plaintext style="display:none">'); // empêche la page de démarrer
    return;
  }

  var cfg = window.HUB_CONFIG || {};
  var sb = window.supabase.createClient(cfg.url, cfg.cle);
  var prefixes = JEU.cles || [];
  var K = function (n) { return "hub:" + n + ":" + ID; };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var del = function (k) { try { localStorage.removeItem(k); } catch (e) {} };

  function lireEtat() {
    var o = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (prefixes.some(function (p) { return k.indexOf(p) === 0; })) o[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return o;
  }

  var dernier = get(K("envoye")) || "";
  var sec = +get(K("sec")) || 0, secEnvoye = sec;
  var sessions = (+get(K("ses")) || 0) + 1, sesEnvoye = sessions - 1;
  set(K("ses"), String(sessions));
  var uid = null, enCours = null, sansScore = false;

  // Temps de révision : compté seulement quand la page est visible
  setInterval(function () {
    if (document.visibilityState === "visible") { sec += 5; set(K("sec"), String(sec)); }
  }, 5000);

  function horsLigne() { badge("Hors ligne : sauvegardé sur l'appareil"); }

  function envoyer(force) {
    var etat = lireEtat(), s = JSON.stringify(etat);
    var change = s !== dernier || sec !== secEnvoye || sessions !== sesEnvoye;
    if (change) set(K("attente"), "1"); // modifications pas encore envoyées
    if (!uid) return Promise.resolve();
    if (enCours) return enCours;
    if (!change) return Promise.resolve();
    if (!force && s === dernier && sec - secEnvoye < 30 && sessions === sesEnvoye) return Promise.resolve();
    if (navigator.onLine === false) { horsLigne(); return Promise.resolve(); }
    var maj = new Date().toISOString();
    badge("Sauvegarde…");
    var ligne = { user_id: uid, jeu: ID, etat: etat, secondes: sec, sessions: sessions, maj_le: maj };
    if (JEU.score && !sansScore) { try { ligne.score = Math.max(0, Math.round(JEU.score(etat)) || 0); } catch (e) {} }
    enCours = sb.from("progression").upsert(ligne, { onConflict: "user_id,jeu" }).then(function (r) {
      enCours = null;
      if (r.error && "score" in ligne && /score/i.test(r.error.message || "")) {
        sansScore = true; return envoyer(true); // base pas encore mise à jour : on envoie sans le score
      }
      if (r.error) { horsLigne(); return; }
      dernier = s; secEnvoye = sec; sesEnvoye = sessions;
      set(K("envoye"), s); set(K("ts"), maj); del(K("attente"));
      badge("☁︎ Sauvegardé");
    }, function () { enCours = null; horsLigne(); });
    return enCours;
  }

  function demarrer() {
    return sb.auth.getSession().then(function (r) {
      var session = r.data && r.data.session;
      if (session) { uid = session.user.id; set("hub:uid", uid); envoyer(true); return; }
      if (navigator.onLine === false || get("hub:uid")) {
        // Sans réseau (ou session à rafraîchir) : on continue, tout est gardé sur l'appareil
        uid = null; horsLigne(); return;
      }
      try { sessionStorage.removeItem("hub:ok"); } catch (e) {}
      location.replace(ACCUEIL + "?jeu=" + encodeURIComponent(ID));
    }, function () { horsLigne(); });
  }
  demarrer();
  setInterval(function () { envoyer(false); }, 8000);
  window.addEventListener("online", function () { demarrer().then(function () { envoyer(true); }); });
  window.addEventListener("offline", horsLigne);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") envoyer(true);
  });
  window.addEventListener("pagehide", function () { envoyer(true); });

  // Petit bandeau : retour à l'accueil + état de la sauvegarde
  var etiquette = null, texte = navigator.onLine === false ? "Hors ligne : sauvegardé sur l'appareil" : "☁︎ Connecté", rouge = false;
  function badge(txt, alerte) {
    texte = txt; rouge = !!alerte;
    if (!etiquette) return;
    etiquette.textContent = txt;
    etiquette.style.color = alerte ? "#c0392b" : "";
  }
  function poser() {
    var b = document.createElement("div");
    b.setAttribute("style", "position:fixed;left:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:2147483647;display:flex;align-items:center;gap:8px;" +
      "padding:6px 8px 6px 6px;border-radius:999px;background:rgba(255,255,255,.92);color:#1b1b22;" +
      "box-shadow:0 2px 10px rgba(0,0,0,.18);font:600 13px/1.2 system-ui,sans-serif;max-width:calc(100vw - 20px)");
    var a = document.createElement("a");
    a.href = ACCUEIL;
    a.textContent = "← Accueil";
    a.setAttribute("style", "display:inline-flex;align-items:center;min-height:36px;padding:0 12px;border-radius:999px;" +
      "background:#b0164f;color:#fff;text-decoration:none");
    a.addEventListener("click", function (e) {
      e.preventDefault();
      badge("Sauvegarde…");
      var fini = false, partir = function () { if (!fini) { fini = true; location.href = ACCUEIL; } };
      envoyer(true).then(partir, partir);
      setTimeout(partir, 3000);
    });
    etiquette = document.createElement("span");
    etiquette.textContent = texte;
    if (rouge) etiquette.style.color = "#c0392b";
    etiquette.style.paddingRight = "4px";
    b.appendChild(a); b.appendChild(etiquette);
    document.body.appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", poser); else poser();
})();
