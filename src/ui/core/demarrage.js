// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Écran de démarrage : le logo se trace, un scanner le révèle en hologramme, puis en vrai, avec son son.
// Un appui le passe. Il attend que Helm soit prêt, et ne se rejoue pas quand la page se recharge.
import T from "./logo-traits.js";
import { S } from "./store.js";
import { CONF } from "./confiance.js";
import { perdue } from "./absente.js";

const FIN = 3000, SORTIE = 3250, DUREE = 3700, PATIENCE = 8000;
const DOUX = "cubic-bezier(.16,1,.3,1)", TRAIT = "cubic-bezier(.5,0,.2,1)", BALAI = "cubic-bezier(.45,.05,.45,.95)";
const PAS = [[0, "Mise sous tension"], [0.28, "Chargement de l'interface"], [0.55, "Réveil d'Iris"], [0.72, "Connexion au jeu"], [0.86, "Mise à jour des données"], [1, "Prêt"]];
const tr = (l) => l.map((d) => `<path pathLength="1" d="${d}"/>`).join("");

let pret = false, frais = false, etape = "", sonner = null;
export const demarragePret = () => { pret = true; };
// Les données vérifiées au lancement (ajour.js) : ce qui est en train d'être repris, ou rien quand Helm peut s'ouvrir
export const demarrageDonnees = (texte = "") => { if (texte) etape = texte; else frais = true; };
// Les réglages arrivent après le début de l'animation : le son part alors là où en est l'image
export function sonDemarrage() { if (sonner) sonner(); }

