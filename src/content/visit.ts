// Every real fact below is sourced in SOURCES. Anything after 2026 is labelled fiction on the page.
// French is the original; the English visit (/en) follows it line for line.

export type Lang = "fr" | "en";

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
  /** Opens the team's Getlink crossing companion: the tunnel, lived from the inside. */
  link?: string;
}

/** The crossing companion built the same night for the Getlink challenge. */
export const CROSSING_URL = "https://getlink-eurotunnel-eight.vercel.app";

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
  { year: 2022, title: "Le tunnel sous la Manche transporte l'électricité", text: "Depuis mai 2022, un câble de 1 000 mégawatts posé dans le tunnel relie les réseaux électriques britannique et français.", link: "Traverser le tunnel" },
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
  ["ElecLink, l'interconnexion du tunnel sous la Manche", "https://en.wikipedia.org/wiki/ElecLink"],
  ["Double Asteroid Redirection Test", "https://fr.wikipedia.org/wiki/Double_Asteroid_Redirection_Test"],
  ["National Ignition Facility", "https://fr.wikipedia.org/wiki/National_Ignition_Facility"],
  ["Couche d'ozone", "https://fr.wikipedia.org/wiki/Couche_d%27ozone"],
  ["Restauration de Notre-Dame de Paris", "https://fr.wikipedia.org/wiki/Restauration_de_Notre-Dame_de_Paris"],
];

// ---------- English ----------

const ROOMS_EN_TEXT: Pick<Room, "room" | "name" | "title" | "text" | "facts">[] = [
  {
    room: "Room 1",
    name: "Slightly mad scientists",
    title: "Scissors to rewrite life",
    text: "Two researchers turn a bacterium's immune system into a tool that cuts DNA exactly where they choose. In 2023, a first treatment born of their work is approved for sickle cell disease.",
    facts: [
      ["Year", "2012"],
      ["By", "Emmanuelle Charpentier and Jennifer Doudna"],
      ["Award", "Nobel Prize in Chemistry 2020"],
    ],
  },
  {
    room: "Room 2",
    name: "Happy accidents",
    title: "The signal forgotten in the archives",
    text: "Searching through data recorded in 2001, a student spots a radio flash a few milliseconds long, coming from another galaxy. Nobody was looking for it. Thousands are known today: fast radio bursts.",
    facts: [
      ["Year", "2007"],
      ["By", "Duncan Lorimer and his student David Narkevic"],
      ["Instrument", "Parkes radio telescope, Australia"],
    ],
  },
  {
    room: "Room 3",
    name: "Passionate collectives",
    title: "A photo taken by the whole Earth",
    text: "By linking eight radio telescopes, from the South Pole to Hawaii, more than two hundred researchers simulate an antenna the size of the planet. On 10 April 2019, they publish the first image of a black hole, at the heart of the galaxy M87.",
    facts: [
      ["Year", "2019"],
      ["By", "The Event Horizon Telescope collaboration"],
      ["Distance", "55 million light-years"],
    ],
  },
  {
    room: "Room 4",
    name: "Committed teams",
    title: "A golden mirror folded like origami",
    text: "Too big for a rocket, the James Webb telescope launches folded. Its eighteen hexagonal mirrors unfold one by one, 1.5 million kilometres from Earth. It sees galaxies born a few hundred million years after the Big Bang.",
    facts: [
      ["Launch", "25 December 2021, from Kourou"],
      ["By", "NASA, ESA and the Canadian Space Agency"],
      ["Rocket", "Ariane 5"],
    ],
  },
];
const ROOMS_EN: Room[] = ROOMS.map((r, i) => ({ ...r, ...ROOMS_EN_TEXT[i] }));

const CARDS_EN: Card[] = [
  { year: 2008, title: "The LHC starts up", text: "Near Geneva, the world's largest particle accelerator sends its first beams around the ring." },
  { year: 2010, title: "A genome written by computer", text: "The J. Craig Venter Institute brings to life a bacterium whose entire DNA was synthesised in a lab." },
  { year: 2012, title: "The Higgs boson", text: "The ATLAS and CMS experiments observe the particle predicted in 1964, the one that gives the others their mass." },
  { year: 2014, title: "Philae lands on a comet", text: "After ten years of travel, the European probe Rosetta sets a robot down on comet 67P." },
  { year: 2015, title: "Gravitational waves", text: "LIGO picks up the ripple in spacetime from two merging black holes, a century after Einstein predicted it." },
  { year: 2015, title: "The Paris Agreement", text: "Nearly every country in the world commits to keeping warming well below 2 °C." },
  { year: 2015, title: "A rocket lands back", text: "For the first time, the first stage of an orbital rocket comes back and lands upright, ready to fly again." },
  { year: 2020, title: "AlphaFold", text: "An AI predicts the shape of proteins almost as well as experiments do, a problem open for fifty years." },
  { year: 2020, title: "mRNA vaccines", text: "The fruit of thirty years of research by Katalin Karikó and Drew Weissman, they are ready against Covid-19 in under a year." },
  { year: 2022, title: "The Channel Tunnel carries power too", text: "Since May 2022, a 1,000-megawatt cable laid inside the tunnel has linked the British and French power grids.", link: "Cross the tunnel" },
  { year: 2022, title: "DART nudges an asteroid", text: "NASA deliberately crashes into Dimorphos and shortens its orbit: a first for planetary defence." },
  { year: 2022, title: "Fusion ignition", text: "In California, a fusion reaction releases more energy than the lasers put into it." },
  { year: 2023, title: "The ozone layer heals", text: "Thanks to the Montreal Protocol, the UN announces its recovery within a few decades." },
  { year: 2024, title: "Notre-Dame reopens", text: "Five years after the fire, the cathedral opens its doors again, restored by craftspeople from all over France." },
  { year: 2026, title: "The 20th Nuit de l'Info", text: "Thousands of students code until morning. Some come back from 2046." },
];

