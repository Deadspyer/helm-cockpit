// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fenêtre Spotify, par-dessus l'écran en cours : titre en cours, précédent / lecture / suivant,
// volumes, tes playlists et tes artistes (un toucher les lance). Sans compte relié, les touches
// multimédia de Windows font précédent, pause et suivant.
// Deux volumes, jamais confondus : « CHEZ TOI », celui de Spotify dans le mélangeur de Windows, et « CHEZ EUX », ce que tes
// équipiers entendent dans Discord. Le volume réglé dans l'appli Spotify, lui, joue sur les deux : Helm te conseille de le laisser à fond.
import { esc, bus, WEB, pageSpotify } from "./util.js";
import { icon } from "./icons.js";
import { onTap } from "./touch.js";
import { toast, sheet, segmented } from "./ui.js";
import { S, setSetting } from "./store.js";
import { regleSon } from "./mixer.js";
import { etat as externe } from "./externe.js";

const H = window.helm;
let host = null, timer = 0, st = null, lists = null, busy = false, volT = 0;
let volAt = -1e9, volDu = null; // dernier geste sur le volume ; volume choisi pendant qu'une autre commande partait
let win = null;                 // volume de Spotify dans Windows ; null : il joue ailleurs que sur ce PC
let artistes = null, onglet = "listes", accord = false; // accord : redemandé à l'instant

const fmtT = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

async function refresh() {
  const h = host;
  if (!h) return;
  const info = await H.spotify.info();
  if (host !== h) return; // fenêtre fermée entre-temps
  if (info.status !== "connected") { drawOff(info); return; }
  const s = await H.spotify.state();
  const w = s && s.pc ? await regleSon("musique") : null;
  if (host !== h) return;
  st = s; win = w && w.ok ? w : null;
  // Le curseur du volume est sous ton doigt : redessiné, il t'échapperait
  if (performance.now() - volAt > 3000 && !h.querySelector(".spf-vol input:active")) drawNow(info);
  if (onglet === "listes" ? !lists : !artistes) charge();
}
// La liste de l'onglet ouvert
async function charge(force = false) {
  const o = onglet, r = await (o === "listes" ? H.spotify.lists(force) : H.spotify.cmd("artistes", force)).catch((e) => ({ ok: false, msg: e.message }));
  if (o === "listes") lists = r; else artistes = r;
  if (o === onglet) drawLists();
}

function drawOff(info) {
  host.innerHTML = `<div class="spf-off">
    <p>${info.hasId ? "Spotify n'est pas encore relié à ton compte." : "Spotify n'est pas configuré."} ${esc(info.detail || "")}</p>
    <button class="btn small spf-set">${icon("cog")}<span>MES APPLICATIONS › SPOTIFY</span></button>
    <p class="note">En attendant, les touches multimédia de Windows pilotent l'appli ouverte :</p>
    <div class="spf-ctl">${["media_prev:prev:Précédent", "media_play:play:Lecture / pause", "media_next:next:Suivant"].map((x) => { const [k, i, l] = x.split(":"); return `<button class="spf-b" data-mk="${k}" aria-label="${l}">${icon(i)}</button>`; }).join("")}</div></div>`;
}

