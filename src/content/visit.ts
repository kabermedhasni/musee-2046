// Every real fact below is sourced in SOURCES. Anything after 2026 is labelled fiction on the page.

export interface Room {
  stage: number;
  room: string;
  name: string;
  title: string;
  text: string;
  facts: [string, string][];
  ax: number;
  ay: number;
  ry: number;
}

export const ROOMS: Room[] = [
  {
    stage: 3,
    room: "Salle 1",
    name: "Savants un peu fous",
    title: "Des ciseaux pour réécrire le vivant",
    text: "Deux chercheuses détournent le système immunitaire d'une bactérie pour couper l'ADN à l'endroit exact de leur choix. En 2023, un premier traitement issu de leurs travaux est autorisé contre la drépanocytose.",
    facts: [
      ["Année", "2012"],
      ["Par", "Emmanuelle Charpentier et Jennifer Doudna"],
      ["Distinction", "Prix Nobel de chimie 2020"],
    ],
    ax: -0.42,
    ay: 0.05,
    ry: 10,
  },
  {
    stage: 4,
    room: "Salle 2",
    name: "Hasards heureux",
    title: "Le signal oublié dans les archives",
    text: "En fouillant des données enregistrées en 2001, un étudiant repère un éclair radio de quelques millisecondes venu d'une autre galaxie. Personne ne le cherchait. On en connaît aujourd'hui des milliers : les sursauts radio rapides.",
    facts: [
      ["Année", "2007"],
      ["Par", "Duncan Lorimer et son étudiant David Narkevic"],
      ["Instrument", "Radiotélescope de Parkes, Australie"],
    ],
    ax: 0.4,
    ay: -0.08,
    ry: -12,
  },
  {
    stage: 5,
    room: "Salle 3",
    name: "Collectifs passionnés",
    title: "Une photo prise par la Terre entière",
    text: "En reliant huit radiotélescopes, du pôle Sud à Hawaï, plus de deux cents chercheurs simulent une antenne grande comme la planète. Le 10 avril 2019, ils publient la première image d'un trou noir, au cœur de la galaxie M87.",
    facts: [
      ["Année", "2019"],
      ["Par", "La collaboration Event Horizon Telescope"],
      ["Distance", "55 millions d'années-lumière"],
    ],
    ax: -0.4,
    ay: -0.06,
    ry: 12,
  },
  {
    stage: 6,
    room: "Salle 4",
    name: "Équipes engagées",
    title: "Un miroir d'or plié comme un origami",
    text: "Trop grand pour une fusée, le télescope James-Webb décolle plié. Ses dix-huit miroirs hexagonaux se déploient un à un, à 1,5 million de kilomètres de la Terre. Il voit des galaxies nées quelques centaines de millions d'années après le Big Bang.",
    facts: [
      ["Lancement", "25 décembre 2021, depuis Kourou"],
      ["Par", "NASA, ESA et Agence spatiale canadienne"],
      ["Fusée", "Ariane 5"],
    ],
    ax: 0.42,
    ay: 0.02,
    ry: -10,
  },
];

export interface Card {
  year: number;
  title: string;
  text: string;
}

export const CARDS: Card[] = [
  { year: 2008, title: "Le LHC démarre", text: "Près de Genève, le plus grand accélérateur de particules du monde fait circuler ses premiers faisceaux." },
  { year: 2010, title: "Un génome écrit par ordinateur", text: "L'institut J. Craig Venter fait vivre une bactérie dont tout l'ADN a été synthétisé en laboratoire." },
  { year: 2012, title: "Le boson de Higgs", text: "Les expériences ATLAS et CMS observent la particule prédite en 1964, celle qui donne leur masse aux autres." },
  { year: 2014, title: "Philae sur une comète", text: "Après dix ans de voyage, la sonde européenne Rosetta dépose un robot sur la comète Tchouri." },
  { year: 2015, title: "Les ondes gravitationnelles", text: "LIGO capte la vibration de l'espace-temps née de la fusion de deux trous noirs, un siècle après la prédiction d'Einstein." },
  { year: 2015, title: "L'accord de Paris", text: "Presque tous les pays du monde s'engagent à contenir le réchauffement bien en dessous de 2 °C." },
  { year: 2015, title: "Une fusée revient se poser", text: "Pour la première fois, le premier étage d'une fusée orbitale revient se poser debout, prêt à revoler." },
  { year: 2020, title: "AlphaFold", text: "Une IA prédit la forme des protéines presque aussi bien que l'expérience, un problème ouvert depuis cinquante ans." },
  { year: 2020, title: "Les vaccins à ARN messager", text: "Fruit de trente ans de recherches de Katalin Karikó et Drew Weissman, ils sont prêts en moins d'un an contre la Covid-19." },
  { year: 2022, title: "DART dévie un astéroïde", text: "La NASA percute volontairement Dimorphos et raccourcit son orbite : une première pour la défense planétaire." },
  { year: 2022, title: "L'ignition de la fusion", text: "En Californie, une réaction de fusion produit plus d'énergie que les lasers ne lui en ont apporté." },
  { year: 2023, title: "La couche d'ozone guérit", text: "Grâce au protocole de Montréal, l'ONU annonce son rétablissement d'ici quelques décennies." },
  { year: 2024, title: "Notre-Dame rouvre", text: "Cinq ans après l'incendie, la cathédrale rouvre ses portes, restaurée par des artisans venus de toute la France." },
  { year: 2026, title: "La 20ᵉ Nuit de l'Info", text: "Des milliers d'étudiants codent jusqu'au matin. Certains reviennent de 2046." },
];

