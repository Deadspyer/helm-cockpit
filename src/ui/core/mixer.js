// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Table de mixage : un potentiomètre vertical par source (micro, applications qui font du son,
// Iris, station, bip). Volumes de Windows pour les applications ; Helm pour ses propres voix. Tout y est « chez toi », sauf
// la colonne « ♪ chez eux », là quand ta musique part dans Discord.
// Utilisée dans l'écran PC et dans la fenêtre VOLUMES (bouton à droite).
import { esc, setHtml, mem, WEB } from "./util.js";
import { icon } from "./icons.js";
import { onTap } from "./touch.js";
import { sheet } from "./ui.js";
import { S, setSetting } from "./store.js";
import { etat as externe } from "./externe.js";

const H = window.helm;
const NAMES = { "#system": "Sons système", wallpaper64: "Wallpaper Engine", wallpaper32: "Wallpaper Engine", StarCitizen: "Star Citizen", Discord: "Discord", Spotify: "Spotify", chrome: "Chrome", msedge: "Edge", firefox: "Firefox", Helm: "Helm", electron: "Helm" };

// ------------------------------------------------------------------ un volume à la voix, ou depuis un autre écran
// regleSon(cible, { a, de, coupe }) → { ok: true, v, avant, coupe } (v : 0 à 100, le volume obtenu) ou { ok: false, msg }
//   cible : pc (le son de Windows), jeu, musique (Spotify, chez toi), discord, radio (Fréquence Orbite), iris
//   a : volume voulu, 0 à 100 ; de : en plus ou en moins ; coupe : true ou false ; rien : lit seulement
// Ton ordre passe avant la baisse automatique de Helm : après « monte la musique », il ne la remet pas en dessous.
const CIBLES = { pc: ["#pc"], jeu: ["StarCitizen"], musique: ["Spotify"], discord: ["Discord", "DiscordPTB", "DiscordCanary"] };
const ABSENT = { pc: "Windows n'a pas de sortie son", jeu: "Le jeu n'a pas de son ouvert", musique: "Spotify n'a pas de son ouvert sur ce PC", discord: "Discord n'a pas de son ouvert" };
export async function regleSon(cible, { a, de, coupe } = {}) {
  const non = (msg) => ({ ok: false, msg }), borne = (v) => Math.max(0, Math.min(100, Math.round(v)));
  if ((a != null && !Number.isFinite(+a)) || (de != null && !Number.isFinite(+de))) return non("Volume incompréhensible");
  const voulu = (avant) => (a != null ? borne(+a) : de != null ? borne(avant + +de) : avant), change = a != null || de != null;
  try {
    if (cible === "iris" || cible === "radio") {
      const cle = cible === "iris" ? "voice.volume" : "radio.volume", avant = borne(S(cle, 0.7) * 100);
      if (cible === "iris" && coupe) return non("Pour me faire taire, dis « coupe ta voix »");
      let v = voulu(avant);
      if (cible === "iris" && change) v = Math.max(10, v); // plus bas, on ne l'entendrait plus répondre
      if (cible === "radio" && coupe === true) { if (avant) mem.set("radio.avant", avant); v = 0; }
      if (cible === "radio" && coupe === false && !change && !avant) v = borne(mem.get("radio.avant", 70)) || 70;
      if (v !== avant) { await setSetting(cle, v / 100); if (borne(S(cle, 0.7) * 100) !== v) return non("Helm a refusé ce réglage"); }
      return { ok: true, v, avant, coupe: v === 0 };
    }
    if (!CIBLES[cible]) return non(`Je ne connais pas ce son : ${cible}`);
    const r = await H.mix.list();
    if (!r || r.ok === false) return non("Le mélangeur de Windows ne répond pas");
    const la = cible === "pc" ? (r.pc ? [{ name: "#pc", ...r.pc }] : []) : (r.apps || []).filter((x) => CIBLES[cible].includes(x.name));
    if (!la.length) return non(ABSENT[cible]);
    const avant = la[0].vol, v = voulu(avant), muet = coupe != null ? !!coupe : change && v > 0 ? false : !!la[0].mute;
    for (const x of la) {
      // « baisse la musique » pendant que Helm la tient déjà baissée : elle descend encore, et retrouvera ce volume un peu plus bas
      if (change) { const s = await H.mix.set(x.name, v, a == null && de < 0); if (!s || s.ok === false) return non("Windows a refusé ce volume"); }
      if (muet !== !!x.mute) { const s = await H.mix.mute(x.name, muet); if (!s || s.ok === false) return non("Windows a refusé de changer ce son"); }
    }
    return { ok: true, v, avant, coupe: muet };
  } catch (e) { return non(e.message || "Le mélangeur de Windows ne répond pas"); }
}

