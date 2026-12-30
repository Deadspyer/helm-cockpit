// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le pont, côté tablette : window.helm comme sur le PC, mais les demandes passent par le réseau de la maison.
// Le serveur (src/main/services/tablette.js) y glisse ses données et le texte de preload.js, repris tel quel.
(() => {
  const D = /*DONNEES*/ null;
  const APPELS = new Set(D.appels), COMMANDES = new Set(D.commandes), PARTAGE = new Set(D.partage);
  const ecoutes = new Map(); // canal → fonctions de la page
  const dernier = new Map(); // dernière valeur de chaque canal : la page s'abonne après les premiers envois
  const GARDES = new Set(["telemetry:status", "telemetry:actions", "settings:changed", "discord:voice", "keys:brake", "spotify:status", "scan:rock", "scan:reading"]);
  const lien = { ok: false, ms: null, cle: null };
  const surLien = new Set();
  let recu = 0, decale = D.t - Date.now(), flux = null, repriseT = 0, no = 0;
  const serie = Math.random().toString(36).slice(2, 10); // avec un numéro, chaque demande est unique : livrée deux fois, elle ne compte qu'une

  const dis = (canal, d) => { for (const f of ecoutes.get(canal) || []) { try { f(null, d); } catch (e) { console.error(`[pont ${canal}]`, e); } } };
  function etat(ok) { if (ok === lien.ok) return; lien.ok = ok; for (const f of surLien) f(lien); }
  const dehors = () => location.replace("/"); // appareil retiré sur le PC : retour à la page du code

  async function poste(ou, corps, delai) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), delai);
    try {
      const r = await fetch(ou, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps), credentials: "same-origin", cache: "no-store", signal: c.signal });
      if (r.status === 401) dehors();
      return await r.json();
    } finally { clearTimeout(t); }
  }

  // ---------------------------------------------------------------- événements du PC
  const local = (k) => { try { return JSON.parse(localStorage.getItem("helm:" + k)); } catch { return null; } };
  const mem = { ...D.mem };
  function memoire(m) { // après une coupure : ce qui a changé entre-temps sur le PC
    for (const k of PARTAGE) { const v = m[k] === undefined ? null : m[k]; if (JSON.stringify(v) !== JSON.stringify(mem[k] === undefined ? null : mem[k])) { mem[k] = v; dis("mem:autre", { k, v }); } }
  }
  function recois({ c, d }) {
    recu = Date.now();
    etat(true);
    if (c === "helm:bat") { decale = Math.max(decale - 5, d - Date.now()); return; } // le message le plus rapide donne l'heure la plus juste
    if (c === "helm:bonjour") {
      if (d.lance !== D.lance) return location.reload(); // Helm a redémarré, peut-être avec du code neuf
      lien.cle = d.cle; decale = d.t - Date.now(); memoire(d.mem); dis("refinery:autre", null); dis("stock:changed", "retour");
      return;
    }
    if (c === "mem:autre") mem[d.k] = d.v;
    if (GARDES.has(c)) dernier.set(c, d);
    dis(c, d);
  }
  function branche() {
    clearTimeout(repriseT);
    if (flux) flux.close();
    const f = flux = new EventSource("/flux");
    f.onmessage = (e) => { if (f === flux) recois(JSON.parse(e.data)); };
    f.onerror = async () => {
      if (f !== flux) return;
      etat(false);
      if (f.readyState !== EventSource.CLOSED) return; // il réessaie tout seul
      try { const r = await fetch("/qui", { cache: "no-store" }); if (r.status === 401) return dehors(); } catch {}
      repriseT = setTimeout(branche, 1500);
    };
  }
  // Plus de battement depuis cinq secondes (Wi-Fi perdu, tablette endormie) : on repart de zéro
  setInterval(() => { if (recu && Date.now() - recu > 5000) { recu = Date.now(); etat(false); branche(); } }, 1000);
  addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - recu > 2500) branche(); });
  addEventListener("online", branche);

  // ---------------------------------------------------------------- demandes de la page
  const PERDUE = "connection to the PC lost";
  const refus = (msg) => ({ ok: false, status: "ERROR", message: msg, msg: msg[0].toUpperCase() + msg.slice(1) });
  async function invoke(canal, ...a) {
    if (!APPELS.has(canal)) return refus("to be done on the PC");
    const com = COMMANDES.has(canal);
    if (com && !lien.ok) return refus(PERDUE); // jamais gardée pour plus tard
    try { return await poste("/appel", { c: canal, a, t: Date.now() + decale, cle: lien.cle, no: serie + ++no }, com ? 4000 : 60000); } catch (e) { return refus(PERDUE); }
  }
  function send(canal, ...a) {
    if (canal === "mem:set") {
      const [k, v] = a;
      if (!PARTAGE.has(k)) { try { if (v == null) localStorage.removeItem("helm:" + k); else localStorage.setItem("helm:" + k, JSON.stringify(v)); } catch {} return; }
      mem[k] = v;
    } else if (canal !== "app:logErreur") return; // Iris, suivi de la tête… : l'affaire du PC
    poste("/appel", { c: canal, a, cle: lien.cle }, 10000).catch(() => {});
  }
  function sendSync(canal) {
    if (canal !== "mem:all") return null;
    const o = { __migrated: true };
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("helm:") && !PARTAGE.has(k.slice(5))) { const v = local(k.slice(5)); if (v != null) o[k.slice(5)] = v; } } } catch {}
    return Object.assign(o, JSON.parse(JSON.stringify(mem)));
  }
  const ipcRenderer = {
    invoke, send, sendSync,
    on(canal, f) {
      if (!ecoutes.has(canal)) ecoutes.set(canal, new Set());
      ecoutes.get(canal).add(f);
      if (dernier.has(canal)) setTimeout(() => { if (ecoutes.get(canal).has(f)) f(null, dernier.get(canal)); });
    },
    removeListener(canal, f) { if (ecoutes.has(canal)) ecoutes.get(canal).delete(f); },
  };
  const contextBridge = { exposeInMainWorld(nom, o) { window[nom] = o; } };
  const require = () => ({ contextBridge, ipcRenderer }); // preload.js demande « electron »

  (() => {
/*PRELOAD*/
  })();

  window.helm.web = {
    nom: D.nom, genre: D.genre, sys: D.sys, version: D.version, lien,
    surLien(f) { surLien.add(f); f(lien); },
    // Aller-retour jusqu'au PC, en millisecondes
    async ping() { const t = performance.now(); const r = await poste("/ping", { ms: lien.ms, sens: innerHeight > innerWidth ? "debout" : "couche" }, 4000); const ms = performance.now() - t; decale = Math.max(decale, r.t - Date.now()); lien.ms = lien.ms == null ? ms : lien.ms * 0.7 + ms * 0.3; return ms; },
    async oublie() { await poste("/oubli", {}, 4000).catch(() => {}); dehors(); },
  };
  branche();
})();
