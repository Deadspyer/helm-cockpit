// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les scènes de l'écran de veille (core/veille.js) : des images en plans séparés, des captures prises en jeu
// par Deadspyer, et des lumières qui bougent. La carte graphique fait tout. Aucun son.
import { creeOeil } from "./iris-oeil.js";
export const VEILLE = (() => {
  const W = 1920, H = 720, R = Math.random;
  let hote = null, scene = null, tour = 0, boucle = 0, image = null, apres = null, voit = null, gele = false, menage = [];
  const img = (n) => `images/veille/${n}.webp`;
  const N = (cls, st = "", html = "") => { const d = document.createElement("div"); d.className = cls; d.style.cssText = st; d.innerHTML = html; return d; };
  const joue = (el, k, o) => el.animate(k, { fill: "forwards", easing: "ease-in-out", ...(typeof o === "number" ? { duration: o } : o) });

  // Les attentes d'une scène : elles s'arrêtent quand l'image se fige, et reprennent où elles en étaient
  const minuteurs = new Set();
  const arme = (m) => { m.t0 = performance.now(); m.id = setTimeout(() => { minuteurs.delete(m); m.fn(); }, m.reste); };
  const plusTard = (ms, fn) => { const m = { reste: ms, fn }; minuteurs.add(m); if (!gele) arme(m); };

  // ---------------------------------------------------------------- les outils d'une scène
  function outils(moi) {
    const fini = () => moi !== tour, s = { fx: null, d: 24000 };
    s.attends = (ms) => new Promise((ok, non) => plusTard(ms, () => (fini() ? non("coupé") : ok())));
    // Un plan : plus il est près (z), plus la caméra le fait glisser
    s.plan = (z, dx = 0) => { const p = N("vs-plan"); scene.insertBefore(p, scene.querySelector(".vs-bord")); joue(p, [{ transform: `translateX(${-dx * z}px) scale(${1.03 + z * 0.01})` }, { transform: `translateX(${dx * z}px) scale(${1.03 + z * 0.075})` }], { duration: s.d + 3000, easing: "linear" }); return p; };
    s.pose = (p, nom, [x, y, w, h] = [0, 0, W, H]) => { const i = new Image(); i.src = img(nom); i.alt = ""; i.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; p.append(i); return i; };
    s.lueur = (p, x, y, d, c, k = [0.25, 1], ms = 1600) => { const l = N("vs-lueur", `left:${x}px;top:${y}px;width:${d}px;height:${d}px;background:radial-gradient(circle, ${c}, transparent 68%)`); p.append(l); if (k) l.animate({ opacity: k }, { duration: ms, iterations: Infinity, direction: "alternate", easing: "ease-in-out", delay: -R() * ms }); return l; };
    s.fumee = (p, x, y, n, c, o = 0.5, haut = 420, ms = 9000) => { for (let i = 0; i < n; i++) { const d = 190 + R() * 130, f = N("vs-fume", `left:${x}px;top:${y}px;width:${d}px;height:${d}px;background:radial-gradient(circle, ${c}, transparent 66%)`), v = (R() - 0.5) * 150; p.append(f); f.animate([{ transform: "translate(0, 0) scale(0.5)", opacity: 0 }, { opacity: o, offset: 0.25 }, { transform: `translate(${v}px, ${-haut}px) scale(2)`, opacity: 0 }], { duration: ms, iterations: Infinity, delay: -(i / n) * ms }); } };
    s.voile = (fond) => { const v = N("vs-voile", `background:${fond}`); scene.insertBefore(v, scene.querySelector(".vs-dit")); return v; };
    s.dit = async (qui, quoi, ms, c = "#ffb54a") => { const d = scene.querySelector(".vs-dit"); d.style.setProperty("--vs-c", c); d.innerHTML = "<b></b><span></span>"; d.children[0].textContent = qui; d.children[1].textContent = quoi; joue(d, [{ opacity: 0, transform: "translateX(-14px)" }, { opacity: 1, transform: "none" }], 450); await s.attends(ms); joue(d, [{ opacity: 1 }, { opacity: 0 }], 450); await s.attends(500); };
    // On secoue les plans, qui débordent du cadre : aucun bord noir ne se voit
    s.secoue = (k = 8, ms = 600) => scene.querySelectorAll(".vs-plan").forEach((p) => p.animate(Array.from({ length: 13 }, (_, i) => ({ translate: i === 12 ? "0 0" : `${(i % 2 ? k : -k) * (1 - i / 12)}px ${((i % 3) - 1) * k * 0.35 * (1 - i / 12)}px` })), ms));
    s.respire = (el, y = 3, ms = 3600) => el.animate({ translate: ["0 0", `0 ${y}px`] }, { duration: ms, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    return s;
  }
  // Des grains (étincelles, poussière) : une petite réserve réutilisée, jamais plus de n
  function grains(n, nait, trait) { const g = []; return { g, seme(k) { for (let i = 0; i < k && g.length < n; i++) g.push(nait()); }, peins(c, dt) { for (let i = g.length - 1; i >= 0; i--) { const p = g[i]; p.v -= dt; if (p.v <= 0) { g.splice(i, 1); continue; } p.x += p.dx * dt; p.y += p.dy * dt; p.dy += (p.g || 0) * dt; trait(c, p); } } }; }
  const poussiere = (n, c, dx = -14) => { const g = Array.from({ length: n }, () => ({ x: R() * W, y: R() * H, r: 0.8 + R() * 2.2, a: 0.1 + R() * 0.4, p: R() * 6 })); return (x, t, dt) => { x.fillStyle = c; for (const p of g) { p.x += dx * p.r * dt; p.y += Math.sin(t + p.p) * 5 * dt; if (p.x < -5) p.x = W + 5; if (p.x > W + 5) p.x = -5; x.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(t * 1.3 + p.p)); x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.3); x.fill(); } x.globalAlpha = 1; }; };
  const etincelles = (x, y, n = 70) => grains(n, () => ({ x: x + (R() - 0.5) * 14, y, dx: (R() - 0.35) * 260, dy: -90 - R() * 260, g: 560, v: 0.4 + R() * 0.8 }), (c, p) => { c.strokeStyle = p.v > 0.5 ? "#ffe6a6" : "#ff9a3c"; c.globalAlpha = Math.min(1, p.v * 2); c.lineWidth = 2.4; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.dx * 0.03, p.y - p.dy * 0.03); c.stroke(); c.globalAlpha = 1; });
  const OR = "#ffb54a", BLEU = "#59d8ff", ROUGE = "#ff7a62", GRIS = "#b9c7d1";

  // Les diapos : des captures prises en jeu par Deadspyer, et ce qu'Iris en dit
  const DIAPOS = [["7", "Là, on cherchait une place à l'ombre."], ["84", "La tour avait dit : « patientez ». C'était un mardi."], ["85", "Là, on était en retard."], ["87", "Là, on était très, très en retard."], ["89", "On avait raté la sortie. Jolie, la mauvaise route."], ["34", "Là, le caillou allait encore bien."], ["31", "Il ne sourit jamais sur les photos."], ["77", "Camouflage neige. Dans l'espace."], ["28", "Vue sur mer. Enfin, c'était marqué."], ["6", "Là, on a raté la navette. Exprès."], ["13", "Là, on a doublé. Par la droite."], ["10", "La photo d'avant. Il n'y a pas de photo d'après."], ["8", "Le spa. Je ne recommande pas."], ["11", "Mon meilleur profil."]];
  let sac = []; const pioche = (n) => { const l = []; while (l.length < n) { if (!sac.length) { sac = DIAPOS.filter((d) => !l.includes(d)); for (let i = sac.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [sac[i], sac[j]] = [sac[j], sac[i]]; } } l.push(sac.pop()); } return l; };

  // Les vues de « Regarde dehors », des captures de Deadspyer : [image, largeur, hauteur, départ, arrivée, famille, point visé].
  // Quatre par séance, au hasard, toutes montrées avant qu'une seule revienne, et jamais deux de la même famille à la suite.
  const VUES = [["forge", 3840, H, "translate(-1920px, 0)", "translate(0, 0)", "forge"], ["rose1", W, 804, "translate(0, -60px) scale(1.4)", "translate(0, -40px) scale(1)", "rose", "941px 402px"], ["orison", 3840, H, "translate(0, 0)", "translate(-1920px, 0)", "orison"], ["rose2", W, 804, "translate(0, -84px) scale(1)", "translate(0, -50px) scale(1.35)", "rose", "954px 490px"], ["planete", 3840, H, "translate(0, 0)", "translate(-1920px, 0)", "planete"],
    ["rose3", W, 804, "translate(0, -20px) scale(1.4)", "translate(0, -20px) scale(1)", "rose", "954px 378px"], ["neige", W, 1080, "translate(0, -360px)", "translate(0, 0)", "neige"], ["rose4", W, 804, "translate(0, 0) scale(1)", "translate(0, -10px) scale(1.35)", "rose", "989px 306px"], ["lever", 3840, H, "translate(0, 0)", "translate(-1920px, 0)", "lever"], ["rose5", W, 804, "translate(0, 0) scale(1.4)", "translate(0, 0) scale(1)", "rose", "929px 169px"]];
  let reste = [], famille = ""; const regarde = (deja) => { if (!reste.length) { reste = VUES.slice(); for (let i = reste.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [reste[i], reste[j]] = [reste[j], reste[i]]; } } /* une famille qui pèse plus de la moitié du reste passe d'abord, sinon elle finirait par se suivre */ const lourd = reste.find((v) => v[5] !== famille && reste.filter((x) => x[5] === v[5]).length * 2 > reste.length), va = (v) => v[5] !== famille && !deja.includes(v); let k = reste.findIndex((v) => va(v) && (!lourd || v[5] === lourd[5])); if (k < 0) k = reste.findIndex(va); if (k < 0) k = Math.max(0, reste.findIndex((v) => !deja.includes(v))); const v = reste.splice(k, 1)[0]; famille = v[5]; return v; };

  // ---------------------------------------------------------------- les scènes
  // jeu : des images du jeu s'y voient, donc « Made By The Community » dans le coin, comme CIG le demande.
  const SCENES = {
    oeil: { nom: "Iris te regarde", dit: "Son iris, en grand. Quand elle parle, il s'ouvre.", async joue(s) {
      // un ciel, des étoiles fixes, puis l'œil devant ; il regarde la phrase quand il y en a une, et se promène le reste du temps
      const oeil = creeOeil(860); if (!oeil) return; menage.push(() => oeil.jette());
      const f = s.plan(0.25, 14); f.append(N("", "inset:-40px;background:radial-gradient(ellipse 60% 90% at 63% 48%, #1b1230, #0a0913 58%, #04050a)"));
      const ciel = document.createElement("canvas"), k = ciel.getContext("2d"); ciel.width = W; ciel.height = H; for (let i = 0; i < 300; i++) { const g = R(); k.fillStyle = `rgba(205,216,255,${0.12 + g * 0.5})`; k.fillRect(R() * W, R() * H, 1 + g * 1.4, 1 + g * 1.4); } f.append(ciel);
      const p = s.plan(0.6, -16); oeil.c.style.cssText = "left:828px;top:-32px;right:auto;bottom:auto;width:764px;height:764px"; p.append(oeil.c);
      const grain = poussiere(46, "#d9ccff", -7); s.fx = (c, t, dt) => { grain(c, t, dt); oeil.image(t + 4, dt); };
      const dit = async (quoi, ms) => { oeil.regarde(-0.75, -0.5); await s.dit("IRIS", quoi, ms, "#f0abfc"); oeil.regarde(); };
      await s.attends(5200); await dit("Je garde un œil sur Helm.", 3000); await s.attends(4200); await dit("Je n'en ai qu'un. Il suffit.", 3000); await s.attends(6800); await dit("Repose-toi. Je ne cligne jamais.", 3200); await s.attends(5200);
    } },
    crash: { nom: "Victor a atterri", dit: "Victor Vrille est fier de lui. Numéro Quatre a l'extincteur.", async joue(s) {
      // le hangar vide, un grand choc, puis la même vue avec le vaisseau dedans : deux images entières, rien de découpé
      const f1 = s.plan(0.2, 6); s.pose(f1, "hangar"); const po = poussiere(50, "#c9d2d6", -4); s.fx = po;
      const appel = s.lueur(f1, 1757, 354, 260, "#ffb04a88", [0.2, 1], 420); s.lueur(f1, 362, 354, 220, "#ffb04a77", [0.2, 1], 420);
      await s.attends(1500); await s.dit("LA TOUR", "Hangar 3 dégagé. Descends doucement.", 2700, BLEU); await s.dit("VICTOR VRILLE", "Je fais ça tous les jours.", 2000); await s.attends(200);
      const coupe = s.voile("#05070a"), eclair = s.voile("radial-gradient(circle at 45% 60%, #fff3d6, #ff9a3c 26%, #3a1505 70%)"); s.secoue(8, 500); await s.attends(420); appel.remove();
      joue(eclair, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], 520); joue(coupe, [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], 460); s.secoue(24, 700); await s.attends(1100); f1.remove();
      const f = s.plan(0.3, 12); s.pose(f, "crash"); s.fumee(f, 1330, 330, 9, "#8b959e", 0.42, 300, 8200); s.fumee(f, 1240, 420, 6, "#5b646c", 0.4, 240, 7200); s.fumee(f, 640, 600, 5, "#7c868f", 0.26, 160, 9400);
      s.lueur(f, 690, 372, 300, "#ff7a2c88", [0.25, 0.9], 300); s.lueur(f, 757, 362, 90, "#ffd08acc", [0.1, 0.9], 190); s.lueur(f, 1757, 354, 200, "#ffb04a77", [0.2, 1], 420); s.pose(f, "crash-hommes"); // la fumée passe derrière eux
      const e = etincelles(1180, 420); let prochain = 0; s.fx = (c, t, dt) => { po(c, t, dt); if (t > prochain) { e.seme(5 + R() * 12); prochain = t + 0.2 + R() * 1.1; } e.peins(c, dt); };
      const boum = async (k) => { joue(eclair, [{ opacity: 0 }, { opacity: 0.55, offset: 0.08 }, { opacity: 0 }], 850); s.secoue(k, 700); e.seme(60); await s.attends(1300); };
      joue(coupe, [{ opacity: 1 }, { opacity: 0 }], 700); await s.attends(1900); await s.dit("VICTOR VRILLE", "Et voilà. En douceur.", 2700); await s.attends(300); await boum(9); await s.dit("NUMÉRO QUATRE", "…", 1900, GRIS); await s.dit("VICTOR VRILLE", "Ça, c'est d'origine.", 2400); await s.attends(400); await boum(13); await s.dit("VICTOR VRILLE", "On la refait ?", 2300); await s.attends(900);
    } },
    guichet: { nom: "Le guichet quatre", dit: "Fernand et Gaspard ont un ticket. Le guichet, lui, a tout son temps.", async joue(s) {
      // une seule image ; pendant la coupure, l'employé s'en va
      const f = s.plan(0.35, 12); s.pose(f, "guichet"); const vide = s.pose(f, "guichet-vide", [840, 260, 300, 240]); vide.style.opacity = 0;
      const la = [s.lueur(f, 987, 78, 330, "#ffe9b888", [0.6, 0.95], 2700), s.lueur(f, 993, 154, 190, "#ffe9b877", [0.55, 0.95], 1900)]; s.lueur(f, 1015, 330, 620, "#eaf6e633", [0.35, 0.9], 5200); s.lueur(f, 1782, 306, 130, "#59d8ff55", [0.3, 0.9], 1700); s.lueur(f, 1690, 380, 170, "#59d8ff22", [0.2, 0.9], 2300);
      s.fx = poussiere(60, "#f3efd8", -5); const noir = s.voile("radial-gradient(ellipse 46% 60% at 53% 42%, #0b0e0fd0, #06080aee 60%, #040506f6)");
      await s.attends(2600); await s.dit("HAUT-PARLEUR", "Ticket 13, guichet 4.", 2600, BLEU); await s.dit("FERNAND", "Gaspard ! C'est nous !", 2300); await s.attends(300);
      for (const l of la) l.style.visibility = "hidden"; joue(noir, [{ opacity: 0 }, { opacity: 0.8 }, { opacity: 0.15 }, { opacity: 1 }], 420); await s.attends(1300); vide.style.opacity = 1;
      joue(noir, [{ opacity: 1 }, { opacity: 0.3 }, { opacity: 0.85 }, { opacity: 0 }], 520); for (const l of la) l.style.visibility = ""; await s.attends(1500);
      await s.dit("HAUT-PARLEUR", "Le guichet 4 est en pause. Reprise l'an prochain.", 3400, BLEU); await s.attends(900); await s.dit("GASPARD", "On a bien fait de venir tôt.", 3000); await s.attends(900);
    } },
    mineur: { nom: "Le caillou de trop", dit: "Il connaît la règle : s'arrêter à temps. Il tape encore un coup.", async joue(s) {
      const f = s.plan(0.3, 12); s.pose(f, "asteroide"); const ve = s.pose(f, "veines"); ve.style.mixBlendMode = "screen"; ve.style.opacity = 0; const et = s.pose(f, "eteint"); et.style.opacity = 0; s.fumee(f, 560, 560, 3, "#4a5668", 0.28, 90, 12000);
      const p = s.plan(1.1, 14), m = s.pose(p, "mineur", [250, 258, 304, 463]); s.respire(m, 3, 2600); const po = poussiere(70, "#c8c4c0", -9), ec = grains(90, () => ({ x: 1215 + (R() - 0.5) * 240, y: 390 + (R() - 0.5) * 220, dx: (R() - 0.5) * 900, dy: (R() - 0.5) * 620, v: 1.2 + R() * 2.4, r: 2 + R() * 7 }), (c, q) => { c.fillStyle = q.r > 6 ? "#ff9c46" : "#37484a"; c.globalAlpha = Math.min(1, q.v); c.fillRect(q.x, q.y, q.r, q.r * 0.8); c.globalAlpha = 1; });
      s.fx = (c, t, dt) => { po(c, t, dt); ec.peins(c, dt); }; let b = null; const bat = (haut, ms) => { b?.cancel(); b = ve.animate({ opacity: [haut * 0.25, haut] }, { duration: ms, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }); };
      bat(0.35, 1400); await s.attends(2400); await s.dit("ORDINATEUR DE BORD", "Charge 78 %. Zone verte.", 2600, "#6fe3a4"); bat(0.65, 700); await s.dit("LE MINEUR", "Encore un petit coup.", 2600); bat(0.9, 320); s.secoue(3, 900); await s.dit("ORDINATEUR DE BORD", "Charge 96 %. Recule.", 2400, ROUGE); bat(1, 130); s.secoue(6, 1000); await s.dit("LE MINEUR", "Un tout petit.", 1900);
      const fl = s.voile("radial-gradient(circle at 63% 54%, #fff, #ffd79a 34%, #ff8a3c55 70%, transparent)"); joue(fl, [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 0.85, offset: 0.2 }, { opacity: 0 }], 2600); s.secoue(20, 1300); ec.seme(90); b.cancel(); joue(ve, [{ opacity: 0.5 }, { opacity: 0 }], 2600); joue(et, [{ opacity: 0 }, { opacity: 1 }], { duration: 1500, delay: 700 });
      m.animate([{ transform: "none" }, { transform: "translate(-34px, 6px) rotate(-4deg)", offset: 0.1 }, { transform: "none" }], 2600); const no = s.voile("linear-gradient(#0a0f16aa, #0a0f1655)"); joue(no, [{ opacity: 0 }, { opacity: 1 }], 1800); s.fumee(f, 1215, 440, 5, "#6a727e", 0.4, 260, 7000); await s.attends(3000);
      await s.dit("LE MINEUR", "Bon. Il était fragile.", 3000); await s.attends(1000);
    } },
    agent: { nom: "Tu n'as rien vu", dit: "Le Bureau de la Tranquillité vérifie que tout est tranquille.", jeu: 1, async joue(s) {
      const f = s.plan(0.35, 10); s.pose(f, "ville"); s.lueur(f, 950, 265, 600, "#4fe0e855", [0.3, 0.8], 5200); for (const [x, y, d, c, ms] of [[805, 494, 60, "#ffb866", 2700], [676, 606, 44, "#ff9a4c", 1900], [350, 288, 40, "#fff1d0", 1500], [1052, 262, 150, "#ffb04a55", 3900], [1180, 360, 22, "#ff5a3c", 900], [1574, 418, 20, "#ff5a3c", 1100]]) s.lueur(f, x, y, d, c, [0.35, 0.95], ms);
      const p = s.plan(0.6, 12); p.append(N("", "left:1726px;top:98px;width:9px;height:660px;background:linear-gradient(90deg, #03070a, #1b3039, #03070a)"), N("", "left:1588px;top:92px;width:147px;height:8px;background:#050b0f")); const la = N("", "left:0;top:0;width:0;height:0"); p.append(la); la.append(N("", "position:absolute;left:1582px;top:100px;width:92px;height:5px;border-radius:2px;background:#ffe9c4"), N("", "position:absolute;left:1450px;top:104px;width:360px;height:640px;background:linear-gradient(#ffcf8a3a, #ffb04a12 60%, transparent);clip-path:polygon(38% 0, 62% 0, 100% 100%, 0 100%);filter:blur(6px)")); s.lueur(la, 1628, 104, 360, "#ffb04aaa", [0.55, 0.8], 2200).style.position = "absolute"; const a = s.pose(p, "agent", [1542, 205, 172, 515]); s.respire(a, 1.5, 3400);
      const g = Array.from({ length: 150 }, () => ({ x: R() * 2100, y: R() * H, l: 16 + R() * 30, v: 900 + R() * 700, a: 0.08 + R() * 0.22 })); s.fx = (c, t, dt) => { c.strokeStyle = "#bfeaf2"; c.lineWidth = 1.6; for (const q of g) { q.y += q.v * dt; q.x -= q.v * 0.13 * dt; if (q.y > H) { q.y = -40; q.x = R() * 2100; } c.globalAlpha = q.a; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + q.l * 0.13, q.y - q.l); c.stroke(); } c.globalAlpha = 1; };
      const nuit = s.voile("radial-gradient(circle at 84% 15%, #02080b 6%, #02080bdd 26%, #02080b99 60%, #02080baa)"), coupe = async (ms, dedans) => { joue(nuit, [{ opacity: 0 }, { opacity: 0.9 }, { opacity: 0.2 }, { opacity: 1 }], 420); la.style.visibility = "hidden"; await s.attends(ms); dedans(); joue(nuit, [{ opacity: 1 }, { opacity: 0.3 }, { opacity: 0.8 }, { opacity: 0 }], 420); la.style.visibility = ""; await s.attends(700); };
      await s.attends(3200); await s.dit("BUREAU DE LA TRANQUILLITÉ", "Il ne se passe rien ici.", 3000, BLEU); await s.attends(700); await coupe(1300, () => { a.style.visibility = "hidden"; }); await s.attends(1200); await s.dit("BUREAU DE LA TRANQUILLITÉ", "Et il n'y a jamais eu personne.", 3000, BLEU); await s.attends(900);
      await coupe(1500, () => { a.style.visibility = ""; a.style.transformOrigin = "50% 0"; a.style.transform = "translate(-300px, -30px) scale(2.2)"; }); await s.attends(500); await s.dit("BUREAU DE LA TRANQUILLITÉ", "Bonne soirée.", 2400, BLEU); await coupe(900, () => { a.style.visibility = "hidden"; }); await s.attends(900);
    } },
    iris: { nom: "Iris garde le vaisseau", dit: "Personne à bord. Elle a compté les étoiles.", jeu: 1, async joue(s) {
      // le poste de pilotage, vide ; par la verrière, une capture de Deadspyer qui bouge moins que lui
      const loin = s.plan(0.1, 5); const vs = s.pose(loin, "station-vue", [-80, 70, 2080, 440]); vs.style.maxWidth = "none"; joue(vs, [{ transform: "translate(24px, 6px)" }, { transform: "translate(-50px, -4px)" }], { duration: 34000, easing: "linear" }); const f = s.plan(0.35, 8); s.pose(f, "cockpit"); s.lueur(f, 602, 606, 210, "#6fe6ff66", [0.4, 0.8], 3100); s.lueur(f, 1258, 602, 210, "#6fe6ff66", [0.4, 0.8], 2700); s.lueur(f, 1640, 470, 620, "#bfeef533", [0.5, 0.9], 6100);
      const p = s.plan(0.8, 14), h = N("", "left:90px;top:84px;width:560px;height:485px;opacity:0"); p.append(h); const T = {}; for (const n of ["ok", "think", "laugh", "sideeye"]) { T[n] = s.pose(h, "iris-" + n, [0, 0, 560, 485]); T[n].style.position = "absolute"; T[n].style.opacity = 0; }
      const co = N("", "left:90px;top:458px;width:560px;height:190px;background:linear-gradient(#59d8ff00, #59d8ff33);clip-path:polygon(4% 0, 96% 0, 58% 100%, 42% 100%);opacity:0"); p.append(co); const ba = s.lueur(p, 370, 650, 420, "#7fe9ffcc", [0.6, 0.9], 1300); ba.style.height = "70px";
      h.animate({ filter: ["brightness(1)", "brightness(1.18)"] }, { duration: 110, iterations: Infinity, direction: "alternate" }); s.respire(h, 5, 3900); let ici = null; const mine = (n) => { if (ici) joue(T[ici], [{ opacity: 1 }, { opacity: 0 }], 260); joue(T[n], [{ opacity: 0 }, { opacity: 1 }], 260); ici = n; h.animate([{ transform: "none" }, { transform: "translateX(9px) skewX(-3deg)" }, { transform: "translateX(-5px)" }, { transform: "none" }], 230); };
      s.fx = poussiere(30, "#a9cdf2", -4); await s.attends(1600); mine("ok"); joue(h, [{ opacity: 0 }, { opacity: 0.8 }, { opacity: 0.1 }, { opacity: 1 }], 650); joue(co, [{ opacity: 0 }, { opacity: 1 }], 650); await s.attends(1400);
      await s.dit("IRIS", "Tout est calme. Je garde le vaisseau.", 3400, BLEU); mine("think"); await s.attends(900); await s.dit("IRIS", "J'ai compté les étoiles. Deux fois.", 3300, BLEU); mine("sideeye"); await s.attends(900); await s.dit("IRIS", "Il en manque une.", 2700, BLEU); await s.attends(500); mine("laugh"); await s.dit("IRIS", "Non, je plaisante.", 2300, BLEU); joue(h, [{ opacity: 1 }, { opacity: 0.2 }, { opacity: 0.8 }, { opacity: 0 }], 600); joue(co, [{ opacity: 1 }, { opacity: 0 }], 600); await s.attends(1100);
    } },
    studio: { nom: "Fréquence Orbite, la nuit", dit: "L'émission de 3 h du matin. Ils sont deux à écouter.", jeu: 1, async joue(s) {
      // par la vitre, un voyage quantique : la lueur est derrière elle, les traits filent vers la gauche
      const ciel = s.plan(0.15, 4), XQ = 830, YQ = 240, BLX = 180, BLY = -6; ciel.append(N("", "left:0;top:0;width:1100px;height:560px;background:#0b0e1c")); s.pose(ciel, "quant", [XQ - 1434, YQ - 402, W, H]); ciel.append(N("", `left:0;top:0;width:1100px;height:560px;background:radial-gradient(ellipse 760px 420px at ${XQ}px ${YQ}px, transparent 12%, #0a0d1caa 52%, #06080fee 100%)`)); s.lueur(ciel, XQ, YQ, 620, "#8f82ff66", [0.55, 1], 1900); s.lueur(ciel, XQ, YQ, 300, "#e9e4ffcc", [0.7, 1], 260);
      const vq = document.createElement("canvas"); vq.width = 850; vq.height = 560; vq.style.cssText = `inset:auto;left:${BLX}px;top:${BLY}px;width:850px;height:560px`; ciel.append(vq); const vc = vq.getContext("2d"), tq = Array.from({ length: 170 }, () => ({ a: R() * 6.283, r: 30 + R() * 700, v: 0.5 + R() * 1.1, w: 1 + R() ** 2 * 2.6, c: R() < 0.3 ? "#d3c2ff" : "#bfe0ff" }));
      const file = (dt) => { vc.clearRect(0, 0, 850, 560); for (const e of tq) { e.r += (50 + e.r) * e.v * dt * 1.1; if (e.r > 820) { e.r = 22 + R() * 50; e.a = R() * 6.283; } const x = Math.cos(e.a), y = Math.sin(e.a), l = e.r * 0.34 + 2, x0 = XQ - BLX, y0 = YQ - BLY; vc.globalAlpha = Math.min(0.9, e.r / 420); vc.strokeStyle = e.c; vc.lineWidth = e.w; vc.beginPath(); vc.moveTo(x0 + x * e.r, y0 + y * e.r); vc.lineTo(x0 + x * (e.r + l), y0 + y * (e.r + l)); vc.stroke(); } vc.globalAlpha = 1; };
      const f = s.plan(0.55, 14); s.pose(f, "studio"); s.lueur(f, 1403, 197, 260, "#ffc06a55", [0.5, 0.85], 2900); s.lueur(f, 1683, 177, 320, "#ffc06a55", [0.5, 0.85], 3700); s.lueur(f, 1340, 20, 300, "#ffa64a44", [0.5, 0.8], 3300); s.lueur(f, 520, 60, 700, "#ffcf8a22", [0.3, 0.8], 5600); s.lueur(f, 1510, 385, 330, "#3fd6ee33", [0.5, 0.9], 1900);
      const ec = document.createElement("canvas"); ec.width = 174; ec.height = 172; ec.style.cssText = "position:absolute;left:1424px;top:295px;width:174px;height:172px;transform:skewY(2deg)"; f.append(ec); const oc = ec.getContext("2d");
      const feu = (x, y, c, ms) => s.lueur(f, x, y, 26, c, [0, 1], ms); feu(1433, 544, "#ff5a3c", 600);
      let parle = 0, niv = 0; const po = poussiere(34, "#ffdcae", -4);
      s.fx = (c, t, dt) => { file(dt); po(c, t, dt); niv += ((parle ? 0.35 + 0.65 * Math.abs(Math.sin(t * 5.1) * Math.sin(t * 2.3 + 1)) : 0.05) - niv) * Math.min(1, dt * 12); oc.clearRect(0, 0, 174, 172); oc.strokeStyle = "#6fe3f2"; oc.lineWidth = 2; oc.shadowColor = "#29c4dd"; oc.shadowBlur = 6; oc.beginPath(); for (let i = 0; i <= 52; i++) { const x = 9 + i * 3, e = Math.sin((i / 52) * Math.PI), h = Math.max(0.8, e * niv * 76 * Math.abs(Math.sin(i * 1.7 + t * 9) * Math.cos(i * 0.6 - t * 6))); oc.moveTo(x, 86 - h); oc.lineTo(x, 86 + h); } oc.stroke(); };
      const dit = async (q, ms) => { parle = 1; const d = s.dit("FRÉQUENCE ORBITE", q, ms); await s.attends(ms - 500); parle = 0; await d; await s.attends(700); };
      await s.attends(2600); await dit("Il est 3 heures du matin à bord.", 3000); await dit("Vous êtes deux à nous écouter.", 3000); await dit("Bonsoir à tous les deux.", 2800); await dit("Fréquence Orbite, la radio qui tourne en rond.", 3600); await s.attends(900);
    } },
    zone: { nom: "Trop vite, trop près", dit: "La tour demande de ralentir. Quelqu'un n'a pas entendu.", jeu: 1, async joue(s) {
      const f = s.plan(0.3, 16); s.pose(f, "zone"); s.lueur(f, 1268, 241, 900, "#ffd07a66", [0.4, 0.85], 5200); for (const [x, y, c, ms] of [[497, 370, "#59d8ff", 1500], [1271, 368, "#59d8ff", 1500], [690, 346, "#59d8ff", 1100], [1106, 347, "#59d8ff", 1100], [788, 358, "#ffe2a6", 1700], [978, 358, "#ffe2a6", 1700], [775, 467, "#ff5a3c", 800], [1020, 467, "#ff5a3c", 800], [885, 510, "#ff5a3c", 1200], [221, 98, "#ff5a3c", 900], [1576, 184, "#ff5a3c", 1400]]) s.lueur(f, x, y, 28, c, [0, 1], ms);
      // au loin, des silhouettes à contre-jour, trop petites pour qu'on les reconnaisse
      const NEF = ["M0 8 L16 5 L34 3 L50 6 L70 9 L50 12 L20 13 L8 11 Z M20 5 L24 0 L31 4 Z", "M0 6 L5 3 L42 4 L46 0 L55 0 L59 5 L70 8 L58 13 L9 13 L4 10 Z", "M0 7 L30 5 L70 8 L30 11 Z"], nef = (k, l, c = "#8f5a49") => { const d = N("", `position:absolute;left:0;top:0;width:${l}px`, `<svg viewBox="0 0 70 14" style="display:block;width:100%;filter:blur(.5px)"><path d="${NEF[k]}" fill="${c}"/></svg>`); f.append(d); return d; };
      const loin = (k, l, x0, y0, x1, y1, ms, de) => { const d = nef(k, l); if (x1 < x0) d.firstChild.style.scale = "-1 1"; d.style.opacity = 0.8; d.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${x1}px, ${y1}px)` }], { duration: ms, iterations: Infinity, delay: -de }); };
      loin(1, 46, 2000, 176, -120, 226, 64000, 21000); loin(0, 30, -80, 262, 2000, 214, 71000, 38000); for (const [x, y] of [[0, 0], [34, 9], [31, -8]]) loin(2, 17, -90 + x, 118 + y, 2010 + x, 74 + y, 58000, 9000);
      const n1 = s.plan(0.9, 30), n2 = s.plan(1.2, -26); for (let i = 0; i < 6; i++) for (const [p, y, o] of [[n1, 660, 0.5], [n2, 720, 0.6]]) p.append(N("vs-fume", `left:${i * 380 + R() * 160}px;top:${y + R() * 40}px;width:${620 + R() * 260}px;height:${150 + R() * 70}px;opacity:${o};background:radial-gradient(ellipse, #e0957a, #a8685a77 45%, transparent 70%)`));
      await s.attends(2800); await s.dit("LA TOUR", "Vaisseau en approche, ralentissez.", 2900, BLEU); await s.dit("LE PILOTE", "Lequel ?", 1700); await s.attends(200);
      // lui : un point qui grossit à peine, et sa traînée au ras de la plateforme
      const v = N("", "position:absolute;left:0;top:0;width:0;height:0", '<div style="position:absolute;right:0;top:-2px;width:900px;height:4px;border-radius:3px;background:linear-gradient(90deg, #fff0, #ffe3b066 40%, #fff6e2)"></div><div style="position:absolute;right:-6px;top:-13px;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle, #fff, #ffd79acc 40%, transparent 70%)"></div>'), tr = nef(2, 34, "#4a2a26"); f.append(v); tr.style.top = "-4px"; v.append(tr);
      const va = joue(v, [{ transform: "translate(-60px, 372px) rotate(-3deg) scale(0.5)" }, { transform: "translate(1000px, 322px) rotate(-3deg) scale(1)", offset: 0.5 }, { transform: "translate(2900px, 226px) rotate(-3deg) scale(1.5)" }], { duration: 1150, easing: "linear" }); plusTard(520, () => { if (v.isConnected) s.secoue(16, 1300); }); await s.attends(1900); va.cancel(); v.remove();
      await s.dit("LA TOUR", "Celui-là.", 2300, BLEU); await s.attends(800); await s.dit("LE PILOTE", "Ah. J'étais en limite basse.", 2900); await s.attends(1000);
    } },
    diapo: { nom: "La soirée diapo", dit: "Iris a trié les photos. Elle en a gardé quatre cents.", jeu: 1, async joue(s) {
      // un vieux projecteur : la diapo tombe, la mise au point se fait, puis la suivante la chasse
      const f = s.plan(0), pile = pioche(6), lampe = N("", "position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%, #ffe9b812 35%, #0d090466 100%)"); f.append(lampe);
      lampe.animate({ opacity: [0.75, 1] }, { duration: 170, iterations: Infinity, direction: "alternate" }); s.fx = poussiere(46, "#fff1cf", -5);
      const range = (i) => { const d = N("", "position:absolute;inset:0;overflow:hidden;transform:translateY(-105%)"), p = s.pose(d, "dia-" + pile[i][0]), k = i % 2 ? 1 : -1; p.style.position = "absolute"; f.insertBefore(d, lampe); p.decode?.().catch(() => {}); d.zoome = () => joue(p, [{ transform: `scale(1.02) translateX(${k * 14}px)` }, { transform: `scale(1.1) translateX(${-k * 30}px)` }], { duration: 8000, easing: "linear" }); return d; };
      const chasse = async (d) => { joue(d, [{ transform: "none" }, { transform: "translateY(-105%)" }], { duration: 170, easing: "ease-in" }); await s.attends(260); };
      const montre = (d) => { d.zoome(); joue(d, [{ transform: "translateY(-105%)" }, { transform: "translateY(1.6%)", offset: 0.75 }, { transform: "none" }], { duration: 260, easing: "ease-out" }); d.animate({ filter: ["blur(9px) brightness(1.3)", "blur(7px) brightness(1.1)", "blur(0px) brightness(1)"] }, { duration: 900, easing: "ease-in-out" }); };
      // la première attend déjà à l'écran quand Iris prend la parole ; la dernière arrive sans un mot, il en reste trop
      let d = range(0), suit = range(1); await s.attends(500); montre(d); await s.attends(1000); await s.dit("IRIS", "Soirée diapo. J'ai trié les photos.", 2900, BLEU); await s.attends(200); await s.dit("IRIS", pile[0][1], 3100, BLEU); await s.attends(350);
      for (let i = 1; i < pile.length; i++) { await chasse(d); d.remove(); d = suit; suit = i + 1 < pile.length ? range(i + 1) : null; montre(d); await s.attends(1150); if (suit) { await s.dit("IRIS", pile[i][1], 3100, BLEU); await s.attends(350); } }
      await s.dit("IRIS", "Il en reste trois cent quatre-vingt-quinze.", 3000, BLEU); await s.attends(500);
    } },
    pirates: { nom: "Des pirates bien élevés", dit: "Ceci est une attaque. Si ça ne vous dérange pas.", jeu: 1, async joue(s) {
      const f = s.plan(0.15, 8); s.pose(f, "nebul"); s.lueur(f, 635, 268, 200, "#fff6e0aa", [0.5, 0.9], 3100); s.lueur(f, 400, 560, 900, "#7fd8d033", [0.3, 0.9], 5600); s.lueur(f, 926, 22, 50, "#ff5a3c", [0.1, 1], 1100); s.fumee(f, 300, 640, 4, "#3f6f6c", 0.22, 120, 15000); s.fx = poussiere(60, "#bfe0d8", -8);
      const vx = (z, dx, nom, [x, y, l, h], ms) => { const p = s.plan(z, dx), d = N("", `left:${x}px;top:${y}px;width:${l}px;height:${h}px`); p.append(d); s.pose(d, nom, [0, 0, l, h]).style.position = "absolute"; s.respire(d, 6, ms); return d; }, feu = (d, x, y, ms) => { const l = s.lueur(d, x, y, 44, "#ff3b2a", [0.1, 1], ms); l.style.position = "absolute"; return l; };
      const a = vx(0.4, 10, "vx-pirate-a", [543, 297, 267, 149], 3300), b = vx(0.6, -12, "vx-pirate-b", [831, 341, 282, 198], 2900), c = vx(0.95, 18, "vx-pirate-c", [1290, 380, 498, 334], 3700), feux = [feu(a, 22, 128, 700), feu(c, 8, 80, 700), feu(c, 480, 205, 900)];
      // le verrouillage de la cible : quatre coins rouges, qui passent au vert quand tout le monde est d'accord
      const cible = N("", "position:absolute;inset:-34px -40px;--k:#ff5a3c;background:linear-gradient(var(--k) 0 0) 0 0/46px 4px,linear-gradient(var(--k) 0 0) 0 0/4px 46px,linear-gradient(var(--k) 0 0) 100% 0/46px 4px,linear-gradient(var(--k) 0 0) 100% 0/4px 46px,linear-gradient(var(--k) 0 0) 0 100%/46px 4px,linear-gradient(var(--k) 0 0) 0 100%/4px 46px,linear-gradient(var(--k) 0 0) 100% 100%/46px 4px,linear-gradient(var(--k) 0 0) 100% 100%/4px 46px;background-repeat:no-repeat;opacity:0"); b.append(cible);
      await s.attends(1500); joue(cible, [{ opacity: 0, scale: "1.7" }, { opacity: 1, scale: "1" }], { duration: 420, easing: "ease-out" }); const cli = cible.animate({ opacity: [1, 0.35] }, { duration: 420, delay: 430, iterations: Infinity, direction: "alternate" }); await s.dit("LE PIRATE", "Ceci est une attaque. Donnez votre cargaison.", 3300, ROUGE); await s.dit("LE TRANSPORTEUR", "J'ai que des pommes.", 2400); await s.attends(1000);
      await s.dit("LE PIRATE", "Quel genre de pommes ?", 2300, ROUGE); await s.dit("LE TRANSPORTEUR", "Des rouges.", 1800); await s.attends(700); await s.dit("LE PIRATE", "On vous en prend deux.", 2300, ROUGE); cli.cancel(); cible.style.setProperty("--k", "#7fe08a"); await s.dit("LE TRANSPORTEUR", "Prenez-en trois. C'est pour la route.", 3000); joue(cible, [{ opacity: 1, scale: "1" }, { opacity: 0, scale: "1.4" }], 600);
      await s.dit("LE PIRATE", "Merci. Bonne soirée.", 2300, ROUGE); feux.forEach((l) => { l.getAnimations().forEach((x) => x.cancel()); l.style.opacity = 0; }); joue(a, [{ transform: "none" }, { transform: "translate(-980px, 40px) scale(1.15)" }], { duration: 3800, easing: "ease-in" }); joue(c, [{ transform: "none" }, { transform: "translate(-460px, 560px) scale(1.6)" }], { duration: 3600, easing: "ease-in" }); await s.attends(3000); await s.dit("LE TRANSPORTEUR", "Ils sont bien, ici.", 2300); await s.attends(900);
    } },
    dehors: { nom: "Regarde dehors", dit: "Des vues du jeu, en grand. Sans un mot, ou presque.", jeu: 1, async joue(s) {
      // des captures plus grandes que la dalle, que la caméra parcourt d'un bout à l'autre
      const f = s.plan(0), vues = []; while (vues.length < 4) vues.push(regarde(vues)); const plans = vues.map(([nom, l, h, de, a, , vise]) => { const i = s.pose(f, "pano-" + nom, [0, 0, l, h]); i.style.opacity = 0; i.style.maxWidth = "none"; i.style.transformOrigin = vise || "0 0"; i.decode?.().catch(() => {}); return [i, de, a]; });
      const passe = async (k, avant) => { const [i, de, a] = plans[k]; f.append(i); joue(i, [{ transform: de }, { transform: a }], { duration: 18000, easing: "cubic-bezier(.35,.05,.65,.95)" }); joue(i, [{ opacity: 0 }, { opacity: 1 }], 1600); await s.attends(1700); if (avant) avant.remove(); return i; };
      let v = await passe(0); await s.dit("IRIS", "Rien ne presse. Regarde dehors.", 3200, BLEU); await s.attends(10900); v = await passe(1, v); await s.attends(14600); v = await passe(2, v); await s.attends(14600); v = await passe(3, v); await s.attends(12200); await s.dit("IRIS", "Voilà. Au travail.", 2600, BLEU); await s.attends(300);
    } },
  };

  // ---------------------------------------------------------------- la marche
  function arrete() { tour++; cancelAnimationFrame(boucle); image = null; gele = false; for (const f of menage.splice(0)) f(); for (const m of minuteurs) clearTimeout(m.id); minuteurs.clear(); if (scene) { const v = scene; scene = null; v.getAnimations({ subtree: true }).forEach((a) => a.cancel()); v.remove(); } }
  // Toute la largeur ; sur un écran moins allongé que la dalle, la scène est centrée en hauteur
  function taille() { if (hote && scene) { const k = hote.clientWidth / W, y = (hote.clientHeight - H * k) / 2; scene.style.transform = `translateY(${y}px) scale(${k})`; scene.style.setProperty("--vs-haut", Math.max(0, -y / k) + "px"); } } // --vs-haut : ce qu'un écran plus plat coupe en haut
  // Un autre jeu en plein écran : tout s'arrête sur place, puis repart
  function gel(v) {
    if (v === gele || !scene) return;
    gele = v;
    for (const m of minuteurs) if (v) { clearTimeout(m.id); m.reste = Math.max(0, m.reste - (performance.now() - m.t0)); } else arme(m);
    for (const a of scene.getAnimations({ subtree: true })) if (v ? a.playState === "running" : a.gel) { a.gel = v; if (v) a.pause(); else a.play(); }
    cancelAnimationFrame(boucle);
    if (!v && image) boucle = requestAnimationFrame(image);
  }
  async function lance(id) {
    arrete(); const moi = tour, sc = SCENES[id]; scene = N("vs"); scene.append(N("vs-bord"), N("vs-dit")); if (sc.jeu) scene.append(N("vs-mbc", "", "Made By The Community")); hote.append(scene); taille();
    const cv = document.createElement("canvas"); cv.width = W / 2; cv.height = H / 2; scene.insertBefore(cv, scene.querySelector(".vs-bord")); const c = cv.getContext("2d"); c.scale(0.5, 0.5);
    const s = outils(moi), t0 = performance.now(); let av = t0; const noir = s.voile("#000"); joue(noir, [{ opacity: 1 }, { opacity: 0 }], 1300);
    image = (t) => { if (moi !== tour) return; boucle = requestAnimationFrame(image); if (t - av < 30) return; const dt = Math.min(0.1, (t - av) / 1000); av = t; if (s.fx) { c.clearRect(0, 0, W, H); s.fx(c, (t - t0) / 1000, dt); } }; boucle = requestAnimationFrame(image);
    const joueuse = sc.joue(s); scene.insertBefore(cv, scene.querySelector(".vs-bord"));
    try { await joueuse; if (moi !== tour) return; joue(noir, [{ opacity: 0 }, { opacity: 1 }], 1100); scene.append(noir); await s.attends(1200); apres?.(id); } catch (e) { if (e !== "coupé") throw e; }
  }
  return { SCENES, monte(el, suite) { hote = el; apres = suite; voit?.disconnect(); voit = new ResizeObserver(taille); voit.observe(el); }, lance, arrete, gel };
})();