// Les outils de Helm qui prennent le son de Spotify ou de Discord ouvrent un son eux aussi : rien à régler là
const OUTILS = /^(powershell|pwsh|cmd)$/i;
export function mountMixer(el) {
  let rows = [], busy = 0, timer = 0, allApps = [];
  const pend = {};
  el.classList.add("mxv");
  const set = (k, v) => {
    busy = Date.now();
    clearTimeout(pend[k]);
    pend[k] = setTimeout(() => {
      if (k === "mic") H.mix.mic(v);
      else if (k.startsWith("app:")) H.mix.set(k.slice(4), v);
      else setSetting(k, v / 100);
    }, 110);
  };
  async function draw(force) {
    if (!H.mix || (!force && Date.now() - busy < 3000)) return;
    const r = await H.mix.list().catch(() => null);
    const out = [];
    if (r && r.mic) out.push({ k: "mic", n: "Micro", ico: r.mic.mute ? "micOff" : "mic", v: r.mic.vol, mute: r.mic.mute });
    allApps = (r && r.apps) || [];
    const hidden = S("mixer.hidden", []) || [];
    const apps = allApps.filter((a) => !hidden.includes(a.name) && !OUTILS.test(a.name)).sort((a, b) => (a.name === "StarCitizen" ? -1 : b.name === "StarCitizen" ? 1 : a.name === "Discord" ? -1 : b.name === "Discord" ? 1 : 0));
    const eux = externe.musique && !WEB; // ta musique part dans Discord : son volume chez eux est à part du tien
    for (const a of apps) {
      const chezEux = eux && a.name === "Spotify";
      out.push({ k: "app:" + a.name, n: chezEux ? "♪ chez toi" : NAMES[a.name] || a.label || a.name, ico: a.mute ? "hush" : a.name === "Discord" ? "headset" : a.name === "StarCitizen" ? "rocket" : "music", v: a.vol, mute: a.mute });
      if (chezEux) out.push({ k: "externe.nivMusique", n: "♪ chez eux", ico: "people", v: Math.round(S("externe.nivMusique", 0.65) * 100), helm: true });
    }
    out.push({ k: "voice.volume", n: "Iris", ico: "heart", v: Math.round(S("voice.volume", 0.7) * 100), helm: true });
    out.push({ k: "voice.radioVol", n: "Station", ico: "broadcast", v: Math.round(S("voice.radioVol", S("voice.volume", 0.7)) * 100), helm: true });
    out.push({ k: "voice.beepVol", n: "Bip", ico: "alert", v: Math.round(S("voice.beepVol", 0.15) * 100), helm: true });
    rows = out;
    const html = out.map((x) => `<div class="mxc${x.mute ? " muted" : ""}${x.helm ? " helm" : ""}"><b class="num">${x.v}</b>
      <div class="mxf"><input type="range" min="0" max="100" value="${x.v}" data-mx="${esc(x.k)}" aria-label="${esc(x.n)}"></div>
      <button class="mx-ico" data-mxm="${esc(x.k)}" aria-label="Couper">${icon(x.ico)}</button><span class="mx-n">${esc(x.n)}</span></div>`).join("")
      + `<button class="mxc mx-more" aria-label="Choisir les applications">${icon("cog")}<span class="mx-n">Applis</span></button>`;
    setHtml(el, html);
  }
  el.addEventListener("input", (e) => {
    const r = e.target.closest("input[data-mx]");
    if (!r) return;
    r.closest(".mxc").querySelector("b").textContent = r.value;
    set(r.dataset.mx, +r.value);
  });
  onTap(el, "[data-mxm]", async (b) => {
    const k = b.dataset.mxm, row = rows.find((x) => x.k === k);
    if (!row) return;
    if (k === "mic") await H.mix.micMute(!row.mute);
    else if (k.startsWith("app:")) await H.mix.mute(k.slice(4), !row.mute);
    else return;
    draw(true);
  });
  // Choisir les applications affichées (Wallpaper Engine, Steam… peuvent être masquées)
  onTap(el, ".mx-more", () => {
    const paint = (b) => {
      const hidden = S("mixer.hidden", []) || [];
      const list = allApps.filter((a) => !OUTILS.test(a.name));
      for (const n of hidden) if (!list.some((a) => a.name === n)) list.push({ name: n, label: n, gone: true });
      b.innerHTML = `<p class="note">Touche une application pour l'afficher ou la masquer dans la table de mixage. Les applications n'apparaissent que lorsqu'elles ont ouvert un son.</p><div class="mxh-list">${list.map((a) => { const off = hidden.includes(a.name); return `<button class="mxh${off ? " off" : ""}" data-mxh="${esc(a.name)}"><span>${esc(NAMES[a.name] || a.label || a.name)}${a.gone ? " <small>(fermée)</small>" : ""}</span><span class="switch${off ? "" : " on"}"><i></i></span></button>`; }).join("")}</div>`;
    };
    sheet({ title: "Applications affichées", ico: "music", size: "md", body: (b) => {
      paint(b);
      onTap(b, "[data-mxh]", async (x) => {
        const n = x.dataset.mxh, h = [...(S("mixer.hidden", []) || [])];
        const i = h.indexOf(n);
        if (i >= 0) h.splice(i, 1); else h.push(n);
        await setSetting("mixer.hidden", h);
        paint(b); draw(true);
      });
    } });
  });
  return {
    start() { draw(true); clearInterval(timer); timer = setInterval(() => draw(), 5000); },
    stop() { clearInterval(timer); },
    draw,
  };
}
