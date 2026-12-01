// Liste des cours et des jeux du site. Pour ajouter un jeu :
// 1. déposer son fichier jeu-xxx.html à côté des autres
// 2. ajouter une ligne ici (id unique, cles = débuts des clés localStorage du jeu)
// 3. coller les 4 lignes <script> dans le <head> du jeu (config.js, supabase, jeux.js, sync.js)
// Score d'un jeu = éléments maîtrisés + records, calculé à partir de la sauvegarde.
var _lire = function (e, k) { try { return JSON.parse(e[k]); } catch (x) { return null; } };
var _somme = function (o) { var t = 0; for (var k in (o || {})) t += +o[k] || 0; return t; };
var _compte = function (o, f) { var n = 0; for (var k in (o || {})) if (f(o[k])) n++; return n; };
window.JEUX = [
  // ---------- COURS (type: "cours") ----------
  { id: "cours-rcf-polycopie", type: "cours", titre: "RCF : bases physiologiques et hypoxie pendant le travail", theme: "Grossesse et accouchement",
    desc: "Le polycopié complet : physiologie, paramètres, classifications, types d'hypoxie, cas cliniques.",
    fichier: "cours-rcf-polycopie.html", cles: ["cours-rcf-polycopie-"] },
  { id: "cours-rcf-fiche", type: "cours", titre: "Fiche RCF : analyse, hypoxie et prise en charge", theme: "Grossesse et accouchement",
    desc: "La fiche de synthèse pour réviser vite.",
    fichier: "cours-rcf-fiche.html", cles: ["cours-rcf-fiche-"] },
  { id: "cours-metrorragies-t1", type: "cours", titre: "Métrorragies du 1er trimestre et fausses couches", theme: "Grossesse et accouchement",
    desc: "Démarche diagnostique et prise en charge des saignements du début de grossesse.",
    fichier: "cours-metrorragies-t1.html", cles: ["cours-metrorragies-t1-"] },
  { id: "cours-toxo-rubeole", type: "cours", titre: "Toxoplasmose et rubéole pendant la grossesse", theme: "Infections et grossesse",
    desc: "Le polycopié sur les deux infections, dépistage et conduite à tenir.",
    fichier: "cours-toxo-rubeole.html", cles: ["cours-toxo-rubeole-"] },
  { id: "cours-rubeole", type: "cours", titre: "Rubéole et grossesse : cours complet", theme: "Infections et grossesse",
    desc: "Sérologie, risque selon le terme, vaccination.",
    fichier: "cours-rubeole.html", cles: ["cours-rubeole-"] },
  // ---------- JEUX ----------
  { id: "revisions-maieutique", titre: "Jeux – Mission Perrotin de novembre 2026", theme: "Grossesse et accouchement",
    desc: "Le grand jeu de révision : questions, cartes et défis sur tous les cours.",
    fichier: "jeu-revisions-maieutique.html",
    score: function (e) { var s = _lire(e, "maieutique-jeux-v1") || {}; return _compte(s.it, function (r) { return r && r.l === 1; }) + _somme(s.best); }, cles: ["maieutique-jeux-v1"] },
  { id: "rcf-aida", titre: "Jeux RCF – Aïda", theme: "Grossesse et accouchement",
    desc: "Neuf jeux sur l'interprétation physiologique du RCF : quiz, cartes, vrai/faux, chiffres, tri, cas cliniques et 12 tracés à lire.",
    fichier: "jeu-rcf-aida.html",
    score: function (e) { var s = _lire(e, "rcf-revisions-v1") || {}, n = _compte(s.known, function (v) { return v === true; });
      for (var k in s) if (/^(best_|tr_)/.test(k)) n += Math.round((+s[k] || 0) / 10); return n; }, cles: ["rcf-revisions-v1"] },
  { id: "rcf", titre: "Lecture de RCF", theme: "Grossesse et accouchement",
    desc: "Dix tracés simulés à analyser critère par critère, avec correction CNGOF.",
    fichier: "jeu-rcf.html",
    score: function (e) { var s = _lire(e, "rcf-jeu") || {}; return _somme(s.pts); }, cles: ["rcf-jeu"] },
  { id: "metrorragies-t3", titre: "Métrorragies du 3e trimestre", theme: "Grossesse et accouchement",
    desc: "Les saignements du 3e trimestre : cas, cartes et mots croisés.",
    fichier: "jeu-metrorragies-t3.html",
    score: function (e) { return _compte(_lire(e, "mt3k"), function (v) { return v === "k"; }) + Math.round((_lire(e, "mt3best") || 0) / 10); }, cles: ["mt3"] }
];
