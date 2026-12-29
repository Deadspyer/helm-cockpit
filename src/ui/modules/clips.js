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
  "clips.quoi": [["jeu", "Le jeu"], ["ecran", "L'écran du jeu"]],
  "clips.retour": [["0", "Non"], ["30", "30 s"], ["60", "1 min"], ["120", "2 min"], ["300", "5 min"]],
  "clips.qualite": [["legere", "Légère"], ["haute", "Haute"], ["max", "Maximale"]],
  "clips.ips": [["30", "30"], ["60", "60"]],
  "clips.taille": [["1080", "1080"], ["1440", "1440"], ["origine", "Celle du jeu"]],
  "clips.format": [["h264", "H.264"], ["hevc", "HEVC"], ["av1", "AV1"]],
};
// Mo par minute, à la taille de l'écran du jeu
function poids(d) {
  const haut = S("clips.taille", "origine") === "origine" ? 0 : Number(S("clips.taille")), g = haut && d.h > haut ? haut / d.h : 1;
  return Math.round((d.w * g * d.h * g * Number(S("clips.ips", "60")) * (FINESSE[S("clips.qualite", "haute")] || 0.1) * (S("clips.format", "h264") === "h264" ? 1 : 0.7) * 60) / 8 / 2 ** 20);
}
const mo = (n) => (n >= 1024 ? `${(n / 1024).toFixed(1).replace(".", ",")} Go` : `${n} Mo`);
function etatDit() {
  if (etat.direct) return `<span class="pill bad">FILME EN DIRECT</span>`;
  if (etat.marche) return pill(true, "EN ROUTE");
  if (S("clips.retour", "120") === "0") return `<span class="pill">PRÊT</span>`;
  return etat.panne && store.gameUp ? `<span class="pill warn">EN PANNE</span>` : `<span class="pill">ATTEND LE JEU</span>`;
}
const manette = (cle) => { const p = S(cle, null); return p ? `${esc(p.name)} · bouton ${p.button + 1}` : ""; };
const touches = (nom, cle, pad, val, a) => row(nom, manette(pad), `${val("clTouche" + a, S(cle, ""), "Clavier")}${btn("clPad" + a, "Manette", "target")}${S(pad, null) ? btn("clPadOte" + a, "Retirer", "close", "ghost") : ""}`, "st");

