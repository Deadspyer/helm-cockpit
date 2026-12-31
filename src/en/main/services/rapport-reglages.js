// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que le rapport de diagnostic dit des réglages de Helm : l'IA, la voix, l'écoute, les modules, l'affichage, puis ce qui a été changé.
// Que des cases, des nombres et des choix dans une liste. Jamais un texte écrit par le joueur (pseudo, prononciations, raccourcis), un
// dossier, un nom d'appareil, un compte ni un mot de passe : pour ceux-là, on sait seulement si c'est réglé.
const { DEFAULTS, LOCAUX, ecarts, lit } = require("../settings");
const { EN } = require("../langue");

// Les réglages à choisir dans une liste fermée : leur valeur se lit sans rien apprendre du joueur
const CHOIX = ["display.scale", "display.theme", "veille.quoi", "veille.min", "nav.auto", "voice.mode", "voice.reverb", "assistant.chatter", "assistant.temper", "assistant.maVoixNiveau", "assistant.procheNiveau", "assistant.bruitNiveau", "headtrack.source", "headtrack.smooth", "radio.rythme", "holo.shields", "holo.tilt", "clips.quoi", "clips.retour", "clips.qualite", "clips.ips", "clips.taille", "clips.format", "externe.iris", "binds.channel", "hud.taille", "hud.approcheTaille", "hud.capTaille", "fleetyards.quality", "stock.source", "stock.unit"];
const JAMAIS = [...LOCAUX, "user", "accueil", "version", "social", "session", "atc", "mixer"];
const MODULES = { head: "head tracking", voice: "natural voice", phrases: "recorded lines", ear: "listening", ai: "local AI", discord: "Discord", spotify: "Spotify", radio: "radio", externe: "EXTERNAL", hangar: "HANGAR", tablette: "tablette" };

const dit = (v) => (v === true ? (EN ? "yes" : "oui") : v === false ? (EN ? "no" : "non") : String(v));

// etats : { ia, voix, ecoute } (les status() des services) ; capteurs : d'où viennent les températures ; installe : Helm installé, ou lancé depuis ses sources
function reglagesDits({ settings, etats, capteurs, installe }) {
  const g = (p) => settings.get(p), oui = (p) => dit(!!g(p)), mods = g("modules") || {}, { ia, voix, ecoute } = etats;
  const garde = (n) => !!(settings.secrets || {})[n]; // rempli ou non, sans jamais le déchiffrer
  const l = [
    ["Where the AI runs", { machine: "on another machine on the local network", ligne: "online, with the player's account" }[g("assistant.iaOu")] || "on this PC"],
    ["local AI", mods.ai === false || !ia.runtime ? "not installed" : !g("assistant.useBrain") ? "installed, but off" : ia.ready ? `on: ${ia.model}` : `on, but not ready: ${ia.model}`],
    ["Iris", oui("assistant.enabled")],
    ["Iris's voice", g("voice.mode") === "off" ? "off" : g("voice.mode") === "win" ? "the Windows one" : voix.installed ? "natural, made by the graphics card" : "natural chosen, but not installed"],
    ["Graphics card left to the game", oui("voice.jeuLibre")],
    ["Voice recognition", mods.ear === false || !ecoute.installed ? "not installed" : ecoute.gpu ? "on the graphics card" : "on the processor"],
    ["Always listening", oui("assistant.wake")],
    ["Modules chosen", Object.entries(MODULES).filter(([k]) => mods[k] !== false).map(([, n]) => n).join(", ") || "aucun"],
    ["Link with the game set up", dit(garde("passphrase"))],
    ["Discord connected", oui("discord.clientId")],
    ["Spotify connected", dit(garde("spotifyToken"))],
    ["Radio", oui("radio.enabled")],
    ["Video clips", g("clips.on") ? `on, ${g("clips.ips")} frames per second, quality: ${g("clips.qualite")}` : "off"],
    ["On top of the game", oui("hud.on")],
    ["Head tracking", !g("headtrack.enabled") ? "off" : g("headtrack.source") === "face" ? "on, with the webcam" : "on, with the LEDs"],
    ["Ships in 3D", !g("fleetyards.enabled") ? "off" : g("fleetyards.quality") === "full" ? "detailed" : "light"],
    ["Tablet", oui("tablette.on")],
    ["Display", g("display.windowed") ? "in a window" : "full screen"],
    ["Language", EN ? "Français" : "French"],
    ["Temperature sensors", capteurs === "hwinfo" ? "HWiNFO" : capteurs === "mahm" ? "Afterburner" : "no program: only the NVIDIA card"],
    ["Helm", installe ? "installed" : "run from its source code"],
  ];
  const actifs = [g("voice.mode") === "neural" && "voix", g("voice.jeuLibre") && "libre", g("clips.on") && "clips", g("headtrack.enabled") && "tete", g("fleetyards.enabled") && g("fleetyards.quality") === "full" && "detail"].filter(Boolean);
  // Ce qui n'est plus comme à l'installation, sous son nom dans le code : c'est pour nous, pas pour le joueur
  const changes = ecarts(DEFAULTS, settings.data).filter((p) => !JAMAIS.some((x) => p === x || p.startsWith(x + "."))).map((p) => [p, lit(settings.data, p), lit(DEFAULTS, p)])
    .filter(([p, v, d]) => d !== undefined && (typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v)) || (typeof v === "string" && CHOIX.includes(p) && /^[\w.-]{1,24}$/.test(v)))).map(([p, v, d]) => [p, dit(v), dit(d)]);
  return { dits: l, actifs, changes };
}

module.exports = { reglagesDits };
