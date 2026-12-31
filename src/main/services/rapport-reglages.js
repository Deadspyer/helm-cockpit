// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que le rapport de diagnostic dit des réglages de Helm : l'IA, la voix, l'écoute, les modules, l'affichage, puis ce qui a été changé.
// Que des cases, des nombres et des choix dans une liste. Jamais un texte écrit par le joueur (pseudo, prononciations, raccourcis), un
// dossier, un nom d'appareil, un compte ni un mot de passe : pour ceux-là, on sait seulement si c'est réglé.
const { DEFAULTS, LOCAUX, ecarts, lit } = require("../settings");
const { EN } = require("../langue");

// Les réglages à choisir dans une liste fermée : leur valeur se lit sans rien apprendre du joueur
const CHOIX = ["display.scale", "display.theme", "veille.quoi", "veille.min", "nav.auto", "voice.mode", "voice.reverb", "assistant.chatter", "assistant.temper", "assistant.maVoixNiveau", "assistant.procheNiveau", "assistant.bruitNiveau", "headtrack.source", "headtrack.smooth", "radio.rythme", "holo.shields", "holo.tilt", "clips.quoi", "clips.retour", "clips.qualite", "clips.ips", "clips.taille", "clips.format", "externe.iris", "binds.channel", "hud.taille", "hud.approcheTaille", "hud.capTaille", "fleetyards.quality", "stock.source", "stock.unit"];
const JAMAIS = [...LOCAUX, "user", "accueil", "version", "social", "session", "atc", "mixer"];
const MODULES = { head: "suivi de la tête", voice: "voix naturelle", phrases: "phrases enregistrées", ear: "écoute", ai: "IA locale", discord: "Discord", spotify: "Spotify", radio: "radio", externe: "EXTERNE", hangar: "HANGAR", tablette: "tablette" };

const dit = (v) => (v === true ? (EN ? "yes" : "oui") : v === false ? (EN ? "no" : "non") : String(v));

// etats : { ia, voix, ecoute } (les status() des services) ; capteurs : d'où viennent les températures ; installe : Helm installé, ou lancé depuis ses sources
function reglagesDits({ settings, etats, capteurs, installe }) {
  const g = (p) => settings.get(p), oui = (p) => dit(!!g(p)), mods = g("modules") || {}, { ia, voix, ecoute } = etats;
  const garde = (n) => !!(settings.secrets || {})[n]; // rempli ou non, sans jamais le déchiffrer
  const l = [
    ["Où tourne l'IA", { machine: "sur une autre machine du réseau local", ligne: "en ligne, avec le compte du joueur" }[g("assistant.iaOu")] || "sur ce PC"],
    ["IA locale", mods.ai === false || !ia.runtime ? "pas installée" : !g("assistant.useBrain") ? "installée, mais éteinte" : ia.ready ? `allumée : ${ia.model}` : `allumée, mais pas prête : ${ia.model}`],
    ["Iris", oui("assistant.enabled")],
    ["Voix d'Iris", g("voice.mode") === "off" ? "coupée" : g("voice.mode") === "win" ? "celle de Windows" : voix.installed ? "naturelle, fabriquée par la carte graphique" : "naturelle demandée, mais pas installée"],
    ["Carte graphique laissée au jeu", oui("voice.jeuLibre")],
    ["Reconnaissance de la voix", mods.ear === false || !ecoute.installed ? "pas installée" : ecoute.gpu ? "sur la carte graphique" : "sur le processeur"],
    ["Écoute permanente", oui("assistant.wake")],
    ["Modules choisis", Object.entries(MODULES).filter(([k]) => mods[k] !== false).map(([, n]) => n).join(", ") || "aucun"],
    ["Liaison avec le jeu réglée", dit(garde("passphrase"))],
    ["Discord relié", oui("discord.clientId")],
    ["Spotify relié", dit(garde("spotifyToken"))],
    ["Radio", oui("radio.enabled")],
    ["Clips vidéo", g("clips.on") ? `allumés, ${g("clips.ips")} images par seconde, qualité ${g("clips.qualite")}` : "éteints"],
    ["Par-dessus le jeu", oui("hud.on")],
    ["Suivi de la tête", !g("headtrack.enabled") ? "éteint" : g("headtrack.source") === "face" ? "allumé, à la webcam" : "allumé, aux LED"],
    ["Vaisseaux en 3D", !g("fleetyards.enabled") ? "éteints" : g("fleetyards.quality") === "full" ? "détaillés" : "légers"],
    ["Tablette", oui("tablette.on")],
    ["Affichage", g("display.windowed") ? "en fenêtre" : "plein écran"],
    ["Langue", EN ? "English" : "français"],
    ["Capteurs de température", capteurs === "hwinfo" ? "HWiNFO" : capteurs === "mahm" ? "Afterburner" : "aucun programme : seulement la carte NVIDIA"],
    ["Helm", installe ? "installé" : "lancé depuis ses sources"],
  ];
  const actifs = [g("voice.mode") === "neural" && "voix", g("voice.jeuLibre") && "libre", g("clips.on") && "clips", g("headtrack.enabled") && "tete", g("fleetyards.enabled") && g("fleetyards.quality") === "full" && "detail"].filter(Boolean);
  // Ce qui n'est plus comme à l'installation, sous son nom dans le code : c'est pour nous, pas pour le joueur
  const changes = ecarts(DEFAULTS, settings.data).filter((p) => !JAMAIS.some((x) => p === x || p.startsWith(x + "."))).map((p) => [p, lit(settings.data, p), lit(DEFAULTS, p)])
    .filter(([p, v, d]) => d !== undefined && (typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v)) || (typeof v === "string" && CHOIX.includes(p) && /^[\w.-]{1,24}$/.test(v)))).map(([p, v, d]) => [p, dit(v), dit(d)]);
  return { dits: l, actifs, changes };
}

module.exports = { reglagesDits };
