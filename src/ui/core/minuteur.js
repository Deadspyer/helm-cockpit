// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Minuteurs : le Quantainium d'avance, et tout ce que tu veux (un autre minerai, une cuisson). La durée donnée à un nom est
// retenue pour la fois d'après. Lancés à la voix, par la touche de MINAGE ou depuis la fenêtre ; ils survivent à un
// redémarrage de Helm et se voient sur la tablette et le téléphone. Iris prévient à cinq, deux et une minute, puis à la fin.
// Le jeu ne donne pas l'état d'un minerai : c'est un simple compte à rebours, lancé par toi.
import { bus, mem, plat, esc, setText, setClass, setHidden, WEB } from "./util.js";
import { icon } from "./icons.js";
import { tap, onTap } from "./touch.js";
import { sheet, toast, numpad, keyboard } from "./ui.js";

export const QUANT = "Quantainium";
// Durée du Quantainium : les guides donnent de 14 à 16 minutes, et chaque choc la raccourcit
const CONNUES = { [QUANT]: 15 };
const TROP = 5, GARDE = 10 * 60e3; // minuteurs à la fois ; un minuteur fini reste affiché dix minutes
const PALIERS = [[300, 480], [120, 240], [60, 120]]; // [secondes restantes, durée minimale pour l'annoncer]

const lit = () => (mem.get("minuteurs", []) || []).filter((m) => m && m.fin > Date.now() - GARDE);
export const reste = (m) => Math.round((m.fin - Date.now()) / 1000);
export const liste = () => lit().sort((a, b) => a.fin - b.fin);
export const durees = () => ({ ...CONNUES, ...(mem.get("minuteur.durees", {}) || {}) });
export const mmss = (s) => { const a = Math.max(0, s), h = Math.floor(a / 3600); return (h ? h + ":" + String(Math.floor((a % 3600) / 60)).padStart(2, "0") : String(Math.floor(a / 60))) + ":" + String(a % 60).padStart(2, "0"); };
const meme = (a, b) => plat(a) === plat(b);

// min : durée en minutes ; sans elle, celle qu'on connaît pour ce nom. → { ok, m } | { deja } | { inconnu } | { plein }
export function lance(nom = QUANT, min = null, { relance = false, retient = true } = {}) {
  const n = String(nom || QUANT).slice(0, 24), l = lit(), d = durees(), cle = Object.keys(d).find((k) => meme(k, n));
  const duree = min || (cle && d[cle]) || null, la = l.find((m) => meme(m.nom, n));
  if (!duree) return { inconnu: n };
  // Il tourne déjà : le premier chargement est le plus vieux, c'est lui qui compte
  if (la && !relance && reste(la) > 0 && !min) return { deja: la };
  const autres = l.filter((m) => m !== la && (reste(m) > 0 || !la));
  if (autres.length >= TROP) return { plein: true };
  if (min && retient) mem.set("minuteur.durees", { ...(mem.get("minuteur.durees", {}) || {}), [cle || n]: min });
  const m = { id: Date.now().toString(36), nom: cle || n, fin: Date.now() + duree * 60e3, duree };
  mem.set("minuteurs", [...autres, m]);
  suit();
  return { ok: true, m };
}
export function arrete(id = "") { const l = lit(), garde = id ? l.filter((m) => m.id !== id) : []; mem.set("minuteurs", garde); suit(); return l.length - garde.length; }
export function oublie(nom) { const d = { ...(mem.get("minuteur.durees", {}) || {}) }; delete d[nom]; mem.set("minuteur.durees", d); }

