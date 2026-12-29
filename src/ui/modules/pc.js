// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Écran PC : processeur (charge par cœur, température), carte graphique, mémoire, performances du
// jeu (images/s, temps de trame, ping… si le jeu les envoie), volumes (table de mixage), processus.
// Températures CPU : HWiNFO64 (mémoire partagée activée) ou MSI Afterburner. GPU NVIDIA : direct.
import { esc, setText, setClass, setHtml, setHidden, fmt, bus } from "../core/util.js";
import { icon } from "../core/icons.js";
import { tap } from "../core/touch.js";
import { toast, ring, spark, bar, setBar, choose } from "../core/ui.js";
import { store } from "../core/store.js";
import { mountMixer } from "../core/mixer.js";

const H = window.helm;
let root, visible = false, hist = [], mixer = null;
const q = (s) => root.querySelector(s);
const tLvl = (t, warn, bad) => (t == null ? "" : t >= bad ? "bad" : t >= warn ? "warn" : "ok");
const short = (n) => String(n || "").replace(/\(R\)|\(TM\)|CPU|Processor|NVIDIA|GeForce/gi, "").replace(/Intel\s+Core/i, "").replace(/\s+/g, " ").trim();

function mount(el) {
  root = el;
  el.innerHTML = `
  <div class="sp-body pc-grid">
    <div class="card pc-cpu"><div class="card-h">${icon("chip")}<h3>Processeur</h3><small class="pc-cpuname dim"></small></div>
      <div class="pc-rings"><div class="r-cpu"></div><div class="r-cput"></div></div>
      <div class="pc-kv"><div class="kv"><span>Cœur le plus chaud</span><b class="pc-coremax">—</b></div><div class="kv"><span>Puissance</span><b class="pc-cpupw">—</b></div></div>
      <div class="pc-cores"></div><div class="pc-spark sp-cpu"></div></div>
    <div class="card pc-gpu"><div class="card-h">${icon("cube")}<h3>Carte graphique</h3><small class="pc-gpuname dim"></small></div>
      <div class="pc-rings"><div class="r-gpu"></div><div class="r-gput"></div></div>
      <div class="pc-kv"><div class="kv"><span>Point chaud</span><b class="pc-hot">—</b></div><div class="kv"><span>Puissance</span><b class="pc-gpupw">—</b></div></div>
      <div class="pc-vram"><span class="label">MÉMOIRE VIDÉO</span>${bar(null)}<b class="num pc-vramv">—</b></div><div class="pc-spark sp-gpu"></div></div>
    <div class="card pc-game"><div class="card-h">${icon("gauge")}<h3>Jeu</h3></div>
      <div class="pc-fps"><b class="num pc-fpsv">—</b><span>IMAGES/S</span></div>
      <div class="pc-ms"><div><span class="label">TRAME</span><b class="num pc-ft">—</b></div><div><span class="label">CPU JEU</span><b class="num pc-mt">—</b></div><div><span class="label">RENDU</span><b class="num pc-rt">—</b></div><div><span class="label">GPU</span><b class="num pc-gt">—</b></div></div>
      <div class="pc-kv"><div class="kv"><span>Ping</span><b class="pc-ping">—</b></div><div class="kv"><span>Pertes</span><b class="pc-loss">—</b></div><div class="kv"><span>Serveur</span><b class="pc-sfps">—</b></div><div class="kv"><span>VRAM du jeu</span><b class="pc-gvram">—</b></div></div>
      <p class="note pc-nodebug" hidden>Le jeu n'envoie pas ses performances : active l'option de télémétrie « debug displayinfo » dans le jeu.</p></div>
    <div class="card pc-mem"><div class="card-h">${icon("memory")}<h3>Mémoire</h3><b class="num pc-ramv"></b></div>${bar(null)}<div class="pc-spark sp-ram"></div>
      <div class="pc-procs"></div></div>
    <div class="card pc-apps pc-mix"><div class="card-h">${icon("music")}<h3>Volumes</h3></div>
      <div class="pc-mixer"></div></div>
    <div class="card pc-dev"><div class="card-h">${icon("grid")}<h3>Manettes</h3><span class="grow"></span><button class="btn small ghost pc-devswap">${icon("refresh")}<span>ÉCHANGER</span></button><button class="btn small ghost pc-devchk">${icon("refresh")}<span>VÉRIFIER</span></button></div><div class="pc-devl"></div></div>
    <div class="card pc-sensors"><div class="card-h">${icon("fan")}<h3>Capteurs</h3><small class="pc-scount dim"></small></div><div class="pc-sens scroll"></div><div class="pc-hw pc-hwfin" hidden>${icon("thermo")}<p><b>HWiNFO reste ouvert quand tu fermes Helm.</b> Refais son réglage une fois, en acceptant la demande de Windows : il s'ouvrira et se fermera avec Helm.</p><button class="btn small" data-hw-setup>${icon("thermo")}<span>Refaire le réglage</span></button></div></div>
  </div>`;
  mixer = mountMixer(q(".pc-mixer"));
  H.perf.snapshot().then((s) => { hist = s.history || []; if (s.last) sample(s.last); });
  const devDraw = (r) => {
    const el = root.querySelector(".pc-devl");
    if (!el) return;
    if (!r) { el.innerHTML = `<p class="dim">Vérification…</p>`; return; }
    if (!r.profile) { el.innerHTML = `<p class="dim">Profil de touches Star Citizen introuvable.</p>`; return; }
    if (!r.items.length) { el.innerHTML = `<p class="dim">Aucune manette dans ton profil du jeu : clavier et souris.</p>`; return; }
    el.innerHTML = r.items.map((d) => `<div class="pc-dv ${d.ok ? "ok" : "bad"}"><b class="num">js${d.js}</b><span>${esc(d.name)}</span><i>${d.ok ? "OK" : "ABSENT"}</i></div>`).join("");
  };
  devDraw(store.dev);
  bus.on("dev", devDraw);
  tap(root.querySelector(".pc-devchk"), () => { devDraw(null); H.dev.check(); });
  // Numéros de joystick mélangés par le jeu : pp_resortdevices dans la console (touche ²), comme si tu la tapais
  tap(root.querySelector(".pc-devswap"), async () => {
    const items = [1, 2, 3, 4, 5, 6].map((n) => ({ id: String(n), label: "Joystick " + n, icon: "grid" }));
    const a = await choose({ title: "Échanger : premier joystick", items, ico: "grid" });
    if (a == null) return;
    const b = await choose({ title: `Échanger js${a} avec…`, items: items.filter((x) => x.id !== a), ico: "grid" });
    if (b == null) return;
    const r = await H.keys.console(`pp_resortdevices joystick ${a} ${b}`);
    toast(r && r.ok === false ? r.msg : r && r.demo ? "Démo : rien n'est envoyé" : `js${a} et js${b} échangés`, r && r.ok === false ? "warn" : "ok");
  });
  bus.on("perf", (p) => { hist.push({ cpu: p.cpu.load, gpu: p.gpu ? p.gpu.load : null, cpuT: p.cpu.temp, gpuT: p.gpu ? p.gpu.temp : null, ram: p.ram.usedMb }); if (hist.length > 120) hist.shift(); if (visible) sample(p); });
}