function drawNow(info) {
  const box = host.querySelector(".spf-now");
  if (!box) {
    host.innerHTML = `<div class="spf-top"><div class="spf-now" style="grid-template-columns:7rem minmax(0,1fr) auto 18rem"></div></div><div class="spf-lh"><div class="seg spf-ong"></div><span class="grow"></span><button class="btn small spf-lien">${icon("music")}<span>OUVRIR SPOTIFY</span></button><button class="btn small ghost spf-rl">${icon("refresh")}<span>ACTUALISER</span></button></div><div class="spf-grid scroll"></div>`;
    segmented(host.querySelector(".spf-ong"), [{ id: "listes", label: "PLAYLISTS" }, { id: "artistes", label: "ARTISTES" }], onglet, (v) => { onglet = v; drawLists(); if (!(v === "listes" ? lists : artistes)) charge(); });
    drawLists();
    return drawNow(info);
  }
  if (!st || !st.ok) { box.innerHTML = `<p class="note">${esc((st && st.msg) || "Lecture indisponible")}</p>`; return; }
  if (st.idle) { box.innerHTML = `<div class="spf-art">${icon("music")}</div><div class="spf-meta"><b>Rien en cours</b><small>Ouvre l'appli Spotify sur ce PC, puis choisis une playlist ci-dessous.</small></div>`; return; }
  box.innerHTML = `
    <div class="spf-art">${st.image ? `<img src="${esc(st.image)}" alt="">` : icon("music")}</div>
    <div class="spf-meta"><b>${esc(st.track)}</b><small>${esc(st.artist)}${st.album ? " · " + esc(st.album) : ""}</small>
      <div class="spf-prog"><i style="width:${Math.round((st.progress || 0) * 100)}%"></i></div>
      <small class="spf-dev">${icon("headset")}${esc(st.device || "")}${st.duration ? " · " + fmtT(st.duration) : ""}${info.user && info.user.premium === false ? " · sans Premium : lecture non pilotable" : ""}</small></div>
    <div class="spf-ctl">
      <button class="spf-b ${st.shuffle ? "on" : ""}" data-c="shuffle" aria-label="Aléatoire">${icon("shuffle")}</button>
      <button class="spf-b" data-c="prev" aria-label="Précédent">${icon("prev")}</button>
      <button class="spf-b big" data-c="toggle" aria-label="Lecture / pause">${icon(st.playing ? "pause" : "play")}</button>
      <button class="spf-b" data-c="next" aria-label="Suivant">${icon("next")}</button>
    </div>
    <div class="spf-vols" style="display:grid;gap:.5rem">${volume("toi", win ? "CHEZ TOI" : "VOLUME", win ? win.v : st.volume)}${externe.musique && !WEB ? volume("eux", "CHEZ EUX", Math.round(S("externe.nivMusique", 0.65) * 100)) : ""}</div>
    ${interneBas() ? `<div class="spf-bas" style="grid-column:1/-1;display:flex;align-items:center;gap:.8rem"><span class="grow">Volume réglé dans l'appli Spotify : ${st.volume} %. Tes équipiers l'entendent d'autant moins.</span><button class="btn small" data-fond>${icon("music")}<span>À FOND</span></button></div>` : ""}`;
}
const volume = (k, nom, v) => `<label class="spf-vol"><span style="flex:none;width:5.4rem;font-size:1.1rem;color:var(--dim)">${nom}</span><input type="range" data-v="${k}" min="0" max="100" value="${v == null ? 50 : v}" aria-label="Volume ${nom.toLowerCase()}" style="min-width:0;height:3.2rem"><b class="num">${v == null ? "—" : v}</b></label>`;
const interneBas = () => externe.musique && !!win && st.volume != null && st.volume < 95;
// Le volume de l'appli Spotify à fond, sans t'éclater les oreilles : Windows baisse d'abord, bien assez, puis Spotify monte
async function aFond() {
  const v = Math.max(3, Math.round(win.v * (st.volume / 100) ** 3)), r = await regleSon("musique", { a: v });
  if (!r.ok) return toast(r.msg, "warn");
  if (await cmd("volume", 100)) toast("Spotify est à fond pour eux. Chez toi, règle « CHEZ TOI » à ton goût", "ok");
  else await regleSon("musique", { a: r.avant }); // Spotify a refusé : ton volume revient
}
function drawLists() {
  const g = host && host.querySelector(".spf-grid"), art = onglet === "artistes", l = art ? artistes : lists;
  if (!g) return;
  if (!l) { g.innerHTML = `<p class="note">Chargement…</p>`; return; }
  if (l.accord) {
    g.innerHTML = `<div class="spf-off" style="grid-column:1/-1"><p>${esc(accord ? "Accepte dans la page Spotify de ton navigateur : tes artistes s'afficheront ici." : l.msg)}</p>
      ${WEB ? `<p class="note">À faire sur le PC : une tablette ne peut pas ouvrir cette page.</p>` : `<button class="btn spf-acc">${icon("check")}<span>${accord ? "ROUVRIR LA PAGE" : "DONNER L'ACCORD"}</span></button>`}</div>`;
    return;
  }
  if (!l.ok) { g.innerHTML = `<p class="note">${esc(l.msg || (art ? "Artistes indisponibles" : "Playlists indisponibles"))}</p>`; return; }
  g.innerHTML = l.items.length ? l.items.map((p) => `
    <button class="spf-pl ${st && st.context === p.uri ? "on" : ""}" data-uri="${esc(p.uri)}" data-n="${esc(p.name)}">
      <span class="spf-pi"${art ? ` style="border-radius:50%"` : ""}>${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : icon(art ? "people" : "music")}</span>
      <b>${esc(p.name)}</b><small>${art ? "Artiste" : p.count ? p.count + " titres" : ""}</small></button>`).join("") : `<p class="note">${art ? "Tu ne suis aucun artiste sur Spotify." : "Aucune playlist sur ton compte."}</p>`;
}
// → vrai si Spotify a accepté
async function cmd(c, arg) {
  if (busy) { if (c === "volume") volDu = arg; return false; }
  busy = true;
  const r = await H.spotify.cmd(c, arg).catch((e) => ({ ok: false, msg: e.message }));
  busy = false;
  const ok = !(r && r.ok === false);
  if (!ok) toast(r.msg || "Spotify indisponible", "warn");
  if (volDu != null) { const v = volDu; volDu = null; cmd("volume", v); }
  setTimeout(() => { refresh(); miniRefresh(); }, 350);
  return ok;
}

