// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Zone de lecture de l'écran du jeu, tracée à la souris sur l'écran du jeu ou au doigt sur une capture : signature radar (par défaut), panneau du rocher
// ({ kind: "rock" }) ou liste des travaux du terminal de raffinerie ({ kind: "refinery" }). Lecture locale (OCR de Windows).
import { setText, WEB } from "./util.js";
import { sheet, toast } from "./ui.js";
import { matchSignal, bonneSignature } from "../data/signals.js";

export async function zoneCal(opts = {}) {
  if (WEB) return toast("La zone de lecture se trace sur le PC", ""); // elle montre une capture de son écran
  const kind = opts && opts.kind ? opts.kind : null, rf = kind === "refinery", rk = kind === "rock";
  let zone = null, start = null, dirty = false, frameBox = null, poste = null, tracee = false;
  const objet = rk ? "rocher (SCAN RESULTS)" : "signature";
  const s = sheet({
    title: rf ? "Zone de la liste des travaux (terminal de raffinerie)" : "ZONE DE LECTURE · " + objet, ico: "target", size: "full", cls: "zonecal",
    body: (el) => { el.innerHTML = `<div class="zc-stage"><img alt=""><div class="zc-box"></div></div><div class="zc-info"><span class="zc-msg">Capture de l'écran du jeu…</span><img class="zc-prev" alt=""></div>`; },
    actions: [
      { label: "Tracer à la souris, sur l'écran du jeu", icon: "target", kind: "", onTap: () => souris() },
      { label: "Tester la lecture", icon: "eye", kind: "ghost", onTap: () => run("test") },
      { label: "Enregistrer", icon: "check", kind: "primary", onTap: () => run("ok") },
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
    s.setTitle(`ZONE ${tourelle ? "DE LA TOURELLE" : "DU PILOTE"} · ${objet}`);
    pastille.className = "pill zc-autre " + (faite ? "ok" : "warn");
    setText(pastille, `${tourelle ? "PILOTE" : "TOURELLE"} : ${faite ? "DÉJÀ RÉGLÉE" : "PAS RÉGLÉE"}`);
    return tourelle && !sienne && faite ? "Pas encore de zone pour la tourelle : Helm lit celle du pilote. " : "";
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
    msg("Trace le rectangle à la souris, sur l'écran du jeu. Échap ou clic droit pour quitter.");
    const r = await window.helm.scan.souris(kind).catch((e) => ({ error: e.message }));
    if (!el.isConnected) return;
    if (!r || r.error || r.annule) return msg(r && r.error ? "Capture impossible : " + r.error : "Annulé : la zone n'a pas changé.");
    zone = r.zone; dirty = false; situe(r);
    // La photo du tracé remplace celle de l'ouverture : la zone se voit là où elle vient d'être tracée
    if (r.image) { img.onload = () => { frameBox = null; drawZone(); }; img.src = r.image; } else drawZone();
    run("trace");
  }
  let essai = 0;
  async function run(what) { const n = ++essai; try { await lance(what, (t) => { if (n === essai) msg(t); }); } catch (e) { if (n === essai) msg("Lecture impossible : " + e.message); } }
  async function lance(what, msg) {
    if (!zone || zone.w < 0.003 || zone.h < 0.003) return msg(rf ? "Trace d'abord un rectangle autour de la liste des travaux." : rk ? "Trace d'abord un rectangle autour du panneau du rocher." : "Trace d'abord un rectangle autour du nombre.");
    if (dirty) { await window.helm.scan.setZone(zone, kind, poste); dirty = false; }
    if (what === "ok") { s.close(); toast("Zone de lecture enregistrée", "ok"); return; }
    // Juste après un tracé : la zone est enregistrée, et c'est ce qui compte. Le nombre a souvent déjà quitté l'écran du jeu
    const pose = what === "trace" ? "Zone enregistrée. " : "", attend = pose + (rf ? "Helm la lira devant le terminal." : rk ? "Vise un rocher : Helm lira son panneau." : "Scanne : Helm lira le prochain nombre.");
    msg(pose + "Lecture…");
    if (rk || rf) {
      const t = await window.helm.scan.readText(kind);
      if (t.error) return msg(pose && t.error !== "nozone" ? attend : "Erreur : " + (t.error === "nozone" ? "zone non enregistrée" : t.error));
      if (t.preview) el.querySelector(".zc-prev").src = t.preview;
      const lu = `« ${(t.lines || []).join(" · ") || "rien"} »`, k = t.rock;
      const p = t.lu || {}, inst = p.inst != null ? ", instabilité " + String(p.inst).replace(".", ",") : "";
      if (pose && (rf ? !(t.lines || []).length : !p.mass && p.res == null)) return msg(attend);
      const manque = !p.mass && p.res == null ? "Masse et résistance pas trouvées" : p.mass ? `Masse ${p.mass.toLocaleString("fr-FR")} kg${inst}, résistance pas trouvée` : `Résistance ${p.res} %${inst}, masse pas trouvée`;
      return msg(pose + (rf ? `Lu : ${lu}` : k ? `Lu : masse ${k.mass.toLocaleString("fr-FR")} kg · résistance ${k.res} %${k.inst != null ? " · instabilité " + String(k.inst).replace(".", ",") : ""}` : `${manque}. Lu : ${lu}`));
    }
    const r = await window.helm.scan.test();
    if (r.error) return msg(pose ? attend : "Erreur : " + r.error);
    el.querySelector(".zc-prev").src = r.preview;
    const bon = bonneSignature(r.values), l = (bon != null ? [bon] : r.values).map((n) => ({ n, m: matchSignal(n) })), best = l.find((x) => x.m.length);
    if (pose && !best) return msg(attend);
    msg(pose + `Lu : « ${r.text || "rien"} »` + (best ? ` → ${best.n} = ${best.m[0].name} ×${best.m[0].count}` : r.values.length ? ` → ${r.values.join(", ")} (aucune ressource)` : ""));
  }
  const r = await window.helm.scan.snapshot(kind).catch((e) => ({ error: e.message }));
  if (r.error) return msg("Capture impossible : " + r.error);
  zone = r.zone;
  const place = situe(r) || "";
  img.onload = () => { frameBox = null; drawZone(); msg(r.decalee ? place + "Le champ de vision du jeu a changé depuis le dernier tracé : retrace-la." : zone ? place + "En vert, l'actuelle. Trace-la à nouveau si besoin : Helm lit dès que tu lèves le doigt." : rf ? "Ouvre le terminal de raffinerie dans le jeu, puis trace au doigt un rectangle autour de la liste des travaux (noms et temps restants)." : rk ? "Vise un rocher dans le jeu, puis trace un rectangle autour du panneau SCAN RESULTS, noms et nombres compris. Prends large : il bouge avec ta tête." : "Trace un rectangle autour du nombre de la signature. Prends large : l'icône ne gêne pas, et le nombre bouge avec ta tête."); };
  img.src = r.image;
}