export async function corps(val, sw, seg) {
  const nm = esc(S("assistant.name") || "Iris"), tete = `<h2>Clips</h2>
    ${row("Clips vidéo", `Helm filme ta partie avec ta carte graphique : garder les dernières minutes après coup, ou filmer en direct. Rien à installer, rien ne sort de ce PC.`, sw("clips.on"), "st")}`;
  if (S("clips.on") !== true) return tete;
  const [e, ds] = await Promise.all([H.clips.etat(), H.app.displays()]), d = ds.find((x) => String(x.id) === String(S("hud.ecran", ""))) || ds.find((x) => x.primary) || ds[0], ecran = S("clips.quoi", "jeu") === "ecran", retour = Number(S("clips.retour", "120")), min = poids(d);
  return `${tete}
    ${row("En ce moment", etat.souci && !etat.marche && store.gameUp ? esc(etat.souci) : etat.marche ? `${etat.w}×${etat.h}, ${{ h264: "H.264", hevc: "HEVC", av1: "AV1" }[etat.codec] || ""}` : "Le retour en arrière ne tourne que pendant le jeu.", etatDit(), "st")}
    <h3 class="set-sub" data-open="1">Où ils vont</h3>
    ${row("Dossier de sortie", `${esc(e.dossier)}${e.la ? (e.go == null ? "" : `<br>${e.go} Go libres`) : "<br>Ce dossier ne répond pas : les clips iront dans Vidéos, Helm."}`, `${btn("clDossier", "Choisir", "crate")}${btn("clOuvre", "Ouvrir", "app")}${e.origine ? "" : btn("clOrigine", "Celui d'origine", "history", "ghost")}`, "st")}
    ${e.liste.length ? row("Derniers clips", `${e.total} dans ce dossier`, "", "st") + e.liste.slice(0, 3).map((x) => row(esc(x.n.replace(/^Helm |\.mp4$/g, "").replace(/(\d{4})-(\d\d)-(\d\d) (\d\d)-(\d\d)-\d\d/, "$3/$2 à $4 h $5")), mo(x.mo), btn("clVoir:" + esc(x.n), "Voir", "play"))).join("") : ""}
    <h3 class="set-sub" data-open="1">L'image</h3>
    ${row("Ce qui est filmé", ecran ? "Tout ce qui passe sur l'écran du jeu, avec la tête haute de Helm, et aussi une autre fenêtre si tu l'ouvres dessus." : "La fenêtre du jeu, et elle seule.", seg("clips.quoi"), "st")}
    ${row("Retour en arrière", retour ? `« ${nm}, clip », ou CLIP à droite de l'écran : les ${retour < 60 ? "trente dernières secondes" : `${duree(retour).replace(" min", "")} dernière${retour > 60 ? "s" : ""} minute${retour > 60 ? "s" : ""}`} deviennent un fichier. D'ici là, elles occupent environ ${mo(Math.round((min * retour) / 60))} de disque.` : "Seulement en direct : FILMER, à droite de l'écran.", seg("clips.retour"), "st")}
    ${row("Qualité", `Environ ${mo(min)} par minute.`, seg("clips.qualite"), "st")}
    ${row("Images par seconde", "Au plus. Un écran à 165 Hz en donne 55, régulières.", seg("clips.ips"), "st")}
    ${row("Hauteur de l'image", "", seg("clips.taille"))}
    ${row("Format", "H.264 s'ouvre partout. HEVC et AV1 sont plus légers, mais certains logiciels ne les lisent pas.", seg("clips.format"), "st")}
    <h3 class="set-sub" data-open="1">Les sons</h3>
    ${row("Le jeu", "Le jeu seul. Ce que les joueurs disent près de toi dans le jeu en fait partie.", sw("clips.jeu", 1), "st")}
    ${row(`${nm} et les stations`, "", sw("clips.iris", 1))}
    ${row("La radio Fréquence Orbite", "", sw("clips.radio", 1))}
    ${row("Ta voix", `Seulement les phrases que tu dis à ${nm}. Le reste n'est jamais enregistré.`, sw("clips.moi", 1), "st")}
    ${row("Discord et Spotify", "Jamais dans un clip : ni tes équipiers, ni une musique qui a des droits d'auteur.", "", "st")}
    <h3 class="set-sub" data-open="1">Les touches</h3>
    ${touches("Garder un clip", "clips.toucheGarde", "clips.padGarde", val, "Garde")}
    ${touches("Filmer, arrêter", "clips.toucheRec", "clips.padRec", val, "Rec")}`;
}

const bouton = (cle, titre) => async () => { const r = await choisirBouton(titre); if (!r) return; await setSetting(cle, r); toast(`${r.name}, bouton ${r.button + 1}`, "ok"); };
const dit = (r) => { if (r && !r.ok && !r.canceled) toast(r.msg, "warn"); return r; };
export const voirClip = async (n) => dit(await H.clips.ouvre(n));
export const ACTES_CLIPS = {
  async clDossier() { const r = dit(await H.clips.dossier()); if (r && r.ok) toast("Tes clips iront là", "ok"); },
  async clOrigine() { await setSetting("clips.dossier", ""); },
  async clOuvre() { dit(await H.clips.dossierOuvre()); },

  clPadGarde: bouton("clips.padGarde", "Garder un clip : quel bouton ?"),
  clPadRec: bouton("clips.padRec", "Filmer, arrêter : quel bouton ?"),
  async clPadOteGarde() { await setSetting("clips.padGarde", null); },
  async clPadOteRec() { await setSetting("clips.padRec", null); },
};
