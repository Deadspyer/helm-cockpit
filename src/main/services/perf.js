// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Performances et températures du PC (lecture seule).
//  - CPU (charge par cœur) et mémoire : Node (os)
//  - GPU NVIDIA, capteurs HWiNFO / Afterburner, processus surveillés : scripts/sys-reader.ps1
// Un échantillon par seconde, gardé 120 s pour les courbes.
const os = require("os");
const { lowPriority } = require("./lowprio");
const path = require("path");
const { spawn } = require("child_process");
const { EventEmitter } = require("events");
const { lignesJson } = require("./outils");

const SCRIPT = path.join(__dirname, "..", "scripts", "sys-reader.ps1");
const HISTORY = 120;

function cpuTimes() {
  return os.cpus().map((c) => { const t = c.times; return { idle: t.idle, total: t.user + t.nice + t.sys + t.idle + t.irq }; });
}

// Choisit les capteurs utiles parmi ceux de HWiNFO / Afterburner
function pickSensors(hw) {
  const r = (hw && hw.r) || [];
  const temps = r.filter((x) => x[4] === 1 && x[3] != null && x[3] > 0 && x[3] < 150);
  const find = (list, sensorRe, labelRe) => list.find((x) => sensorRe.test(x[0]) && labelRe.test(x[1]));
  const cpuPkg = find(temps, /CPU|Intel|AMD|Ryzen|Core/i, /^(CPU Package|CPU \(Tctl\/Tdie\)|Tctl\/Tdie|CPU Die \(average\)|Package)$/i)
    || find(temps, /.*/, /^CPU( temperature)?$/i) || find(temps, /CPU/i, /Package|Tdie|Tctl/i);
  const coreMax = find(temps, /CPU|Intel|AMD/i, /Core Max|Core Temperatures \(avg\)|CPU Core$/i);
  const gpuHot = find(temps, /GPU|NVIDIA|Radeon/i, /Hot ?Spot|Junction/i);
  const vram = find(temps, /GPU|NVIDIA|Radeon/i, /Memory Junction|GPU Memory Temp/i);
  const power = r.filter((x) => x[4] === 5);
  const cpuPower = find(power, /CPU|Intel|AMD/i, /CPU Package Power|Package Power|CPU PPT/i);
  const fans = r.filter((x) => x[4] === 3 && x[3] > 0).slice(0, 8).map((x) => ({ label: x[1], rpm: Math.round(x[3]) }));
  const clocks = r.filter((x) => x[4] === 6);
  const cpuClock = find(clocks, /CPU|Intel|AMD/i, /Core Clocks? \(avg\)|Average Effective Clock|P-core 0 Clock|Core 0 Clock|CPU Clock/i);
  // Disques et carte mère, pour la liste « tous les capteurs »
  const others = temps.filter((x) => x !== cpuPkg && x !== coreMax && x !== gpuHot && x !== vram)
    .filter((x) => /Drive Temperature|Motherboard|System|Chipset|VRM|PCH|SSD|NVMe|Temperature [0-9]?$|CPU$/i.test(x[1] + " " + x[0]))
    .slice(0, 14).map((x) => ({ sensor: x[0], label: x[1], value: Math.round(x[3]) }));
  const v = (x) => (x ? Math.round(x[3] * 10) / 10 : null);
  return {
    source: hw ? hw.src : null,
    cpuTemp: v(cpuPkg), cpuCoreMax: v(coreMax), cpuPower: v(cpuPower), cpuClock: cpuClock ? Math.round(cpuClock[3]) : null,
    gpuHotspot: v(gpuHot), vramTemp: v(vram), fans, others,
    count: r.length,
  };
}

// Un programme peut avoir plusieurs processus (Discord, Spotify) : une ligne par programme, mémoire additionnée
function parProgramme(procs) {
  const m = new Map();
  for (const p of procs) { const v = m.get(p.n); if (v) v.mem += p.mem; else m.set(p.n, { ...p }); }
  return [...m.values()];
}

class PerfMonitor extends EventEmitter {
  // suivis : noms des programmes à surveiller (sans « .exe »)
  constructor({ demo = false, suivis = [] } = {}) {
    super();
    this.demo = demo;
    this.suivis = suivis;
    this.prev = cpuTimes();
    this.cpuName = (os.cpus()[0] || {}).model || "CPU";
    this.cores = os.cpus().length;
    this.gpu = null;
    this.sensors = pickSensors(null);
    this.procs = [];
    this.history = [];
    this.proc = null;
  }

  // Une mesure par seconde ; toutes les 2 s quand Star Citizen tourne (Helm laisse le processeur au jeu)
  start() {
    this.rate = 1000;
    this.timer = setInterval(() => this.sample(), this.rate);
    if (!this.demo || process.env.HELM_DEMO_REALPC) this.spawnReader();
  }

