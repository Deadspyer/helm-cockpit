// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La fenêtre d'un repère de la carte : son nom, sa couleur, et sa place (planète, latitude, longitude, altitude). Dans l'espace, sa place est
// celle que le jeu a donnée (xyz) : elle se lit, elle ne s'écrit pas.
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { esc, setHtml } from "../core/util.js";
import { sheet, keyboard, numpad, choose, segmented, toast, refus, confirmHold } from "../core/ui.js";
import { COULEURS, ligne, fr, milliers, neufId, espaceDit } from "../core/carte-calcul.js";
import { pres, guide, va } from "../core/position.js";
import { de } from "../core/mort.js";

const C = window.helm.carte;
export async function copie(r) { await C.copie(ligne(r)); toast("Copied: " + ligne(r), "ok"); }
// Supprimer un repère : la corbeille de sa fiche, ou sa fenêtre. Si Helm te guidait vers lui, il arrête
async function retireLe(x) { await C.retire(x.id); if (guide.vers && guide.vers.id === x.id) va(null); toast("Marker deleted"); }
export async function supprime(x) { if (await confirmHold({ title: "Delete this marker?", text: x.n, label: "Hold to delete" })) await retireLe(x); }

// r : ce qu'on sait déjà (vide pour un nouveau). astres : [{ n, sous }]. note : une phrase tant que la place manque.
// Rend le repère gardé, ou null
export function fenetre(r, astres, note = "") {
  const x = { n: "", p: "", lat: null, lon: null, alt: 0, dist: null, c: COULEURS[0], ...r }, neuf = !x.id; let sensLat = x.lat < 0 ? -1 : 1, sensLon = x.lon < 0 ? -1 : 1;
  const manque = () => (!x.n ? "Give it a name" : !x.p ? "Choose the planet or moon" : x.lat == null || x.lon == null ? "The latitude or longitude is missing" : "");
  const retire = { label: "Hold to delete", icon: "trash", kind: "danger hold-btn", hold: 900, onTap: async (ferme) => { await retireLe(x); ferme(null); } };
  const copier = { label: "Copy", icon: "copy", onTap: () => (manque() ? toast(manque(), "warn") : copie(x)) };
  const garder = { label: "Save", icon: "check", kind: "primary", onTap: async (ferme) => { if (manque()) return toast(manque(), "warn"); const g = { ...x, id: x.id || neufId() }; if (await C.pose(g).catch(() => false)) ferme(g); else refus(null, "Marker not saved"); } };
  const corps = (el) => {
    el.innerHTML = `<div class="rp"><div class="rp-g"><span class="label">ITS NAME</span><button class="rp-c" data-q="n"></button><span class="label">PLANET OR MOON</span><button class="rp-c" data-q="p"></button><span class="label">ITS COLOR</span><div class="rp-t">${COULEURS.map((c) => `<button data-c="${c}" style="--c:${c}" aria-label="Color"></button>`).join("")}</div></div>
      <div class="rp-d"><span class="label">LATITUDE</span><div class="rp-l"><button class="rp-c" data-q="lat"></button><div class="rp-ns"></div></div><span class="label">LONGITUDE</span><div class="rp-l"><button class="rp-c" data-q="lon"></button><div class="rp-eo"></div></div><span class="label rp-ah"></span><div class="rp-l"><button class="rp-c" data-q="alt"></button><div class="rp-se"></div></div></div>
      <p class="rp-n"></p></div>`;
    const q = (s) => el.querySelector(s), libre = x.xyz ? pres(x) : null;
    if (x.xyz) { q('[data-q="p"]').previousElementSibling.remove(); q('[data-q="p"]').remove(); q(".rp-d").innerHTML = `<span class="label">IN SPACE</span><p class="rp-e"><b>${libre ? `${espaceDit(libre.m).join(" ")} from ${esc(de(libre.n))}` : esc(x.p)}</b><span>The nearest jump destination</span></p><span class="label">EXACT POSITION, IN METERS</span><p class="rp-e num">${["X", "Y", "Z"].map((a, i) => `<span>${a} ${milliers(x.xyz[i])}</span>`).join("")}</p>`; }
    const champ = (s, v, vide, ico) => setHtml(q(`[data-q="${s}"]`), `<b class="${v ? "" : "vide"}">${esc(v || vide)}</b>${ico ? icon(ico) : ""}`), degres = (v) => (v == null ? "" : fr(Math.abs(v), 2) + "°");
    const peint = () => {
      champ("n", x.n, "A name", "edit"); if (x.xyz) { el.querySelectorAll("[data-c]").forEach((b) => b.classList.toggle("on", b.dataset.c === x.c)); q(".rp-n").textContent = manque() ? note : ""; return; } champ("p", x.p, "Choose", "planet"); champ("lat", degres(x.lat), "0 to 90"); champ("lon", degres(x.lon), "0 to 180"); champ("alt", x.dist != null ? milliers(x.dist) + " km" : milliers(x.alt || 0) + " m");
      q(".rp-ah").textContent = x.dist != null ? "DISTANCE FROM ITS CENTER" : "ALTITUDE"; el.querySelectorAll("[data-c]").forEach((b) => b.classList.toggle("on", b.dataset.c === x.c)); q(".rp-n").textContent = manque() ? note : ligne(x);
    };
    const nombre = (title, v, max, decimals, plus) => numpad({ title, value: v == null ? "" : Math.abs(Number(v.toFixed(decimals))), decimals, max, ico: "pin", ...plus });
    if (!x.xyz) {
    segmented(q(".rp-ns"), [{ id: "1", label: "NORTH" }, { id: "-1", label: "SOUTH" }], String(sensLat), (v) => { sensLat = Number(v); if (x.lat != null) x.lat = Math.abs(x.lat) * sensLat; peint(); });
    segmented(q(".rp-eo"), [{ id: "1", label: "EAST" }, { id: "-1", label: "WEST" }], String(sensLon), (v) => { sensLon = Number(v); if (x.lon != null) x.lon = Math.abs(x.lon) * sensLon; peint(); });
    segmented(q(".rp-se"), [{ id: "sol", label: "ON SURFACE" }, { id: "loin", label: "SPACE" }], x.dist != null ? "loin" : "sol", (v) => { const loin = v === "loin"; if (loin === (x.dist != null)) return; x.dist = loin ? 1000 : null; x.alt = 0; peint(); });
    }
    onTap(el, "[data-c]", (b) => { x.c = b.dataset.c; peint(); });
    const demande = {
      n: async () => { const v = await keyboard({ title: "Marker name", value: x.n, max: 60, ico: "pin" }); if (v != null) x.n = v.trim(); },
      p: async () => { const v = await choose({ title: "Planet or moon", ico: "planet", search: true, value: x.p, items: astres.map((a) => ({ id: a.n, label: a.n, sub: a.sous })) }); if (v) x.p = v; },
      lat: async () => { const v = await nombre("Latitude, in degrees", x.lat, 90, 3); if (v) x.lat = v.value * sensLat; },
      lon: async () => { const v = await nombre("Longitude, in degrees", x.lon, 180, 3); if (v) x.lon = v.value * sensLon; },
      alt: async () => { const loin = x.dist != null, v = await nombre(loin ? "Distance from the center, in km" : "Altitude, in meters", loin ? x.dist : x.alt || 0, 1e8, 0, { min: loin ? 1 : 0 }); if (v && loin) x.dist = v.value; else if (v) x.alt = v.value; },
    };
    onTap(el, "[data-q]", (b) => demande[b.dataset.q]().then(peint));
    peint();
  };
  return new Promise((fini) => sheet({ title: neuf ? "Add a marker" : "My marker", ico: "pin", size: "lg", cls: "rp-sheet", actions: neuf ? [copier, garder] : [retire, copier, garder], body: corps, onClose: (v) => fini(v || null) }));
}
