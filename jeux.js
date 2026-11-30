// Liste des jeux du site. Pour ajouter un jeu :
// 1. déposer son fichier jeu-xxx.html à côté des autres
// 2. ajouter une ligne ici (id unique, cles = débuts des clés localStorage du jeu)
// 3. coller les 4 lignes <script> dans le <head> du jeu (config.js, supabase, jeux.js, sync.js)
window.JEUX = [
  { id: "revisions-maieutique", titre: "Révisions maïeutique", theme: "Grossesse et accouchement",
    desc: "Le grand jeu de révision : questions, cartes et défis sur tous les cours.",
    fichier: "jeu-revisions-maieutique.html", cles: ["maieutique-jeux-v1"] },
  { id: "rcf", titre: "Lecture de RCF", theme: "Grossesse et accouchement",
    desc: "Dix tracés simulés à analyser critère par critère, avec correction CNGOF.",
    fichier: "jeu-rcf.html", cles: ["rcf-jeu"] },
  { id: "metrorragies-t3", titre: "Métrorragies du 3e trimestre", theme: "Grossesse et accouchement",
    desc: "Les saignements du 3e trimestre : cas, cartes et mots croisés.",
    fichier: "jeu-metrorragies-t3.html", cles: ["mt3"] },
  { id: "perinee", titre: "Révise ton périnée", theme: "Rééducation périnéale",
    desc: "Anatomie et rééducation du périnée en questions.",
    fichier: "jeu-perinee.html", cles: ["reeduc-perinee-v1"] },
  { id: "schemas-perinee", titre: "Schémas du périnée", theme: "Rééducation périnéale",
    desc: "Les schémas anatomiques à légender.",
    fichier: "jeu-schemas-perinee.html", cles: ["schemas-perinee-v1"] },
  { id: "statique-pelvienne", titre: "Statique pelvienne", theme: "Rééducation périnéale",
    desc: "S'entraîner jusqu'à savoir le cours par cœur.",
    fichier: "jeu-statique-pelvienne.html", cles: ["statpelv1"] },
  { id: "legislation", titre: "Législation et prescription SF", theme: "Exercice professionnel",
    desc: "Droit de prescription et cadre légal de la sage-femme.",
    fichier: "jeu-legislation.html", cles: ["sf-"] }
];
