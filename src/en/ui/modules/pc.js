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
    <div class="card pc-cpu"><div class="card-h">${icon("chip")}<h3>Processor</h3><small class="pc-cpuname dim"></small></div>
      <div class="pc-rings"><div class="r-cpu"></div><div class="r-cput"></div></div>
      <div class="pc-kv"><div class="kv"><span>Hottest core</span><b class="pc-coremax">—</b></div><div class="kv"><span>Power</span><b class="pc-cpupw">—</b></div></div>
      <div class="pc-cores"></div><div class="pc-spark sp-cpu"></div></div>
    <div class="card pc-gpu"><div class="card-h">${icon("cube")}<h3>Graphics card</h3><small class="pc-gpuname dim"></small></div>
      <div class="pc-rings"><div class="r-gpu"></div><div class="r-gput"></div></div>
      <div class="pc-kv"><div class="kv"><span>Hot spot</span><b class="pc-hot">—</b></div><div class="kv"><span>Power</span><b class="pc-gpupw">—</b></div></div>
      <div class="pc-vram"><span class="label">VIDEO MEMORY</span>${bar(null)}<b class="num pc-vramv">—</b></div><div class="pc-spark sp-gpu"></div></div>
    <div class="card pc-game"><div class="card-h">${icon("gauge")}<h3>Game</h3></div>
      <div class="pc-fps"><b class="num pc-fpsv">—</b><span>FPS</span></div>
      <div class="pc-ms"><div><span class="label">FRAME</span><b class="num pc-ft">—</b></div><div><span class="label">GAME CPU</span><b class="num pc-mt">—</b></div><div><span class="label">RENDER</span><b class="num pc-rt">—</b></div><div><span class="label">GPU</span><b class="num pc-gt">—</b></div></div>
      <div class="pc-kv"><div class="kv"><span>Ping</span><b class="pc-ping">—</b></div><div class="kv"><span>Loss</span><b class="pc-loss">—</b></div><div class="kv"><span>Server</span><b class="pc-sfps">—</b></div><div class="kv"><span>Game VRAM</span><b class="pc-gvram">—</b></div></div>
      <p class="note pc-nodebug" hidden>The game isn't sending its performance data: turn on the “debug displayinfo” telemetry option in the game.</p></div>
    <div class="card pc-mem"><div class="card-h">${icon("memory")}<h3>Memory</h3><b class="num pc-ramv"></b></div>${bar(null)}<div class="pc-spark sp-ram"></div>
      <div class="pc-procs"></div></div>
    <div class="card pc-apps pc-mix"><div class="card-h">${icon("music")}<h3>Volumes</h3></div>
      <div class="pc-mixer"></div></div>
    <div class="card pc-dev"><div class="card-h">${icon("grid")}<h3>Controllers</h3><span class="grow"></span><button class="btn small ghost pc-devswap">${icon("refresh")}<span>SWAP</span></button><button class="btn small ghost pc-devchk">${icon("refresh")}<span>CHECK</span></button></div><div class="pc-devl"></div></div>
    <div class="card pc-sensors"><div class="card-h">${icon("fan")}<h3>Sensors</h3><small class="pc-scount dim"></small></div><div class="pc-sens scroll"></div><div class="pc-hw pc-hwfin" hidden>${icon("thermo")}<p><b>HWiNFO stays open when you close Helm.</b> Set it up again once, accepting the Windows prompt: it will open and close with Helm.</p><button class="btn small" data-hw-setup>${icon("thermo")}<span>Set up again</span></button></div></div>
  </div>`;
  mixer = mountMixer(q(".pc-mixer"));
  H.perf.snapshot().then((s) => { hist = s.history || []; if (s.last) sample(s.last); });
  const devDraw = (r) => {
    const el = root.querySelector(".pc-devl");
    if (!el) return;
    if (!r) { el.innerHTML = `<p class="dim">Checking…</p>`; return; }
    if (!r.profile) { el.innerHTML = `<p class="dim">Star Citizen keybind profile not found.</p>`; return; }
    if (!r.items.length) { el.innerHTML = `<p class="dim">No controller in your game profile: keyboard and mouse.</p>`; return; }
    el.innerHTML = r.items.map((d) => `<div class="pc-dv ${d.ok ? "ok" : "bad"}"><b class="num">js${d.js}</b><span>${esc(d.name)}</span><i>${d.ok ? "OK" : "MISSING"}</i></div>`).join("");
  };
  devDraw(store.dev);
  bus.on("dev", devDraw);
  tap(root.querySelector(".pc-devchk"), () => { devDraw(null); H.dev.check(); });
  // Numéros de joystick mélangés par le jeu : pp_resortdevices dans la console (touche ²), comme si tu la tapais
  tap(root.querySelector(".pc-devswap"), async () => {
    const items = [1, 2, 3, 4, 5, 6].map((n) => ({ id: String(n), label: "Joystick " + n, icon: "grid" }));
    const a = await choose({ title: "Swap: first joystick", items, ico: "grid" });
    if (a == null) return;
    const b = await choose({ title: `Swap js${a} with…`, items: items.filter((x) => x.id !== a), ico: "grid" });
    if (b == null) return;
    const r = await H.keys.console(`pp_resortdevices joystick ${a} ${b}`);
    toast(r && r.ok === false ? r.msg : r && r.demo ? "Demo: nothing is sent" : `js${a} and js${b} swapped`, r && r.ok === false ? "warn" : "ok");
  });
  bus.on("perf", (p) => { hist.push({ cpu: p.cpu.load, gpu: p.gpu ? p.gpu.load : null, cpuT: p.cpu.temp, gpuT: p.gpu ? p.gpu.temp : null, ram: p.ram.usedMb }); if (hist.length > 120) hist.shift(); if (visible) sample(p); });
}

const hwOnly = (p) => !p.sensors.source && (p.procs || []).some((x) => x.n.toLowerCase() === "hwinfo64");

function sample(p) {
  if (!root) return;
  const c = p.cpu, g = p.gpu;
  setText(q(".pc-cpuname"), short(c.name));
  q(".r-cpu").innerHTML = ring(c.load / 100, { value: Math.round(c.load) + "", unit: "%", label: "LOAD", level: c.load > 90 ? "warn" : "" });
  q(".r-cput").innerHTML = ring(c.temp == null ? null : c.temp / 105, { value: c.temp == null ? "—" : Math.round(c.temp) + "", unit: "°C", label: "TEMPERATURE", sub: c.temp == null ? (hwOnly(p) ? "HWiNFO sharing off" : "HWiNFO required") : "", level: tLvl(c.temp, 85, 95) });
  setText(q(".pc-coremax"), c.coreMax != null ? Math.round(c.coreMax) + " °C" : "—");
  setText(q(".pc-cpupw"), c.power != null ? Math.round(c.power) + " W" : "—");
  setHtml(q(".pc-cores"), c.cores.map((v) => `<i class="${v > 90 ? "hi" : v > 60 ? "mid" : ""}" style="--v:${v}%"></i>`).join(""));
  q(".sp-cpu").innerHTML = spark(hist.map((h) => h.cpu), { max: 100, h: 46 }) + (c.temp != null ? spark(hist.map((h) => h.cpuT), { min: 20, max: 105, h: 46, cls: "warm" }) : "");
  if (g) {
    setText(q(".pc-gpuname"), short(g.name));
    q(".r-gpu").innerHTML = ring(g.load / 100, { value: Math.round(g.load) + "", unit: "%", label: "LOAD" });
    q(".r-gput").innerHTML = ring(g.temp / 95, { value: Math.round(g.temp) + "", unit: "°C", label: "TEMPERATURE", level: tLvl(g.temp, 78, 86) });
    setText(q(".pc-hot"), g.hotspot != null ? Math.round(g.hotspot) + " °C" : "—");
    setText(q(".pc-gpupw"), g.power != null ? `${Math.round(g.power)} / ${Math.round(g.powerLimit)} W` : "—");
    setBar(q(".pc-vram .bar"), g.vramUsed / g.vramTotal, g.vramUsed / g.vramTotal > 0.92 ? "warn" : "");
    setText(q(".pc-vramv"), `${fmt.mb(g.vramUsed)} / ${fmt.mb(g.vramTotal)}`);
    q(".sp-gpu").innerHTML = spark(hist.map((h) => h.gpu), { max: 100, h: 46, cls: "violet" }) + spark(hist.map((h) => h.gpuT), { min: 20, max: 95, h: 46, cls: "warm" });
  } else setText(q(".pc-gpuname"), "NVIDIA card not detected");
  const r = p.ram;
  setText(q(".pc-ramv"), `${fmt.mb(r.usedMb)} / ${fmt.mb(r.totalMb)}`);
  setBar(q(".pc-mem > .bar"), r.usedMb / r.totalMb, r.usedMb / r.totalMb > 0.9 ? "warn" : "");
  q(".sp-ram").innerHTML = spark(hist.map((h) => h.ram), { max: r.totalMb, h: 40, cls: "green" });
  const procs = [...(p.procs || [])].sort((a, b) => b.mem - a.mem);
  setHtml(q(".pc-procs"), procs.slice(0, 4).map((x) => `<div class="kv"><span>${esc(x.n)}</span><b>${fmt.mb(x.mem)}</b></div>`).join("") || `<p class="dim">No monitored program running</p>`);
  const src = p.sensors.source;
  const runs = (n) => (p.procs || []).some((x) => x.n.toLowerCase() === n.toLowerCase());
  const hwOn = runs("HWiNFO64"), abOn = runs("MSIAfterburner");
  setText(q(".pc-scount"), src ? [{ hwinfo: "HWiNFO", mahm: "Afterburner", demo: "demo" }[src] || src, p.sensors.count].filter(Boolean).join(" · ") : "");
  setHtml(q(".pc-sens"), src ? [...(p.sensors.fans || []).slice(0, 3).map((f) => `<div class="kv">${icon("fan")}<span>${esc(f.label)}</span><b>${f.rpm} RPM</b></div>`), ...[...(p.sensors.others || [])].sort((a, b) => b.value - a.value).slice(0, 3).map((o) => `<div class="kv">${icon("thermo")}<span>${esc(o.sensor ? o.sensor + " · " : "")}${esc(o.label)}</span><b class="${tLvl(o.value, 70, 85)}">${Math.round(o.value)} °C</b></div>`)].join("")
    : hwMsg(hwOn, abOn));
  for (const hw of root.querySelectorAll("[data-hw-setup]")) {
    if (hw._b) continue;
    hw._b = 1;
    tap(hw, async () => {
      if (hwBusy) return;
      hwBusy = true; toast(hwSt && hwSt.task && hwSt.arret ? "HWiNFO is restarting…" : "Accept the Windows prompt (administrator rights)…", "");
      const r2 = await H.perf.hwinfoSetup().catch((e) => ({ ok: false, msg: e.message }));
      hwBusy = false; hwAt = 0; hwSt = null;
      toast(r2 && r2.ok ? "HWiNFO is running: temperatures will arrive in a few seconds" : (r2 && r2.msg) || "Failed", r2 && r2.ok ? "ok" : "warn");
    });
  }
  setHidden(q(".pc-hwfin"), !(src === "hwinfo" && hwSt && hwSt.task && !hwSt.arret));
  if ((!src || !hwSt) && performance.now() - hwAt > 10000) { hwAt = performance.now(); H.perf.hwinfo().then((s) => { hwSt = s; }).catch(() => {}); }
}

// Températures du processeur absentes : quoi faire, selon l'état de HWiNFO64
let hwSt = null, hwAt = 0, hwBusy = false;
function hwMsg(hwOn, abOn) {
  const btn = (label) => `<button class="btn small" data-hw-setup>${icon("thermo")}<span>${label}</span></button>`;
  if (hwSt && !hwSt.installed) return `<div class="pc-hw">${icon("thermo")}<p>Windows only gives the processor temperature to a driver. Helm reads it from <b>HWiNFO64</b> (free, hwinfo.com)${abOn ? "" : " or MSI Afterburner"}. Install HWiNFO64, then come back here: a button will set it up for you.</p></div>`;
  if (hwSt && (hwSt.old || (hwSt.task && !hwSt.arret))) return `<div class="pc-hw">${icon("thermo")}<p><b>HWiNFO needs to be set up again, once.</b> Accept the Windows prompt: after that, HWiNFO opens and closes with Helm, by itself.</p>${btn("Set up again")}</div>`;
  if (hwOn && hwSt && hwSt.task) return `<div class="pc-hw">${icon("thermo")}<p><b>HWiNFO64 has stopped sharing its sensors.</b> The free version cuts this sharing after 12 hours. Restarting it brings it back, with no Windows prompt.</p>${btn("Restart HWiNFO")}</div>`;
  if (hwOn) return `<div class="pc-hw">${icon("thermo")}<p><b>HWiNFO64 isn't sharing its sensors.</b> Helm can set it up and restart it. Windows will ask for permission once.</p>${btn("Set up and restart HWiNFO")}</div>`;
  if (hwSt && hwSt.task) return `<div class="pc-hw">${icon("thermo")}<p>HWiNFO64 is set up by Helm: it opens and closes with Helm. It isn't running right now.</p>${btn("Restart HWiNFO")}</div>`;
  return `<div class="pc-hw">${icon("thermo")}<p>Helm reads the processor temperature from <b>HWiNFO64</b>. Windows asks for permission <b>only once</b>: after that, HWiNFO opens and closes with Helm.</p>${btn("Turn on CPU temperatures")}</div>`;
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
  setText(q(".pc-loss"), n.packet_loss_percent != null ? fmt.dec(n.packet_loss_percent, 1) + "%" : "—");
  setText(q(".pc-sfps"), sv.fps != null ? `${fmt.n(sv.fps)} FPS${sv.hitch_count ? " · " + sv.hitch_count + " hitches" : ""}` : "—");
  setText(q(".pc-gvram"), d.vram ? `${fmt.mb(d.vram.used_mb)} / ${fmt.mb(d.vram.budget_mb)}` : "—");
}

export default {
  id: "pc",
  mount,
  show() { visible = true; if (store.perf) sample(store.perf); mixer && mixer.start(); },
  hide() { visible = false; mixer && mixer.stop(); },
  frame: (f) => game(f),
};
