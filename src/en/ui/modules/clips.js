// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Réglages › Star Citizen › Clips : ce qu'on filme, les sons qu'on y met, où ça se range, et les touches (core/clips.js filme).
import { esc } from "../core/util.js";
import { S, setSetting, store } from "../core/store.js";
import { toast } from "../core/ui.js";
import { choisirBouton } from "../core/bouton-manette.js";
import { etat, FINESSE, duree } from "../core/clips.js";
import { row, btn, pill } from "./liaisons.js";

const H = window.helm;
export const SEGS_CLIPS = {
  "clips.quoi": [["jeu", "The game"], ["ecran", "The game screen"]],
  "clips.retour": [["0", "No"], ["30", "30 s"], ["60", "1 min"], ["120", "2 min"], ["300", "5 min"]],
  "clips.qualite": [["legere", "Light"], ["haute", "High"], ["max", "Maximum"]],
  "clips.ips": [["30", "30"], ["60", "60"]],
  "clips.taille": [["1080", "1080"], ["1440", "1440"], ["origine", "Same as the game"]],
  "clips.format": [["h264", "H.264"], ["hevc", "HEVC"], ["av1", "AV1"]],
};
// Mo par minute, à la taille de l'écran du jeu
function poids(d) {
  const haut = S("clips.taille", "origine") === "origine" ? 0 : Number(S("clips.taille")), g = haut && d.h > haut ? haut / d.h : 1;
  return Math.round((d.w * g * d.h * g * Number(S("clips.ips", "60")) * (FINESSE[S("clips.qualite", "haute")] || 0.1) * (S("clips.format", "h264") === "h264" ? 1 : 0.7) * 60) / 8 / 2 ** 20);
}
const mo = (n) => (n >= 1024 ? `${(n / 1024).toFixed(1).replace(".", ".")} GB` : `${n} MB`);
function etatDit() {
  if (etat.direct) return `<span class="pill bad">RECORDING LIVE</span>`;
  if (etat.marche) return pill(true, "RUNNING");
  if (S("clips.retour", "120") === "0") return `<span class="pill">READY</span>`;
  return etat.panne && store.gameUp ? `<span class="pill warn">FAULT</span>` : `<span class="pill">WAITING FOR THE GAME</span>`;
}
const manette = (cle) => { const p = S(cle, null); return p ? `${esc(p.name)} · button ${p.button + 1}` : ""; };
const touches = (nom, cle, pad, val, a) => row(nom, manette(pad), `${val("clTouche" + a, S(cle, ""), "Keyboard")}${btn("clPad" + a, "Controller", "target")}${S(pad, null) ? btn("clPadOte" + a, "Remove", "close", "ghost") : ""}`, "st");

export async function corps(val, sw, seg) {
  const nm = esc(S("assistant.name") || "Iris"), tete = `<h2>Clips</h2>
    ${row("Video clips", `Helm records your session with your graphics card: keep the last few minutes after the fact, or record live. Nothing to install, nothing leaves this PC.`, sw("clips.on"), "st")}`;
  if (S("clips.on") !== true) return tete;
  const [e, ds] = await Promise.all([H.clips.etat(), H.app.displays()]), d = ds.find((x) => String(x.id) === String(S("hud.ecran", ""))) || ds.find((x) => x.primary) || ds[0], ecran = S("clips.quoi", "jeu") === "ecran", retour = Number(S("clips.retour", "120")), min = poids(d);
  return `${tete}
    ${row("Right now", etat.souci && !etat.marche && store.gameUp ? esc(etat.souci) : etat.marche ? `${etat.w}×${etat.h}, ${{ h264: "H.264", hevc: "HEVC", av1: "AV1" }[etat.codec] || ""}` : "Instant replay only runs while you're in the game.", etatDit(), "st")}
    <h3 class="set-sub" data-open="1">Where they go</h3>
    ${row("Output folder", `${esc(e.dossier)}${e.la ? (e.go == null ? "" : `<br>${e.go} GB free`) : "<br>This folder isn't responding: clips will go to Videos, Helm."}`, `${btn("clDossier", "Choose", "crate")}${btn("clOuvre", "Open", "app")}${e.origine ? "" : btn("clOrigine", "Default one", "history", "ghost")}`, "st")}
    ${e.liste.length ? row("Latest clips", `${e.total} in this folder`, "", "st") + e.liste.slice(0, 3).map((x) => row(esc(x.n.replace(/^Helm |\.mp4$/g, "").replace(/(\d{4})-(\d\d)-(\d\d) (\d\d)-(\d\d)-\d\d/, "$1-$2-$3 at $4:$5")), mo(x.mo), btn("clVoir:" + esc(x.n), "View", "play"))).join("") : ""}
    <h3 class="set-sub" data-open="1">The picture</h3>
    ${row("What is recorded", ecran ? "Everything on the game screen, with Helm's HUD, and also another window if you open one over it." : "The game window, and only that.", seg("clips.quoi"), "st")}
    ${row("Instant replay", retour ? `“${nm}, clip”, or CLIP on the right of the screen: the ${retour < 60 ? "last thirty seconds" : `${duree(retour).replace(" min", "")} ${retour > 60 ? "minutes" : "minute"}`} become a file. Until then, they take up about ${mo(Math.round((min * retour) / 60))} of disk space.` : "Live only: RECORD, on the right of the screen.", seg("clips.retour"), "st")}
    ${row("Quality", `About ${mo(min)} per minute.`, seg("clips.qualite"), "st")}
    ${row("Frames per second", "At most. A 165 Hz screen gives 55, evenly spaced.", seg("clips.ips"), "st")}
    ${row("Picture height", "", seg("clips.taille"))}
    ${row("Format", "H.264 opens everywhere. HEVC and AV1 are lighter, but some programs can't read them.", seg("clips.format"), "st")}
    <h3 class="set-sub" data-open="1">The sound</h3>
    ${row("The game", "The game only. What players say near you in the game is part of it.", sw("clips.jeu", 1), "st")}
    ${row(`${nm} and the stations`, "", sw("clips.iris", 1))}
    ${row("The Fréquence Orbite radio", "", sw("clips.radio", 1))}
    ${row("Your voice", `Only the lines you say to ${nm}. The rest is never recorded.`, sw("clips.moi", 1), "st")}
    ${row("Discord and Spotify", "Never in a clip: not your crewmates, not copyrighted music.", "", "st")}
    <h3 class="set-sub" data-open="1">The keys</h3>
    ${touches("Keep a clip", "clips.toucheGarde", "clips.padGarde", val, "Garde")}
    ${touches("Record, stop", "clips.toucheRec", "clips.padRec", val, "Rec")}`;
}

const bouton = (cle, titre) => async () => { const r = await choisirBouton(titre); if (!r) return; await setSetting(cle, r); toast(`${r.name}, button ${r.button + 1}`, "ok"); };
const dit = (r) => { if (r && !r.ok && !r.canceled) toast(r.msg, "warn"); return r; };
export const voirClip = async (n) => dit(await H.clips.ouvre(n));
export const ACTES_CLIPS = {
  async clDossier() { const r = dit(await H.clips.dossier()); if (r && r.ok) toast("Your clips will go there", "ok"); },
  async clOrigine() { await setSetting("clips.dossier", ""); },
  async clOuvre() { dit(await H.clips.dossierOuvre()); },

  clPadGarde: bouton("clips.padGarde", "Keep a clip: which button?"),
  clPadRec: bouton("clips.padRec", "Record, stop: which button?"),
  async clPadOteGarde() { await setSetting("clips.padGarde", null); },
  async clPadOteRec() { await setSetting("clips.padRec", null); },
};