export function demarrage({ seul = false } = {}) {
  const vu = sessionStorage.getItem("helm.boot");
  sessionStorage.setItem("helm.boot", "1");
  if (!seul && (vu || new URLSearchParams(location.search).get("boot") !== "1" || matchMedia("(prefers-reduced-motion: reduce)").matches)) return false;
  if (seul) pret = frais = true;
  const B = document.createElement("div");
  B.id = "boot";
  B.innerHTML = `<div class="bt"><div class="bt-halo"></div><div class="bt-cone"></div><div class="bt-logo">
    <div class="bt-trait"><svg viewBox="0 0 640 640"><g class="tb">${tr(T.barre)}</g><path class="ts" d="${T.sil}"/><path class="to" pathLength="1" d="${T.sil}"/><g class="tc">${tr(T.cap)}</g><g class="ty">${tr(T.yeux)}</g></svg></div>
    <div class="bt-holo"><div class="bt-saut"><i class="lg-hbarre"></i><i class="lg-hcap"></i></div></div>
    <div class="bt-vrai"><i class="lg-barre"></i><i class="lg-cap"></i><i class="lg-yeux"></i></div><div class="bt-scan"></div><div class="bt-eclat"></div></div>
    <div class="bt-nom">HELM</div><div class="bt-iris"></div><div class="bt-prog"><span><em></em><b></b></span><i><u></u></i></div></div>`;
  document.body.appendChild(B);
  const $ = (s) => B.querySelector(s), run = [];
  let raf = 0, fini = false, audio = null;
  const an = (el, k, d, t, e = DOUX, f = "both") => { const a = el.animate(k, { delay: d, duration: t, easing: e, fill: f }); run.push(a); return a; };
  const temps = () => (run.length ? Number(run[0].currentTime) || 0 : 0);
  const fermer = () => { if (fini) return; fini = true; cancelAnimationFrame(raf); run.forEach((a) => a.cancel()); B.remove(); };
  const barre = (t) => {
    const v = Math.min(1, Math.max(0, (t - 150) / (FIN - 150))), e = Math.min(pret && frais ? 1 : 0.98, v < 0.5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2), pas = PAS.filter((p) => e >= p[0]).pop();
    $(".bt-prog u").style.transform = `scaleX(${e})`; $(".bt-prog b").textContent = Math.round(e * 100) + " %"; $(".bt-prog em").textContent = pas[1] + (pas[0] === 0.86 && etape ? " : " + etape.toLowerCase() : "");
  };
  const sortir = () => { run.forEach((a) => { a.currentTime = Math.max(Number(a.currentTime) || 0, SORTIE); a.play(); }); barre(FIN); };
  const passer = () => { frais = true; if (audio) { audio.pause(); audio = null; } sonner = null; if (temps() < SORTIE || run[0].playState === "paused") sortir(); };
  sonner = () => {
    sonner = null;
    if (S("display.boot", true) === false) return fermer();
    if (S("assistant.enabled", true) && !perdue() && (S("assistant.name") || "Iris") === "Iris") $(".bt-iris").textContent = CONF.garant() ? `I.R.I.S. · Garant : ${CONF.garant()}` : "I.R.I.S. · prototype";
    if (S("display.bootSound", true) === false || fini) return;
    audio = new Audio("sounds/demarrage.mp3");
    audio.volume = Math.min(1, Math.max(0, S("display.bootVol", 0.8)));
    audio.addEventListener("loadedmetadata", () => { if (audio) audio.currentTime = Math.min(audio.duration - 0.1, temps() / 1000); }, { once: true });
    audio.play().catch(() => {});
  };
  B.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); passer(); });

  const go = () => {
    an(B, [{ opacity: 1 }, { opacity: 1, offset: SORTIE / DUREE }, { opacity: 0 }], 0, DUREE, "linear").onfinish = fermer;
    const b = $(".tb").getBBox(), o = `${(b.x + b.width / 2) / 6.4}% ${(b.y + b.height / 2) / 6.4}%`;
    $(".tb").style.transformOrigin = $(".lg-hbarre").style.transformOrigin = o;
    an($(".tb"), [{ transform: "rotate(-90deg)" }, { transform: "none" }], 0, 1250);
    const trace = (sel, d0, k, m, t, e) => B.querySelectorAll(sel).forEach((p, i) => an(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], d0 + (i * k) % m, t, e));
    trace(".tb path", 40, 37, 260, 760, TRAIT); trace(".tc path", 200, 53, 420, 560, TRAIT); trace(".ty path", 640, 0, 1, 380, "ease-out"); trace(".to", 180, 0, 1, 800, TRAIT);
    an($(".ts"), [{ opacity: 0 }, { opacity: 1 }], 220, 350);
    an($(".bt-scan"), [{ transform: "translateY(-104%)" }, { transform: "translateY(4%)" }], 980, 720, BALAI);
    an($(".bt-scan"), [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }], 980, 720, "linear");
    an($(".bt-trait"), [{ clipPath: "inset(-4% -20% -20% -20%)" }, { clipPath: "inset(104% -20% -20% -20%)" }], 980, 720, BALAI);
    an($(".bt-holo"), [{ clipPath: "inset(-20% -20% 104% -20%)" }, { clipPath: "inset(-20% -20% -4% -20%)" }], 980, 720, BALAI);
    an($(".bt-cone"), [{ opacity: 0 }, { opacity: 0.9, offset: 0.25 }, { opacity: 0.55, offset: 0.4 }, { opacity: 0.85, offset: 0.75 }, { opacity: 0 }], 1050, 1450, "linear");
    an($(".lg-hbarre"), [{ transform: "none" }, { transform: "rotate(45deg)" }], 1000, 1350, "cubic-bezier(.3,0,.2,1)");
    an($(".bt-saut"), [{ transform: "none", opacity: 1 }, { transform: "translateX(-2.2%)", opacity: 0.45, offset: 0.16 }, { transform: "translateX(1.4%) skewX(-3deg)", opacity: 1, offset: 0.3 }, { transform: "none", opacity: 0.6, offset: 0.44 }, { transform: "translateX(-.8%)", opacity: 1, offset: 0.6 }, { transform: "none", opacity: 1 }], 1700, 480, "linear");
    an($(".bt-holo"), [{ opacity: 1 }, { opacity: 0 }], 2180, 300, "ease-in", "forwards");
    an($(".bt-vrai"), [{ opacity: 0, transform: "scale(1.07)", filter: "brightness(3.2)" }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: "none", filter: "brightness(1)" }], 2120, 520);
    an($(".bt-vrai .lg-yeux"), [{ opacity: 0 }, { opacity: 0, offset: 0.1 }, { opacity: 1, offset: 0.22 }, { opacity: 0.15, offset: 0.4 }, { opacity: 1, offset: 0.55 }, { opacity: 1 }], 2330, 430, "linear");
    an($(".bt-eclat"), [{ transform: "scaleX(0)", opacity: 0 }, { transform: "scaleX(.8)", opacity: 1, offset: 0.35 }, { transform: "scaleX(1.25)", opacity: 0 }], 2480, 560);
    an($(".bt-halo"), [{ opacity: 0, transform: "translate(-50%,-50%) scale(.6)" }, { opacity: 1, transform: "translate(-50%,-50%) scale(1.3)", offset: 0.4 }, { opacity: 0.8, transform: "translate(-50%,-50%) scale(1.1)" }], 2420, 750);
    an($(".bt-nom"), [{ opacity: 0, letterSpacing: "1.1em", paddingLeft: "1.1em" }, { opacity: 1, letterSpacing: ".42em", paddingLeft: ".42em" }], 2150, 800);
    an($(".bt-iris"), [{ opacity: 0 }, { opacity: 1 }], 2450, 450);
    an($(".bt-prog"), [{ opacity: 0 }, { opacity: 1 }], 100, 300);
    const depart = performance.now();
    const image = () => {
      if (fini) return;
      const t = temps(); barre(t);
      // Helm pas encore prêt : l'image finale reste affichée, sans dépasser quelques secondes
      if (t >= SORTIE - 40 && t < SORTIE + 60) { if (!(pret && frais) && performance.now() - depart < PATIENCE) run.forEach((a) => a.playState === "running" && a.pause()); else if (run[0].playState === "paused") sortir(); }
      raf = requestAnimationFrame(image);
    };
    image();
    if (seul && sonner) sonner();
  };
  requestAnimationFrame(() => requestAnimationFrame(go));
  setTimeout(fermer, PATIENCE + 6000); // jamais bloqué dessus, quoi qu'il arrive
  return true;
}
