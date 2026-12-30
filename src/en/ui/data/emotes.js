// Émotes de Star Citizen (commandes du chat, liste de starcitizen.tools/Emotes).
// Sans numéro, le jeu choisit une variante au hasard ; avec numéro, la variante précise.
// n = nombre de variantes (0 : commande unique sans numéro).
const E = (cmd, label, n = 0, extra = {}) => ({ cmd: "/" + cmd, label, n, ...extra });

export const EMOTE_CATS = [
  { id: "salut", label: "GREETINGS", icon: "wave", items: [
    E("wave", "Wave", 2, { variants: { 1: "Right hand", 2: "Two-finger salute" } }),
    E("greet", "Greet", 2, { variants: { 1: "Left hand", 2: "Friendly wave" } }),
    E("salute", "Salute", 2),
    E("bow", "Bow", 6),
    E("attention", "Attention"),
    E("atease", "At ease"),
  ] },
  { id: "react", label: "REACTIONS", icon: "smile", items: [
    E("agree", "Agree"),
    E("cheer", "Cheer", 8),
    E("clap", "Clap", 7),
    E("laugh", "Laugh", 3),
    E("gasp", "Gasp", 5),
    E("cry", "Cry"),
    E("angry", "Angry", 3),
    E("failure", "Failed"),
    E("bored", "Bored", 2),
    E("blah", "Bla-bla", 2),
    E("burp", "Burp"),
    E("smell", "Smelly", 2),
  ] },
  { id: "geste", label: "GESTURES", icon: "hand", items: [
    E("point", "Point", 4),
    E("come", "Come here", 4),
    E("wait", "Wait", 2),
    E("whistle", "Whistle", 2),
    E("flirt", "Flirt"),
    E("flex", "Flex", 3),
  ] },
  { id: "provoc", label: "TAUNTS", icon: "fist", items: [
    E("gloat", "Gloat", 4),
    E("chicken", "Chicken"),
    E("threaten", "Threaten", 2),
    E("rude", "Rude", 3),
  ] },
  { id: "fete", label: "DANCE", icon: "music", items: [
    E("dance", "Dance", 6),
  ] },
  { id: "pose", label: "POSES", icon: "sit", items: [
    E("sit", "Sit"),
    E("stand", "Stand up"),
    E("sleep", "Sleep"),
  ] },
  { id: "asl", label: "SIGN LANGUAGE", icon: "sign", items: [
    E("asl_hello", "Hello"), E("asl_goodbye", "Goodbye"), E("asl_meetyou", "Nice to meet you"),
    E("asl_thanks", "Thank you", 2, { numbered: true }), E("asl_yes", "Yes", 2, { numbered: true }), E("asl_no", "No", 2, { numbered: true }),
    E("asl_loveyou", "I love you"), E("asl_sad", "Sad"), E("asl_angry", "Anger"), E("asl_upset", "Upset"),
    E("asl_bored", "Bored"), E("asl_exhausted", "Exhausted"), E("asl_canthear", "I can't hear"),
    E("asl_sitdown", "Sit down", 2, { numbered: true }), E("asl_blah", "Bla-bla", 2, { numbered: true }), E("asl_bullshit", "Nonsense"),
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
