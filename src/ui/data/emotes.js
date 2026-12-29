// Émotes de Star Citizen (commandes du chat, liste de starcitizen.tools/Emotes).
// Sans numéro, le jeu choisit une variante au hasard ; avec numéro, la variante précise.
// n = nombre de variantes (0 : commande unique sans numéro).
const E = (cmd, label, n = 0, extra = {}) => ({ cmd: "/" + cmd, label, n, ...extra });

export const EMOTE_CATS = [
  { id: "salut", label: "SALUTATIONS", icon: "wave", items: [
    E("wave", "Coucou", 2, { variants: { 1: "Main droite", 2: "Salut deux doigts" } }),
    E("greet", "Saluer", 2, { variants: { 1: "Main gauche", 2: "Signe amical" } }),
    E("salute", "Salut militaire", 2),
    E("bow", "Révérence", 6),
    E("attention", "Garde-à-vous"),
    E("atease", "Repos"),
  ] },
  { id: "react", label: "RÉACTIONS", icon: "smile", items: [
    E("agree", "D'accord"),
    E("cheer", "Acclamer", 8),
    E("clap", "Applaudir", 7),
    E("laugh", "Rire", 3),
    E("gasp", "Surprise", 5),
    E("cry", "Pleurer"),
    E("angry", "En colère", 3),
    E("failure", "Échec"),
    E("bored", "Ennui", 2),
    E("blah", "Bla-bla", 2),
    E("burp", "Rot"),
    E("smell", "Ça pue", 2),
  ] },
  { id: "geste", label: "GESTES", icon: "hand", items: [
    E("point", "Montrer", 4),
    E("come", "Viens", 4),
    E("wait", "Attendre", 2),
    E("whistle", "Siffler", 2),
    E("flirt", "Draguer"),
    E("flex", "Muscles", 3),
  ] },
  { id: "provoc", label: "PROVOCATION", icon: "fist", items: [
    E("gloat", "Fanfaronner", 4),
    E("chicken", "Poule mouillée"),
    E("threaten", "Menacer", 2),
    E("rude", "Grossier", 3),
  ] },
  { id: "fete", label: "DANSE", icon: "music", items: [
    E("dance", "Danser", 6),
  ] },
  { id: "pose", label: "POSTURE", icon: "sit", items: [
    E("sit", "S'asseoir"),
    E("stand", "Se lever"),
    E("sleep", "Dormir"),
  ] },
  { id: "asl", label: "LANGUE DES SIGNES", icon: "sign", items: [
    E("asl_hello", "Bonjour"), E("asl_goodbye", "Au revoir"), E("asl_meetyou", "Enchanté"),
    E("asl_thanks", "Merci", 2, { numbered: true }), E("asl_yes", "Oui", 2, { numbered: true }), E("asl_no", "Non", 2, { numbered: true }),
    E("asl_loveyou", "Je t'aime"), E("asl_sad", "Triste"), E("asl_angry", "Colère"), E("asl_upset", "Contrarié"),
    E("asl_bored", "Ennui"), E("asl_exhausted", "Épuisé"), E("asl_canthear", "Je n'entends pas"),
    E("asl_sitdown", "Assieds-toi", 2, { numbered: true }), E("asl_blah", "Bla-bla", 2, { numbered: true }), E("asl_bullshit", "Foutaises"),
  ] },
];

// Commande envoyée pour un appui simple : sans numéro (variante au hasard), sauf pour les signes
// qui n'existent qu'avec un numéro (asl_yes1 / asl_yes2…)
export const tapCommand = (e) => (e.numbered ? e.cmd + "1" : e.cmd);

// Retrouve une émote (et son libellé) d'après une commande, numérotée ou non
const ALL = EMOTE_CATS.flatMap((c) => c.items.map((e) => ({ ...e, cat: c })));
export function findEmote(cmd) {
  const m = /^(\/[a-z_]+?)(\d*)$/.exec(String(cmd || "").trim().toLowerCase());
  if (!m) return null;
  const e = ALL.find((x) => x.cmd === m[1]);
  if (!e) return null;
  const v = m[2] ? Number(m[2]) : null;
  return { ...e, variant: v, label: v && e.n > 1 ? `${e.label} ${(e.variants && e.variants[v]) || v}` : e.label };
}