const INVENTIONS_EN = [
  { year: 2031, title: "The clay fridge", text: "A terracotta jar, shown at the Lépine inventors' fair by a high-school student, keeps vaccines cool without electricity." },
  { year: 2034, title: "The network patch", text: "A solar box the size of a bar of soap connects a whole village to the Internet." },
  { year: 2039, title: "The rare-language translator", text: "Free and trained by the speakers themselves, it saved three thousand languages from oblivion." },
];

const STOPS_EN = [
  { stop: 0, name: "Museum of Humanity's Achievements" },
  { stop: 2, name: "Welcome to 2046" },
  ...ROOMS_EN.map((r) => ({ stop: r.stage, name: r.title })),
  { stop: 7, name: "Twenty years of achievements" },
  { stop: 9, name: "Passage to 2046" },
  { stop: 10, name: "Three inventions you barely remember" },
  { stop: 11, name: "A planet that held on" },
  { stop: 12, name: "The rest is written tonight" },
];

const SOURCES_EN: [string, string][] = [
  ["CRISPR-Cas9", "https://en.wikipedia.org/wiki/CRISPR"],
  ["Fast radio burst (Lorimer burst)", "https://en.wikipedia.org/wiki/Fast_radio_burst"],
  ["Event Horizon Telescope", "https://en.wikipedia.org/wiki/Event_Horizon_Telescope"],
  ["James Webb Space Telescope", "https://en.wikipedia.org/wiki/James_Webb_Space_Telescope"],
  ["Large Hadron Collider", "https://en.wikipedia.org/wiki/Large_Hadron_Collider"],
  ["Mycoplasma laboratorium", "https://en.wikipedia.org/wiki/Mycoplasma_laboratorium"],
  ["Higgs boson", "https://en.wikipedia.org/wiki/Higgs_boson"],
  ["Rosetta and Philae", "https://en.wikipedia.org/wiki/Rosetta_(spacecraft)"],
  ["Gravitational waves", "https://en.wikipedia.org/wiki/Gravitational_wave"],
  ["Paris Agreement", "https://en.wikipedia.org/wiki/Paris_Agreement"],
  ["Falcon 9", "https://en.wikipedia.org/wiki/Falcon_9"],
  ["AlphaFold", "https://en.wikipedia.org/wiki/AlphaFold"],
  ["mRNA vaccine", "https://en.wikipedia.org/wiki/MRNA_vaccine"],
  ["ElecLink, the Channel Tunnel interconnector", "https://en.wikipedia.org/wiki/ElecLink"],
  ["Double Asteroid Redirection Test", "https://en.wikipedia.org/wiki/Double_Asteroid_Redirection_Test"],
  ["National Ignition Facility", "https://en.wikipedia.org/wiki/National_Ignition_Facility"],
  ["Ozone layer", "https://en.wikipedia.org/wiki/Ozone_layer"],
  ["Restoration of Notre-Dame de Paris", "https://en.wikipedia.org/wiki/Restoration_of_Notre-Dame_de_Paris"],
];

/** The visit's content in one language. */
export const visit = (lang: Lang) =>
  lang === "en"
    ? { ROOMS: ROOMS_EN, CARDS: CARDS_EN, INVENTIONS: INVENTIONS_EN, STOPS: STOPS_EN, SOURCES: SOURCES_EN }
    : { ROOMS, CARDS, INVENTIONS, STOPS, SOURCES };

/** Where the timeline card i sits along the flight, between the "Vingt ans de réussites" stop (7) and the passage (9). */
export const cardStage = (i: number) => 7.28 + (i * 0.68) / (CARDS.length - 1);

/** The places in the visit that show a year: its rooms, its timeline cards, its inventions, the Earth of 2046. */
export const placesOf = (year: number, lang: Lang) => {
  const v = visit(lang);
  return [
    ...v.ROOMS.filter((r) => r.facts[0][1].includes(String(year))).map((r) => ({ stage: r.stage, name: r.title })),
    ...v.CARDS.flatMap((c, i) => (c.year === year ? [{ stage: cardStage(i), name: c.title }] : [])),
    ...v.INVENTIONS.filter((x) => x.year === year).map((x) => ({ stage: 10, name: x.title })),
    ...v.STOPS.filter((x) => year === 2046 && x.stop === 11).map((x) => ({ stage: x.stop, name: x.name })),
  ];
};