  spawnReader() {
    // Au rythme du moment : relancé en jeu, le lecteur reste à 2 s
    const p = this.proc = lowPriority(spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", SCRIPT, "-IntervalMs", String(this.rate), "-Moi", String(process.pid), "-Watch", this.suivis.join("|")], { windowsHide: true }));
    lignesJson(p.stdout, (j) => {
      if (j.presse != null) return void this.emit("presse", Date.now() - j.presse); // quelque chose vient d'être copié, avec le jeu devant
      this.gpu = j.gpu && j.gpu[0] ? j.gpu[0] : null;
      this.fs = j.fs || 0; // 3 : un jeu en plein écran exclusif
      this.plein = !!j.plein; // une autre application remplit un écran, même sans bordure
      this.sensors = pickSensors(j.hw);
      if (j.proc) { this.lus = true; this.procs = parProgramme(j.proc); this.emit("procs", this.procs); this.pace(); }
    });
    p.stderr.on("data", (d) => console.warn("[perf]", d.toString().trim().slice(0, 300)));
    const fini = (e) => {
      if (this.proc !== p) return;
      if (e instanceof Error) console.warn("[perf]", e.message);
      this.proc = null;
      if (!this.stopped) setTimeout(() => !this.stopped && this.spawnReader(), 5000); // relance si plantage
    };
    p.on("exit", fini); p.on("error", fini);
    p.stdin.on("error", () => {}); // processus mort entre-temps : « exit » s'en charge
  }
  dis(l) { if (this.proc && this.proc.stdin.writable) this.proc.stdin.write(l + "\n"); }
  // Raccourci ajouté ou retiré : la liste surveillée suit, sans relancer le lecteur

  sample() {
    const now = cpuTimes();
    const per = now.map((c, i) => {
      const p = this.prev[i] || c;
      const dt = c.total - p.total;
      return dt > 0 ? Math.round(100 * (1 - (c.idle - p.idle) / dt)) : 0;
    });
    this.prev = now;
    const cpu = per.length ? Math.round(per.reduce((a, b) => a + b, 0) / per.length) : 0;
    const total = os.totalmem(), free = os.freemem();
    let s = {
      t: Date.now(),
      cpu: { name: this.cpuName, load: cpu, cores: per, temp: this.sensors.cpuTemp, coreMax: this.sensors.cpuCoreMax, power: this.sensors.cpuPower, clock: this.sensors.cpuClock },
      ram: { usedMb: Math.round((total - free) / 1048576), totalMb: Math.round(total / 1048576) },
      gpu: this.gpu ? { ...this.gpu, hotspot: this.sensors.gpuHotspot, vramTemp: this.sensors.vramTemp } : null,
      sensors: { source: this.sensors.source, fans: this.sensors.fans, others: this.sensors.others, count: this.sensors.count },
      procs: this.procs,
      exclusive: this.fs === 3,
      plein: !!this.plein,
      uptime: os.uptime(),
    };
    if (this.demo && !this.proc) s = this.fake(s);
    this.history.push({ t: s.t, cpu: s.cpu.load, gpu: s.gpu ? s.gpu.load : null, cpuT: s.cpu.temp, gpuT: s.gpu ? s.gpu.temp : null, ram: s.ram.usedMb });
    if (this.history.length > HISTORY) this.history.shift();
    this.last = s;
    this.emit("sample", s);
  }

  // Démo : un PC de jeu crédible qui « respire »
  fake(s) {
    const t = Date.now() / 1000;
    const w = (a, f, p = 0) => a * Math.sin(t * f + p);
    const load = Math.round(46 + w(12, 0.21) + w(5, 1.3));
    s.cpu = { ...s.cpu, name: "Intel(R) Core(TM) i9-14900K", load, cores: s.cpu.cores.map((_, i) => Math.max(2, Math.min(100, Math.round(load + w(30, 0.4 + i * 0.07, i))))), temp: Math.round(68 + w(6, 0.18)), coreMax: Math.round(74 + w(7, 0.2)), power: Math.round(142 + w(25, 0.3)), clock: Math.round(5400 + w(200, 0.5)) };
    s.gpu = { name: "NVIDIA GeForce RTX 4090", load: Math.round(88 + w(8, 0.33)), temp: Math.round(63 + w(3, 0.12)), hotspot: Math.round(74 + w(3, 0.12)), vramTemp: 66, vramUsed: Math.round(15800 + w(600, 0.05)), vramTotal: 24564, power: Math.round(345 + w(40, 0.4)), powerLimit: 450, clock: Math.round(2700 + w(60, 0.6)), memClock: 10501, fan: Math.round(48 + w(4, 0.1)) };
    s.sensors = { source: "demo", fans: [{ label: "CPU", rpm: 1240 }, { label: "Pompe AIO", rpm: 2800 }, { label: "Boîtier 1", rpm: 980 }], others: [{ sensor: "NVMe", label: "Drive Temperature", value: 44 }, { sensor: "Carte mère", label: "System", value: 38 }], count: 42 };
    s.procs = [{ n: "StarCitizen", pid: 1, mem: Math.round(17200 + w(300, 0.02)) }, { n: "Spotify", pid: 2, mem: 310 }, { n: "Discord", pid: 3, mem: 410 }];
    this.procs = s.procs;
    return s;
  }

  pace() {
    const want = this.procs.some((p) => p.n === "StarCitizen") ? 2000 : 1000;
    if (want === this.rate || this.stopped) return;
    this.rate = want;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.sample(), want);
    this.dis(want);
  }

  snapshot() { return { last: this.last || null, history: this.history }; }
  running(name) { return this.procs.some((p) => p.n.toLowerCase() === String(name).toLowerCase()); }

  stop() {
    this.stopped = true;
    clearInterval(this.timer);
    if (this.proc) { try { this.proc.stdin.end(); } catch {} this.proc.kill(); }
  }
}

module.exports = { PerfMonitor, pickSensors };
