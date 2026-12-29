// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// État partagé de la page, alimenté par le processus principal (window.helm).
import { bus } from "./util.js";

export const store = {
  frame: null, frames: 0, lastFrameAt: 0,
  status: { state: "idle", detail: "" },
  actions: { available: false, reason: "", set: new Set() },
  settings: null,
  perf: null,
  pose: { state: "off" },
  voice: null, // Discord
  info: null,
  touchedAt: performance.now(),
};

const H = window.helm;
const VIDE = {}; // image quand le jeu est coupé

export async function initStore() {
  store.info = await H.app.info();
  store.settings = await H.settings.get();
  document.body.classList.toggle("demo", !!store.info.demo);

  H.telemetry.onFrame((f) => {
    store.frame = f;
    store.frames++;
    store.lastFrameAt = performance.now();
    bus.emit("frame", f);
  });
  const setActions = (a) => {
    store.actions = { available: a.available, reason: a.reason, set: new Set((a.actions || []).map((x) => x.action_name)), list: a.actions || [] };
    bus.emit("actions", store.actions);
  };
  const setStatus = (s) => {
    store.status = s;
    bus.emit("status", s);
    // Jeu coupé : la dernière image ne vaut plus rien. Vide et non null, on lit f.vehicle un peu partout sans garde
    if (s.state !== "connected" && store.frame && store.frame !== VIDE) { store.frame = VIDE; bus.emit("frame", VIDE); }
  };
  H.telemetry.onStatus(setStatus);
  H.telemetry.onActions(setActions);
  // Ce qui a pu être envoyé avant l'abonnement
  const t = await H.telemetry.state();
  if (t && t.status && store.status.state === "idle") setStatus(t.status);
  if (t && t.actions && !store.actions.list) setActions(t.actions);
  H.settings.onChange((s) => { store.settings = s; bus.emit("settings", s); });
  // Jeu lancé (processus StarCitizen vu par les capteurs, ou télémétrie connectée) : Helm s'économise
  // (hologramme et animations moins fréquents) pour laisser le processeur et la carte graphique au jeu.
  H.perf.onSample((p) => {
    store.perf = p;
    const sc = (p.procs || []).some((x) => x.n === "StarCitizen") || (store.status && store.status.state === "connected");
    if (sc !== store.gameUp) { store.gameUp = sc; document.body.classList.toggle("game-up", sc); bus.emit("jeu", sc); }
    // Plein écran exclusif repéré : un seul avertissement par lancement de Helm
    if (p.exclusive && sc && !store.fsWarned) {
      store.fsWarned = true;
      bus.emit("notify", { txt: "Jeu en plein écran exclusif : Helm marche, mais « Fenêtré sans bordure » est conseillé (scan de minage lisible, clavier physique dans Helm).", lv: "warn", ico: "alert" });
    }
    bus.emit("perf", p);
  });
  if (H.dev) { H.dev.onResult((r) => { store.dev = r; bus.emit("dev", r); }); H.dev.last().then((r) => { if (r) { store.dev = r; bus.emit("dev", r); } }).catch(() => {}); }
  H.discord.onVoice((v) => { store.voice = v; bus.emit("discord", v); });
  H.stock.onChanged((why) => bus.emit("stock", why));

  // Toute pression sur l'écran repousse la navigation automatique
  document.addEventListener("pointerdown", () => { store.touchedAt = performance.now(); }, true);
}

export const S = (path, d) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), store.settings) ?? d;
export async function setSetting(path, value) {
  const r = await H.settings.set(path, value);
  // Réglage refusé : on garde les réglages en place (sinon taille d'écran, modules… repartent par défaut)
  if (!r || r.ok === false) { console.warn("[réglages]", path, r && r.msg); return store.settings; }
  store.settings = r; // le processus principal prévient déjà tout le monde (H.settings.onChange)
  return store.settings;
}