export function openSpotify() {
  sheet({ title: "Spotify", size: "lg", cls: "spf-sheet",
    body: (b) => {
      // Son logo officiel, tel quel : ses conditions le demandent là où ses titres et ses pochettes s'affichent
      b.parentElement.querySelector(".sheet-head h2").innerHTML = `<img class="spf-mq" src="images/spotify-logo.svg" alt="Spotify">`;
      b.innerHTML = `<div class="spf"></div>`;
      host = b.querySelector(".spf");
      onTap(host, "[data-c]", (el) => cmd(el.dataset.c, el.dataset.c === "shuffle" ? !(st && st.shuffle) : undefined));
      onTap(host, "[data-uri]", async (el) => {
        if (!(await cmd("playlist", el.dataset.uri))) return;
        toast(`${onglet === "artistes" ? "Artiste" : "Playlist"} : ${el.dataset.n}`, "ok");
        if (host) for (const x of host.querySelectorAll(".spf-pl")) x.classList.toggle("on", x === el);
      });
      onTap(host, "[data-mk]", async (el) => { const r = await H.keys.combo(el.dataset.mk, 60); if (r && r.ok === false) toast("Touche multimédia refusée", "warn"); });
      onTap(host, ".spf-set", () => { closeIt(); bus.emit("go", { id: "reglages", view: "spotify", manual: true }); });
      onTap(host, ".spf-rl", () => charge(true));
      // Le morceau en cours dans l'appli Spotify. Sur une tablette, sa page : l'appli, elle, s'ouvrirait sur le PC
      onTap(host, ".spf-lien", async () => {
        const uri = (st && st.uri) || "";
        if (WEB) return void window.open(pageSpotify(uri), "_blank", "noopener");
        const r = await H.spotify.ouvre(uri).catch((e) => ({ ok: false, msg: e.message }));
        if (r && r.ok === false) toast(r.msg, "warn"); else if (r && r.demo) toast("Démo : Spotify n'est pas ouvert", "");
      });
      onTap(host, ".spf-acc", async () => {
        const r = await H.spotify.connect().catch((e) => ({ ok: false, msg: e.message }));
        if (r && r.ok === false) return toast(r.msg || "Spotify indisponible", "warn");
        accord = true; drawLists();
      });
      onTap(host, "[data-fond]", aFond);
      host.addEventListener("input", (e) => {
        if (!e.target.matches(".spf-vol input")) return;
        const v = Number(e.target.value), k = e.target.dataset.v;
        volAt = performance.now();
        e.target.nextElementSibling.textContent = v;
        clearTimeout(volT); volT = setTimeout(async () => {
          if (k === "eux") return setSetting("externe.nivMusique", v / 100);
          if (!win) return cmd("volume", v); // il joue sur un téléphone, une enceinte : le volume de Spotify, le seul possible
          const r = await regleSon("musique", { a: v });
          if (!r.ok) toast(r.msg, "warn");
        }, 250);
      });
      refresh();
      timer = setInterval(refresh, 2500);
    },
    onClose: () => { clearInterval(timer); timer = 0; host = null; },
  });
  // La fenêtre se ferme par sa croix ; ici on simule un appui pour aller aux réglages
  function closeIt() { const x = document.querySelector(".spf-sheet .sheet-x"); if (x) x.click(); }
}