const hwOnly = (p) => !p.sensors.source && (p.procs || []).some((x) => x.n.toLowerCase() === "hwinfo64");

function sample(p) {
  if (!root) return;
  const c = p.cpu, g = p.gpu;
  setText(q(".pc-cpuname"), short(c.name));
  q(".r-cpu").innerHTML = ring(c.load / 100, { value: Math.round(c.load) + "", unit: "%", label: "CHARGE", level: c.load > 90 ? "warn" : "" });
  q(".r-cput").innerHTML = ring(c.temp == null ? null : c.temp / 105, { value: c.temp == null ? "—" : Math.round(c.temp) + "", unit: "°C", label: "TEMPÉRATURE", sub: c.temp == null ? (hwOnly(p) ? "partage HWiNFO coupé" : "HWiNFO requis") : "", level: tLvl(c.temp, 85, 95) });
  setText(q(".pc-coremax"), c.coreMax != null ? Math.round(c.coreMax) + " °C" : "—");
  setText(q(".pc-cpupw"), c.power != null ? Math.round(c.power) + " W" : "—");
  setHtml(q(".pc-cores"), c.cores.map((v) => `<i class="${v > 90 ? "hi" : v > 60 ? "mid" : ""}" style="--v:${v}%"></i>`).join(""));
  q(".sp-cpu").innerHTML = spark(hist.map((h) => h.cpu), { max: 100, h: 46 }) + (c.temp != null ? spark(hist.map((h) => h.cpuT), { min: 20, max: 105, h: 46, cls: "warm" }) : "");
  if (g) {
    setText(q(".pc-gpuname"), short(g.name));
    q(".r-gpu").innerHTML = ring(g.load / 100, { value: Math.round(g.load) + "", unit: "%", label: "CHARGE" });
    q(".r-gput").innerHTML = ring(g.temp / 95, { value: Math.round(g.temp) + "", unit: "°C", label: "TEMPÉRATURE", level: tLvl(g.temp, 78, 86) });
    setText(q(".pc-hot"), g.hotspot != null ? Math.round(g.hotspot) + " °C" : "—");
    setText(q(".pc-gpupw"), g.power != null ? `${Math.round(g.power)} / ${Math.round(g.powerLimit)} W` : "—");
    setBar(q(".pc-vram .bar"), g.vramUsed / g.vramTotal, g.vramUsed / g.vramTotal > 0.92 ? "warn" : "");
    setText(q(".pc-vramv"), `${fmt.mb(g.vramUsed)} / ${fmt.mb(g.vramTotal)}`);
    q(".sp-gpu").innerHTML = spark(hist.map((h) => h.gpu), { max: 100, h: 46, cls: "violet" }) + spark(hist.map((h) => h.gpuT), { min: 20, max: 95, h: 46, cls: "warm" });
  } else setText(q(".pc-gpuname"), "Carte NVIDIA non détectée");
  const r = p.ram;
  setText(q(".pc-ramv"), `${fmt.mb(r.usedMb)} / ${fmt.mb(r.totalMb)}`);
  setBar(q(".pc-mem > .bar"), r.usedMb / r.totalMb, r.usedMb / r.totalMb > 0.9 ? "warn" : "");
  q(".sp-ram").innerHTML = spark(hist.map((h) => h.ram), { max: r.totalMb, h: 40, cls: "green" });
  const procs = [...(p.procs || [])].sort((a, b) => b.mem - a.mem);
  setHtml(q(".pc-procs"), procs.slice(0, 4).map((x) => `<div class="kv"><span>${esc(x.n)}</span><b>${fmt.mb(x.mem)}</b></div>`).join("") || `<p class="dim">Aucun programme suivi en cours</p>`);
  const src = p.sensors.source;
  const runs = (n) => (p.procs || []).some((x) => x.n.toLowerCase() === n.toLowerCase());
  const hwOn = runs("HWiNFO64"), abOn = runs("MSIAfterburner");
  setText(q(".pc-scount"), src ? [{ hwinfo: "HWiNFO", mahm: "Afterburner", demo: "démo" }[src] || src, p.sensors.count].filter(Boolean).join(" · ") : "");
  setHtml(q(".pc-sens"), src ? [...(p.sensors.fans || []).slice(0, 3).map((f) => `<div class="kv">${icon("fan")}<span>${esc(f.label)}</span><b>${f.rpm} tr/min</b></div>`), ...[...(p.sensors.others || [])].sort((a, b) => b.value - a.value).slice(0, 3).map((o) => `<div class="kv">${icon("thermo")}<span>${esc(o.sensor ? o.sensor + " · " : "")}${esc(o.label)}</span><b class="${tLvl(o.value, 70, 85)}">${Math.round(o.value)} °C</b></div>`)].join("")
    : hwMsg(hwOn, abOn));
  for (const hw of root.querySelectorAll("[data-hw-setup]")) {
    if (hw._b) continue;
    hw._b = 1;
    tap(hw, async () => {
      if (hwBusy) return;
      hwBusy = true; toast(hwSt && hwSt.task && hwSt.arret ? "HWiNFO redémarre…" : "Accepte la demande de Windows (droits administrateur)…", "");
      const r2 = await H.perf.hwinfoSetup().catch((e) => ({ ok: false, msg: e.message }));
      hwBusy = false; hwAt = 0; hwSt = null;
      toast(r2 && r2.ok ? "HWiNFO est lancé : les températures arrivent dans quelques secondes" : (r2 && r2.msg) || "Échec", r2 && r2.ok ? "ok" : "warn");
    });
  }
  setHidden(q(".pc-hwfin"), !(src === "hwinfo" && hwSt && hwSt.task && !hwSt.arret));
  if ((!src || !hwSt) && performance.now() - hwAt > 10000) { hwAt = performance.now(); H.perf.hwinfo().then((s) => { hwSt = s; }).catch(() => {}); }
}