// ------------------------------------------------------------------ le temps qui passe
let tic = 0;
const avant = new Map(); // minuteur → secondes restantes au dernier passage
function passe() {
  const l = liste();
  for (const m of l) {
    const r = reste(m), p = avant.get(m.id);
    if (p === undefined && !WEB) bus.emit("minuteur-nouveau", m);
    if (p !== undefined && !WEB) {
      const x = r <= 0 && p > 0 ? 0 : (PALIERS.find(([s, d]) => p > s && r <= s && m.duree * 60 >= d) || [null])[0];
      if (x != null && r > -30) bus.emit("minuteur-palier", { m, s: x }); // PC sorti de veille bien après l'heure : trop tard pour le dire
    }
    avant.set(m.id, r);
  }
  for (const id of avant.keys()) if (!l.some((m) => m.id === id)) avant.delete(id);
  bus.emit("minuteur", l);
  if (!l.length) { clearInterval(tic); tic = 0; }
}
function suit() { passe(); if (!tic && liste().length) tic = setInterval(passe, 1000); }
bus.on("mem", (k) => { if (k === "minuteurs") suit(); }); // lancé ou arrêté sur un autre écran

export const presse = () => liste().some((m) => meme(m.nom, QUANT) && reste(m) <= 125 && reste(m) > -15);
export const niveau = (m) => { const r = reste(m); return r <= 60 ? "bad" : r <= 300 ? "warn" : ""; };
// Barre du haut : le premier qui finit, quel que soit l'écran
export function initMinuteur(b) {
  tap(b, () => fenetre());
  bus.on("minuteur", (l) => {
    setHidden(b, !l.length);
    if (!l.length) return;
    setText(b.querySelector("b"), reste(l[0]) > 0 ? mmss(reste(l[0])) : "FINI");
    setText(b.querySelector("span"), l.length > 1 ? `+${l.length - 1}` : "");
    setClass(b, "b-min " + niveau(l[0]));
  });
  suit();
}
// La touche de MINAGE (écran et téléphone) : un appui lance le Quantainium. S'il tourne déjà, un appui ouvre la fenêtre
export function touche() { if (liste().length) return fenetre(); const r = lance(QUANT); if (r.ok) toast(`${r.m.nom} : ${r.m.duree} min, c'est parti`, "ok"); }
export function etat() { const l = liste(); return { txt: !l.length ? "MINUTEUR" : reste(l[0]) > 0 ? mmss(reste(l[0])) : "FINI", cls: l.length ? "on " + niveau(l[0]) : "off" }; }
export function branche(b) {
  const peint = () => { const e = etat(); setText(b.querySelector("span"), e.txt); setClass(b, "bk-min " + e.cls); };
  tap(b, touche);
  bus.on("minuteur", peint);
  peint();
}

