// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Zone de lecture de l'écran du jeu, tracée à la souris sur l'écran du jeu ou au doigt sur une capture : signature radar (par défaut), panneau du rocher
// ({ kind: "rock" }) ou liste des travaux du terminal de raffinerie ({ kind: "refinery" }). Lecture locale (OCR de Windows).
import { setText, WEB } from "./util.js";
import { sheet, toast } from "./ui.js";
import { matchSignal, bonneSignature } from "../data/signals.js";

export async function zoneCal(opts = {}) {
  if (WEB) return toast("The reading area is drawn on the PC", ""); // elle montre une capture de son écran
  const kind = opts && opts.kind ? opts.kind : null, rf = kind === "refinery", rk = kind === "rock";
  let zone = null, start = null, dirty = false, frameBox = null, poste = null, tracee = false;
  const objet = rk ? "rock (SCAN RESULTS)" : "signature";
  const s = sheet({
    title: rf ? "Job list area (refinery terminal)" : "READING AREA · " + objet, ico: "target", size: "full", cls: "zonecal",
    body: (el) => { el.innerHTML = `<div class="zc-stage"><img alt=""><div class="zc-box"></div></div><div class="zc-info"><span class="zc-msg">Capturing the game screen…</span><img class="zc-prev" alt=""></div>`; },
    actions: [
      { label: "Draw with the mouse, on the game screen", icon: "target", kind: "", onTap: () => souris() },
      { label: "Test the reading", icon: "eye", kind: "ghost", onTap: () => run("test") },
      { label: "Save", icon: "check", kind: "primary", onTap: () => run("ok") },
    ],
  });
  const el = s.body, img = el.querySelector(".zc-stage img"), box = el.querySelector(".zc-box"), stage = el.querySelector(".zc-stage");
  const msg = (t) => setText(el.querySelector(".zc-msg"), t);
  // Le jeu ne met pas ses panneaux au même endroit aux commandes et en tourelle : le titre dit toujours laquelle des deux zones est
  // à l'écran, et la pastille si l'autre est déjà faite
  const pastille = document.createElement("span");
  if (!rf) s.el.querySelector(".sheet-head h2").after(pastille);
  function situe(r) {
    if (rf || !r.poste) return;
    poste = r.poste;
    const tourelle = poste === "tourelle", g = r.reglees || {}, faite = g[tourelle ? "cockpit" : "tourelle"], sienne = g[poste];
    s.setTitle(`${tourelle ? "TURRET" : "PILOT"} ZONE · ${objet}`);
    pastille.className = "pill zc-autre " + (faite ? "ok" : "warn");
    setText(pastille, `${tourelle ? "PILOT" : "TURRET"}: ${faite ? "ALREADY SET" : "NOT SET"}`);
    return tourelle && !sienne && faite ? "No zone for the turret yet: Helm reads the pilot's. " : "";
  }
  const normP = (e, clampIt) => {
    const r = img.getBoundingClientRect(), ar = img.naturalWidth / img.naturalHeight || 16 / 9;
    let w = r.width, h = r.width / ar;
    if (h > r.height) { h = r.height; w = h * ar; }
    const ox = r.left + (r.width - w) / 2, oy = r.top + (r.height - h) / 2;
    const x = (e.clientX - ox) / w, y = (e.clientY - oy) / h;
    if (!clampIt && (x < 0 || x > 1 || y < 0 || y > 1)) return null;
    frameBox = { ox: ox - stage.getBoundingClientRect().left, oy: oy - stage.getBoundingClientRect().top, w, h };
    return { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
  };
  const drawZone = () => {
    if (!zone) { box.style.display = "none"; return; }
    if (!frameBox) normP({ clientX: 0, clientY: 0 }, true);
    const f = frameBox;
    Object.assign(box.style, { display: "block", left: f.ox + zone.x * f.w + "px", top: f.oy + zone.y * f.h + "px", width: zone.w * f.w + "px", height: zone.h * f.h + "px" });
  };
  stage.addEventListener("pointerdown", (e) => { const p = normP(e); if (!p) return; start = p; try { stage.setPointerCapture(e.pointerId); } catch {} });
  stage.addEventListener("pointermove", (e) => {
    if (!start) return;
    const p = normP(e, true);
    zone = { x: Math.min(p.x, start.x), y: Math.min(p.y, start.y), w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) };
    dirty = true; drawZone();
  });
  // Zone tracée : enregistrée et lue tout de suite, pour voir ce que Helm voit
  stage.addEventListener("pointerup", () => { if (!start) return; start = null; if (dirty && zone.w >= 0.003 && zone.h >= 0.003) run("trace"); });
  // Le grand écran se fige, avec une loupe : bien plus précis que la capture réduite sur la dalle
  async function souris() {
    msg("Draw the rectangle with the mouse, on the game screen. Esc or right-click to quit.");
    const r = await window.helm.scan.souris(kind).catch((e) => ({ error: e.message }));
    if (!el.isConnected) return;
    if (!r || r.error || r.annule) return msg(r && r.error ? "Capture failed: " + r.error : "Canceled: the zone hasn't changed.");
    zone = r.zone; dirty = false; situe(r);
    // La photo du tracé remplace celle de l'ouverture : la zone se voit là où elle vient d'être tracée
    if (r.image) { img.onload = () => { frameBox = null; drawZone(); }; img.src = r.image; } else drawZone();
    run("trace");
  }
  let essai = 0;
  async function run(what) { const n = ++essai; try { await lance(what, (t) => { if (n === essai) msg(t); }); } catch (e) { if (n === essai) msg("Couldn't read: " + e.message); } }
  async function lance(what, msg) {
    if (!zone || zone.w < 0.003 || zone.h < 0.003) return msg(rf ? "Draw a rectangle around the job list first." : rk ? "Draw a rectangle around the rock panel first." : "Draw a rectangle around the number first.");
    if (dirty) { await window.helm.scan.setZone(zone, kind, poste); dirty = false; }
    if (what === "ok") { s.close(); toast("Reading zone saved", "ok"); return; }
    // Juste après un tracé : la zone est enregistrée, et c'est ce qui compte. Le nombre a souvent déjà quitté l'écran du jeu
    const pose = what === "trace" ? "Zone saved. " : "", attend = pose + (rf ? "Helm will read it at the terminal." : rk ? "Aim at a rock: Helm will read its panel." : "Scan something: Helm will read the next number.");
    msg(pose + "Reading…");
    if (rk || rf) {
      const t = await window.helm.scan.readText(kind);
      if (t.error) return msg(pose && t.error !== "nozone" ? attend : "Error: " + (t.error === "nozone" ? "zone not saved" : t.error));
      if (t.preview) el.querySelector(".zc-prev").src = t.preview;
      const lu = `“${(t.lines || []).join(" · ") || "nothing"}”`, k = t.rock;
      const p = t.lu || {}, inst = p.inst != null ? ", instability " + String(p.inst).replace(".", ".") : "";
      if (pose && (rf ? !(t.lines || []).length : !p.mass && p.res == null)) return msg(attend);
      const manque = !p.mass && p.res == null ? "Mass and resistance not found" : p.mass ? `Mass ${p.mass.toLocaleString("en-GB")} kg${inst}, resistance not found` : `Resistance ${p.res}%${inst}, mass not found`;
      return msg(pose + (rf ? `Read: ${lu}` : k ? `Read: mass ${k.mass.toLocaleString("en-GB")} kg · resistance ${k.res}%${k.inst != null ? " · instability " + String(k.inst).replace(".", ".") : ""}` : `${manque}. Read: ${lu}`));
    }
    const r = await window.helm.scan.test();
    if (r.error) return msg(pose ? attend : "Error: " + r.error);
    el.querySelector(".zc-prev").src = r.preview;
    const bon = bonneSignature(r.values), l = (bon != null ? [bon] : r.values).map((n) => ({ n, m: matchSignal(n) })), best = l.find((x) => x.m.length);
    if (pose && !best) return msg(attend);
    msg(pose + `Read: “${r.text || "nothing"}”` + (best ? ` → ${best.n} = ${best.m[0].name} ×${best.m[0].count}` : r.values.length ? ` → ${r.values.join(", ")} (no resource)` : ""));
  }
  const r = await window.helm.scan.snapshot(kind).catch((e) => ({ error: e.message }));
  if (r.error) return msg("Capture failed: " + r.error);
  zone = r.zone;
  const place = situe(r) || "";
  img.onload = () => { frameBox = null; drawZone(); msg(r.decalee ? place + "The game's field of view has changed since you last drew it: draw it again." : zone ? place + "In green, the current one. Draw it again if needed: Helm reads as soon as you lift your finger." : rf ? "Open the refinery terminal in the game, then draw a rectangle with your finger around the job list (names and time left)." : rk ? "Aim at a rock in the game, then draw a rectangle around the SCAN RESULTS panel, names and numbers included. Leave some room: it moves with your head." : "Draw a rectangle around the signature number. Leave some room: the icon doesn't get in the way, and the number moves with your head."); };
  img.src = r.image;
}
