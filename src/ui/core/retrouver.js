// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Retrouver Iris. Son emplacement est vide : au démarrage de Helm, puis à chaque appui, une fenêtre donne les coordonnées de l'épave. Sur place, à pied, le ping du joueur ou MA POSITION
// suffit, et Helm demande s'il faut raccorder ce qu'on a trouvé. Ailleurs dans l'épave, il dit seulement que c'est tout près.
//  · OUI : la scène (core/reveil.js), puis elle est là. La scène va toujours au bout.
//  · NON : rien ne se joue et elle n'apparaît pas. Un appui sur son emplacement repose la question, avec les coordonnées.
// En arrivant à l'épave, Helm le dit et parle du scanner : le ping de position.touche, qui est aussi celui du jeu.
// Helm ne demande jamais la position tout seul : c'est toujours le joueur qui la lit.
import { bus } from "./util.js";
import { store, S } from "./store.js";
import { tap } from "./touch.js";
import { icon } from "./icons.js";
import { sheet, toast } from "./ui.js";
import { COULEURS, RAD, demi, ligne, neufId } from "./carte-calcul.js";
import { aPied, auxCommandes, exacte, motPing, rayon } from "./position.js";
import { bandeau } from "./bandeau.js";
import { change, perdue, trouvee } from "./absente.js";
import { LIEU } from "../data/epave.js";