// ------------------------------------------------------------------ la fenêtre
export function fenetre() {
  let off = null;
  sheet({
    title: "Minuteurs", ico: "history", size: "md", onClose: () => { if (off) off(); },
    body: (el) => {
      el.innerHTML = `<div class="mi-l"></div><h3 class="set-sub">Lancer</h3><div class="mi-n"></div><p class="note">À la voix : « lance le minuteur », « minuteur de 10 minutes pour le Savrilium », « on en est où dans le minuteur ? ». Le Quantainium s'abîme plus vite à chaque choc : garde de la marge.</p>`;
      const L = el.querySelector(".mi-l"), N = el.querySelector(".mi-n");
      let vu = "";
      const peint = () => {
        const l = liste(), cle = l.map((m) => m.id).join();
        if (cle !== vu || !L.firstChild) {
          vu = cle;
          L.innerHTML = l.length ? l.map((m) => `<div class="mi" data-id="${m.id}"><div><b>${esc(m.nom)}</b><small>${m.duree} min</small></div><em class="num"></em><button class="btn small ghost" data-re="${m.id}">${icon("refresh")}<span>Relancer</span></button><button class="btn small ghost" data-stop="${m.id}">${icon("close")}<span>Arrêter</span></button></div>`).join("") : `<p class="empty">Aucun minuteur en route.</p>`;
        }
        for (const m of l) { const r = L.querySelector(`[data-id="${m.id}"]`); setText(r.querySelector("em"), reste(m) > 0 ? mmss(reste(m)) : "FINI"); setClass(r, "mi " + niveau(m)); }
      };
      const noms = () => {
        N.innerHTML = Object.entries(durees()).map(([n, d]) => `<div class="mi-d"><button class="btn" data-go="${esc(n)}">${icon("play")}<span>${esc(n)}</span></button><button class="btn ghost" data-min="${esc(n)}" aria-label="Changer la durée">${d} min</button></div>`).join("") + `<div class="mi-d"><button class="btn ghost" data-autre>${icon("plus")}<span>Autre…</span></button></div>`;
      };
      const minutes = (titre, v) => numpad({ title: titre, value: v ? String(v) : "", unit: "min", min: 1, max: 600, ico: "history", okLabel: "Garder" }).then((r) => (r ? r.value : null));
      onTap(L, "[data-re]", (b) => { const m = liste().find((x) => x.id === b.dataset.re); if (m) lance(m.nom, m.duree, { relance: true }); });
      onTap(L, "[data-stop]", (b) => arrete(b.dataset.stop));
      onTap(N, "[data-go]", (b) => { const r = lance(b.dataset.go); if (r.deja) toast(`${r.deja.nom} tourne déjà`, "warn"); else if (r.plein) toast("Cinq minuteurs à la fois, pas plus", "warn"); });
      onTap(N, "[data-min]", async (b) => { const n = b.dataset.min, v = await minutes(n, durees()[n]); if (v) { mem.set("minuteur.durees", { ...(mem.get("minuteur.durees", {}) || {}), [n]: v }); noms(); } });
      onTap(N, "[data-autre]", async () => {
        const n = await keyboard({ title: "Minuteur pour quoi ?", placeholder: "Ex. : Savrilium", max: 24, ico: "history", okLabel: "Suite" });
        if (!n) return;
        const v = await minutes(n, durees()[n]);
        if (v) { lance(n, v); noms(); }
      });
      off = bus.on("minuteur", peint);
      noms(); peint();
    },
  });
}