export const INVENTIONS = [
  { year: 2031, title: "Le frigo d'argile", text: "Une jarre en terre cuite, présentée au concours Lépine par une lycéenne, garde les vaccins au frais sans électricité." },
  { year: 2034, title: "La rustine réseau", text: "Un boîtier solaire de la taille d'un savon relie tout un village à Internet." },
  { year: 2039, title: "Le traducteur des langues rares", text: "Libre et entraîné par les locuteurs eux-mêmes, il a sauvé trois mille langues de l'oubli." },
];

export const STOPS = [
  { stop: 0, name: "Musée des réussites de l'Humanité" },
  { stop: 2, name: "Bienvenue en 2046" },
  ...ROOMS.map((r) => ({ stop: r.stage, name: r.title })),
  { stop: 7, name: "Vingt ans de réussites" },
  { stop: 9, name: "Passage vers 2046" },
  { stop: 10, name: "Trois inventions dont vous vous souvenez à peine" },
  { stop: 11, name: "Une planète qui a tenu bon" },
  { stop: 12, name: "La suite s'écrit cette nuit" },
];

export const SOURCES: [string, string][] = [
  ["CRISPR-Cas9", "https://fr.wikipedia.org/wiki/CRISPR"],
  ["Sursaut radio rapide de Lorimer", "https://fr.wikipedia.org/wiki/Sursaut_radio_rapide"],
  ["Event Horizon Telescope", "https://fr.wikipedia.org/wiki/Event_Horizon_Telescope"],
  ["Télescope spatial James-Webb", "https://fr.wikipedia.org/wiki/T%C3%A9lescope_spatial_James-Webb"],
  ["Grand collisionneur de hadrons", "https://fr.wikipedia.org/wiki/Grand_collisionneur_de_hadrons"],
  ["Mycoplasma laboratorium", "https://fr.wikipedia.org/wiki/Mycoplasma_laboratorium"],
  ["Boson de Higgs", "https://fr.wikipedia.org/wiki/Boson_de_Higgs"],
  ["Rosetta et Philae", "https://fr.wikipedia.org/wiki/Rosetta_(sonde_spatiale)"],
  ["Ondes gravitationnelles", "https://fr.wikipedia.org/wiki/Onde_gravitationnelle"],
  ["Accord de Paris", "https://fr.wikipedia.org/wiki/Accord_de_Paris_sur_le_climat"],
  ["Falcon 9", "https://fr.wikipedia.org/wiki/Falcon_9"],
  ["AlphaFold", "https://fr.wikipedia.org/wiki/AlphaFold"],
  ["Vaccin à ARN", "https://fr.wikipedia.org/wiki/Vaccin_%C3%A0_ARN"],
  ["Double Asteroid Redirection Test", "https://fr.wikipedia.org/wiki/Double_Asteroid_Redirection_Test"],
  ["National Ignition Facility", "https://fr.wikipedia.org/wiki/National_Ignition_Facility"],
  ["Couche d'ozone", "https://fr.wikipedia.org/wiki/Couche_d%27ozone"],
  ["Restauration de Notre-Dame de Paris", "https://fr.wikipedia.org/wiki/Restauration_de_Notre-Dame_de_Paris"],
];