// Températures du processeur absentes : quoi faire, selon l'état de HWiNFO64
let hwSt = null, hwAt = 0, hwBusy = false;
function hwMsg(hwOn, abOn) {
  const btn = (label) => `<button class="btn small" data-hw-setup>${icon("thermo")}<span>${label}</span></button>`;
  if (hwSt && !hwSt.installed) return `<div class="pc-hw">${icon("thermo")}<p>Windows ne donne la température du processeur qu'à un pilote. Helm la lit dans <b>HWiNFO64</b> (gratuit, hwinfo.com)${abOn ? "" : " ou MSI Afterburner"}. Installe HWiNFO64, puis reviens ici : un bouton le règlera pour toi.</p></div>`;
  if (hwSt && (hwSt.old || (hwSt.task && !hwSt.arret))) return `<div class="pc-hw">${icon("thermo")}<p><b>Réglage de HWiNFO à refaire une fois.</b> Accepte la demande de Windows : ensuite, HWiNFO s'ouvre et se ferme avec Helm, tout seul.</p>${btn("Refaire le réglage")}</div>`;
  if (hwOn && hwSt && hwSt.task) return `<div class="pc-hw">${icon("thermo")}<p><b>HWiNFO64 ne partage plus ses capteurs.</b> La version gratuite coupe ce partage au bout de 12 h. Le relancer le rétablit, sans demande de Windows.</p>${btn("Relancer HWiNFO")}</div>`;
  if (hwOn) return `<div class="pc-hw">${icon("thermo")}<p><b>HWiNFO64 ne partage pas ses capteurs.</b> Helm peut le régler et le relancer. Windows demandera une fois l'autorisation.</p>${btn("Régler et relancer HWiNFO")}</div>`;
  if (hwSt && hwSt.task) return `<div class="pc-hw">${icon("thermo")}<p>HWiNFO64 est réglé par Helm : il s'ouvre et se ferme avec Helm. Il ne tourne pas en ce moment.</p>${btn("Relancer HWiNFO")}</div>`;
  return `<div class="pc-hw">${icon("thermo")}<p>Helm lit la température du processeur dans <b>HWiNFO64</b>. Windows demande l'autorisation <b>une seule fois</b> : ensuite, HWiNFO s'ouvre et se ferme avec Helm.</p>${btn("Activer les températures CPU")}</div>`;
}