// Mini-lecteur dans l'en-tête, toujours visible (seul accès à la fenêtre Spotify) : le titre chargé, sinon « SPOTIFY ».
// Toucher le titre ouvre la fenêtre Spotify ; précédent, lecture/pause et suivant directement.
let mini = null, miniT = 0, miniKey = "";
async function miniRefresh() {
  if (!mini) return;
  const info = await H.spotify.info().catch(() => null);
  const s = info && info.status === "connected" ? await H.spotify.state() : null;
  bus.emit("spotify-etat", s); // la radio Fréquence Orbite guette la fin des chansons (core/radio.js)
  const show = !!(s && s.ok && !s.idle && s.track);
  if (!show) {
    if (miniKey !== "idle") { miniKey = "idle"; mini.innerHTML = `<button class="bs-info bs-idle" aria-label="Ouvrir Spotify"><img class="bs-logo" src="images/spotify-logo.svg" alt="Spotify"></button>`; }
    return;
  }
  const k = [s.track, s.artist, s.image, s.playing].join("|");
  if (k !== miniKey) {
    miniKey = k;
    mini.innerHTML = `<button class="bs-info" aria-label="Ouvrir Spotify"><img class="bs-mq" src="images/spotify-icone.svg" alt="Spotify"><span class="bs-art">${s.image ? `<img src="${esc(s.image)}" alt="">` : icon("music")}</span>
      <span class="bs-txt"><b>${esc(s.track)}</b><small>${esc(s.artist)}</small></span></button>
      <button class="bs-b" data-m="prev" aria-label="Précédent">${icon("prev")}</button>
      <button class="bs-b main" data-m="toggle" aria-label="Lecture / pause">${icon(s.playing ? "pause" : "play")}</button>
      <button class="bs-b" data-m="next" aria-label="Suivant">${icon("next")}</button>
      <i class="bs-prog"><i></i></i>`;
  }
  const bar = mini.querySelector(".bs-prog > i");
  if (bar) bar.style.width = Math.round((s.progress || 0) * 100) + "%";
}
// Coché à l'installation, mais absent du PC : dit une fois au démarrage de Helm, avec sa page officielle
H.spotify.onMissing(() => sheet({
  title: "Spotify n'est pas installé", ico: "music", size: "sm",
  body: (el) => { el.innerHTML = `<p class="confirm-text">Helm doit l'ouvrir au démarrage, mais ne le trouve pas sur ce PC.</p>`; },
  actions: [
    { label: "Ne plus demander", kind: "ghost", onTap: async (close) => { close(); await setSetting("spotify.autoLaunch", false); toast("Spotify ne s'ouvrira plus avec Helm. Ça se change dans Réglages › Mes applications › Spotify.", ""); } },
    { label: "Microsoft Store", kind: "primary", icon: "app", onTap: async (close) => { close(); const r = await H.spotify.store(); if (r && r.ok === false) toast(r.msg, "warn"); else if (r && r.demo) toast("Démo : le Microsoft Store n'est pas ouvert", ""); } },
  ],
}));

export function initMiniPlayer(el) {
  if (!el) return;
  mini = el;
  onTap(el, ".bs-info", () => openSpotify());
  onTap(el, "[data-m]", async (b) => {
    const r = await H.spotify.cmd(b.dataset.m);
    if (r && r.ok === false) toast(r.msg || "Spotify indisponible", "warn");
    setTimeout(miniRefresh, 400);
  });
  // Compte relié à nouveau : tes artistes peuvent être devenus lisibles
  H.spotify.onStatus((i) => { miniRefresh(); if (i && i.status === "connected" && artistes && !artistes.ok) { artistes = null; accord = false; if (host && onglet === "artistes") charge(); } });
  miniRefresh();
  clearInterval(miniT);
  miniT = setInterval(() => { if (!document.hidden) miniRefresh(); }, 5000);
}