const C = window.helm.carte, REPERE = { n: LIEU.n, p: LIEU.p, lat: LIEU.lat, lon: LIEU.lon, alt: 0, dist: null, xyz: null };
async function copie() { await C.copie(ligne(REPERE)); toast("Copié : " + ligne(REPERE), "ok"); }
async function pose() {
  const l = await C.reperes().catch(() => []); if (l.some((r) => r.p === REPERE.p && r.n === REPERE.n)) return toast("Le repère est déjà sur la CARTE", "ok");
  const ok = await C.pose({ id: neufId(), ...REPERE, c: COULEURS[l.length % COULEURS.length] }).catch(() => false); toast(ok ? "Repère posé sur la CARTE" : "Repère pas enregistré", ok ? "ok" : "warn");
}
async function montre() { await pose(); bus.emit("go", { id: "carte", manual: true, view: "voir:" + REPERE.n }); }
let ouverte = false;
async function branche(b) { const r = b.getBoundingClientRect(), S = await import("./reveil.js"); await S.joue(r.left + r.width / 2, r.top + r.height / 2, () => change("la")); }
// La fenêtre de l'emplacement vide. Pas encore trouvée : les coordonnées. Trouvée : la question, et les coordonnées
export function fenetre() {
  if (ouverte || !perdue()) return;
  ouverte = true; const la = trouvee();
  sheet({ title: la ? "Un module inconnu" : "Aucun module d'IA installé", ico: "chip", size: "sm", cls: "raccord", onClose: () => { ouverte = false; },
    body: (el, ferme) => {
      const carte = S("modules.carte") !== false;
      el.innerHTML = `<p class="confirm-text">${la ? "Voulez-vous raccorder ce que vous avez trouvé ?" : "Veuillez brancher un module. Nous vous conseillons d'aller à ces coordonnées."}</p><p class="rc-lieu">${ligne(REPERE)}</p>
        <div class="rc-b${la ? "" : " seul"}">${carte ? `<button class="btn${la ? "" : " primary"}" data-r="carte">${icon("pin")}CRÉER LE REPÈRE ET VOIR LA CARTE</button>` : ""}<button class="btn" data-r="copie">${icon("copy")}COPIER</button></div>`;
      tap(el.querySelector('[data-r="copie"]'), copie); if (carte) tap(el.querySelector('[data-r="carte"]'), () => { ferme(); montre(); });
    },
    actions: la ? [{ label: "NON", kind: "ghost", onTap: (ferme) => ferme() }, { label: "OUI", kind: "primary", onTap: (ferme, b) => { ferme(); branche(b); } }] : [] });
}
// Il est à l'endroit exact, à pied : elle est trouvée, et la question se pose toute seule, une fois. Une fenêtre de Helm est ouverte : elle attend
export function surPlace() { if (!perdue() || trouvee()) return true; if (panneau) panneau.close(); if (document.querySelector(".sheet-wrap")) return false; change("trouvee"); fenetre(); return true; }
// À chaque démarrage de Helm, tant qu'on ne l'a pas trouvée. Après les autres fenêtres, et pas si tu es déjà aux commandes
export async function auDemarrage() {
  if (!perdue() || trouvee() || S("modules.voice") === false || S("assistant.enabled", true) === false) return;
  for (let libre = 0; libre < 2;) { await new Promise((ok) => setTimeout(ok, 900)); libre = document.querySelector(".sheet-wrap, #boot, #veille") ? 0 : libre + 1; }
  if (!trouvee() && (!auxCommandes() || store.info.demo)) fenetre();
}
let dit = 0, attend = 0;
const question = () => { clearTimeout(attend); if (!surPlace()) attend = setTimeout(question, 1000); }; // une fenêtre était ouverte : dès qu'elle se ferme
const apres = (t) => setTimeout(() => toast(t, "ok"), 1700); // MA POSITION dit d'abord où tu es, au même endroit de l'écran
// L'écart avec l'endroit exact, en mètres : du nord au sud, d'est en ouest
function ecart(p) { const R = rayon(p.p) * RAD * 1000; return { ns: Math.abs(p.lat - LIEU.lat) * R, eo: Math.abs(demi(p.lon - LIEU.lon)) * R * Math.cos(LIEU.lat * RAD) }; }
// On arrive à l'épave : dit une fois par venue, d'après la dernière lecture et ce que Helm estime en vol depuis. Aux commandes, un bandeau, aussi
// par-dessus le jeu : une fenêtre cacherait les boutons du vaisseau. À pied, un panneau. Rend vrai s'il vient de s'ouvrir
let annonce = "", panneau = null, tour = 0;
function approche(p) {
  if (!p || p.p !== LIEU.p || !perdue() || trouvee()) return false;
  const { ns, eo } = ecart(p); if (ns > 10e3 || eo > 15e3) { annonce = ""; return false; } // reparti : la prochaine venue compte
  if (ns > LIEU.vue[0] * 1000 || eo > LIEU.vue[1] * 1000) return false;
  if (!aPied()) { if (!annonce && auxCommandes()) { annonce = "vol"; bandeau({ id: "epave", lv: "ok", ico: "scan", titre: "VOUS VENEZ DE TROUVER UNE ÉPAVE", detail: "Posez-vous, et utilisez votre scanner dans un des réacteurs", sec: 12 }); } return false; }
  if (annonce === "pied" || document.querySelector(".sheet-wrap")) return false;
  annonce = "pied"; const tab = S("position.touche", "tab") === "tab";
  panneau = sheet({ title: "Vous venez de trouver une épave", ico: "scan", size: "md", cls: "raccord", onClose: () => { panneau = null; },
    body: (el) => { el.innerHTML = `<p class="confirm-text">Utilisez votre scanner pour trouver quelque chose dans un des réacteurs.</p><p class="rc-lieu">${tab ? "Scanner, à pied : touche Tab" : "Scanner : MA POSITION, sur la CARTE"}</p>`; },
    actions: [{ label: "Compris", kind: "primary", onTap: (ferme) => ferme() }] });
  return true;
}
// Seulement la position qu'on vient de lire : une lecture faite dans le vaisseau ne compte pas une fois descendu
function regarde(p) {
  if (!perdue() || trouvee() || p.p !== LIEU.p) return;
  const { ns, eo } = ecart(p), h = LIEU.alt == null ? Infinity : Math.abs(p.alt - LIEU.alt); // en mètres
  if (eo > LIEU.large * 1000 || ns > LIEU.autour * 1000) return;
  if (!aPied()) { if (Date.now() - dit > 10 * 60e3) { dit = Date.now(); apres("C'est ici. Sors de ton vaisseau"); } return; }
  if (h > LIEU.haut || Math.hypot(ns, h) > LIEU.metres) return approche(p) || apres(`C'est tout près, au niveau d'un réacteur. ${motPing()} une fois là-bas`);
  question();
}
export function initRetrouver() {
  bus.on("position", (m) => { if (m) regarde(m); });
  bus.on("frame", () => { const t = performance.now(); if (t - tour < 1000) return; tour = t; if (perdue() && !trouvee()) approche(exacte()); }); // une fois par seconde, tant qu'elle est à retrouver
}