// Jeu coupé (image vide) ou sans télémétrie de performances : tout revient à « — », jamais les derniers chiffres
function game(f) {
  const g = f && f.game, d = (g && g.debug) || {}, n = d.network || {}, sv = d.server || {};
  q(".pc-nodebug").hidden = !g || !!g.debug;
  setText(q(".pc-fpsv"), fmt.n(d.fps));
  setClass(q(".pc-fps"), "pc-fps " + (d.fps == null ? "" : d.fps < 30 ? "bad" : d.fps < 50 ? "warn" : "ok"));
  const ms = (v) => (v == null ? "—" : fmt.dec(v, 1) + " ms");
  setText(q(".pc-ft"), ms(d.frame_time_ms)); setText(q(".pc-mt"), ms(d.main_thread_ms)); setText(q(".pc-rt"), ms(d.render_thread_ms)); setText(q(".pc-gt"), ms(d.gpu_ms));
  setText(q(".pc-ping"), n.ping_ms != null ? Math.round(n.ping_ms) + " ms" : "—");
  setText(q(".pc-loss"), n.packet_loss_percent != null ? fmt.dec(n.packet_loss_percent, 1) + " %" : "—");
  setText(q(".pc-sfps"), sv.fps != null ? `${fmt.n(sv.fps)} i/s${sv.hitch_count ? " · " + sv.hitch_count + " à-coups" : ""}` : "—");
  setText(q(".pc-gvram"), d.vram ? `${fmt.mb(d.vram.used_mb)} / ${fmt.mb(d.vram.budget_mb)}` : "—");
}

export default {
  id: "pc",
  mount,
  show() { visible = true; if (store.perf) sample(store.perf); mixer && mixer.start(); },
  hide() { visible = false; mixer && mixer.stop(); },
  frame: (f) => game(f),
};