// ------------------------------------------------------------------ à la voix
// « démarre le timer », « minuteur de 10 minutes pour le Savrilium », « on en est où dans le timer ? », « arrête le minuteur »
const MOT = "(?:timers?|timeurs?|taimeurs?|taimers?|tymers?|minuteurs?|miniteurs?|minuteries?|chronos?|chronometres?|comptes? a rebours|decomptes?)";
const DEBUT = "^(?:(?:tiens|bon|alors|et|ok|bah|ben|vas y|allez|maintenant|dis moi|go) )*(?:(?:tu peux|peux tu|tu pourrais|tu veux bien|il faut que tu|je veux que tu|j aimerais que tu|je voudrais|j aimerais|je veux|il me faut) )?(?:me |moi )?";
const RELANCE = new RegExp(`${DEBUT}(?:re(?:lance|demarre|mets|commence|part|pars|initialise)[rsz]?|remettre)(?: moi)?\\b.*\\b${MOT}\\b`);
const LANCE = new RegExp(`${DEBUT}(?:(?:de(?:marre|clenche)|lance|active|enclenche|commence|programme|prepare|regle)[rsz]?|mets|mettre|mette|fais|faire|pars)(?: moi)?(?: partir)?(?: un| le| la| mon| ton)? ?(?:nouveau )?${MOT}\\b|${DEBUT}(?:un |le )?${MOT}(?!.*\\b(?:est|etait|a|sera|dit|il)\\b) (?:pour\\b|.*(?:minutes?|min|heures?)\\b)|^top chrono$`);
const STOPPE = new RegExp(`${DEBUT}(?:(?:arrete|stoppe|stop|coupe|annule|enleve|retire|supprime|eteins|vire|oublie)[rsz]?)(?: moi)?(?: tous)?(?: un| le| la| les| mon| mes| ton)? ?${MOT}\\b`);
const COMBIEN = [new RegExp(`\\b(?:combien|ou|reste|dit quoi|en est|quoi)\\b.*\\b${MOT}\\b`), new RegExp(`\\b${MOT}\\b.*\\b(?:combien|en est ou|ou ca|reste|dit quoi)\\b`)];
const TEMPS = /^(?:(?:bon|alors|bah|ben|tiens|et) )*(?:il (?:me |nous )?reste combien(?: de temps)?|combien de temps (?:il |qu il )?(?:me |nous )?reste(?: t il)?)(?: (?:avant|pour|sur) (?:que )?(?:ca|le quant\w*|la|il).*)?$/;
const NON = /\b(?:ne|n|jamais)\b|\bpas (?:le|de|un|encore)\b/;
const MOTS = { une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12, quinze: 15, vingt: 20, "vingt cinq": 25, trente: 30, quarante: 40, "quarante cinq": 45, cinquante: 50, soixante: 60 };
export function minutesDites(t) {
  if (/\bdemi heure\b/.test(t)) return 30;
  if (/\bquarts? d heure\b/.test(t)) return /\btrois quarts?\b/.test(t) ? 45 : 15;
  const m = /\b(\d+|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|quinze|vingt cinq|vingt|trente|quarante cinq|quarante|cinquante|soixante) ?(minutes?|min|mn|heures?|h)\b(?: et (demie?|quart)| (\d{1,2}))?/.exec(t);
  if (!m) return null;
  const n = Number(m[1]) || MOTS[m[1]] || 0, h = m[2][0] === "h";
  return n ? Math.min(600, h ? n * 60 + (m[3] ? (m[3] === "quart" ? 15 : 30) : Number(m[4]) || 0) : n + (m[3] ? (m[3] === "quart" ? 0.25 : 0.5) : 0)) : null;
}
// Sa réponse à « combien de temps ? » : « vingt minutes », « vingt », « 20 »
export function minutes(brut) { const t = plat(brut), m = new RegExp(`^(?:(?:euh|bah|ben|disons|pour|de|pendant|environ) )*(\\d{1,3}|${Object.keys(MOTS).sort((a, b) => b.length - a.length).join("|")})$`).exec(t); return minutesDites(t) || (m ? Math.min(600, Number(m[1]) || MOTS[m[1]]) : null); }
const TOUS = new RegExp(`\\b(?:tous|toutes)\\b|\\b(?:les|mes) ${MOT}\\b`);
// minerai : le minerai dit dans la phrase, s'il y en a un (son nom français)
export function comprend(brut, minerai = null) {
  const t = plat(brut);
  if (!t || NON.test(t)) return null;
  const quoi = STOPPE.test(t) ? "stop" : RELANCE.test(t) ? "relance" : COMBIEN.some((r) => r.test(t)) ? "combien" : LANCE.test(t) ? "lance" : TEMPS.test(t) && liste().length ? "combien" : null;
  if (!quoi) return null;
  // « pour la pizza » : ce qui suit « pour », sans la durée
  const connu = [...liste().map((m) => m.nom), ...Object.keys(durees())].find((n) => (" " + t + " ").includes(" " + plat(n) + " "));
  const p = /\bpour (?:le |la |les |l |mon |ma |mes |du |de la )?(.+?)(?: (?:de|pendant|sur) .*)?$/.exec(t.replace(/\b(?:\d+|[a-z]+(?: cinq)?) (?:minutes?|min|mn|heures?|h)\b/g, " ").replace(/\s+/g, " "));
  // « minuteur pizza, 12 minutes » : ce qui suit le mot « minuteur »
  const d = new RegExp(`\\b${MOT} (?!de |pour |a |d )([a-z][a-z ]*?)(?: de| d)? (?:\\d+|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|quinze|vingt|trente|quarante|cinquante|soixante)\\b`).exec(t);
  const dit = p && !new RegExp(MOT).test(p[1]) ? p[1] : d ? d[1] : "", nom = minerai || connu || dit.trim().slice(0, 24).replace(/^./, (c) => c.toUpperCase());
  return { quoi, min: quoi === "lance" || quoi === "relance" ? minutesDites(t) : null, nom, ...(quoi === "stop" && !nom && TOUS.test(t) ? { tous: true } : {}) };
}
