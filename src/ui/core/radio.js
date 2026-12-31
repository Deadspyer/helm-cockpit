// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fréquence Orbite, la radio : entre deux chansons de Spotify, Helm met la musique en pause, passe un épisode,
// puis relance la musique. Un épisode ne démarre jamais en combat, en approche, ni pendant qu'Iris te parle ; ça
// commence en plein épisode ? La radio baisse, puis remonte au calme. Du son seulement : rien n'est envoyé au jeu.
//  · Le pack d'épisodes : services/radio.js. Le panneau en bas à droite et les réactions d'Iris : assistant.js.
import { bus, mem } from "./util.js";
import { S } from "./store.js";
import { audioCtx, prepareVoice, voixEnCours } from "./voice.js";

const H = window.helm;
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// La radio suit ta partie : ce que Helm vient de voir en jeu (iris-reactions.js), et dont un épisode peut parler. force : ce qui
// compte le plus passe d'abord ; vie : minutes pendant lesquelles c'est encore d'actualité ; ecart : minutes depuis le dernier.
const VECU = { mort: { force: 5, vie: 12, ecart: 12 }, combat: { force: 4, vie: 12, ecart: 12 }, recherche: { force: 3, vie: 15, ecart: 12 }, atterrissage: { force: 2, vie: 10, ecart: 12 }, lieu: { force: 1, vie: 10, ecart: 40 }, quantum: { force: 1, vie: 6, ecart: 40 } };
const PAR_HEURE = 2;
const LIEUX = [["area18", /area ?18/i], ["lorville", /lorville/i], ["orison", /orison/i], ["newbabbage", /babbage/i], ["grimhex", /grim ?hex/i], ["levski", /levski/i],
  ["pyro", /^pyro\b(?! gateway).*(station|city|gateway)|ruin station|checkmate|orbituary|patch city|rat'?s nest/i], ["station", /station|harbor|tressler|baijini|gateway/i]];
export const lieuDe = (x) => (LIEUX.find(([, re]) => re.test(String(x || ""))) || [""])[0];

// À quel niveau passe l'épisode : seul, sous une voix de Helm (Iris, station), en combat ou en approche, et les deux à la fois
const NIVEAU = { seul: 1, voix: 0.18, tendu: 0.3, deux: 0.1 };

// A : { libre, calme, tendu, chaud, ici, pose, panneau, visible, fermer, chanceIris, cousine, fin, lettre, erratum, reagir }
export function creerRadio(A) {
  let liste = [], pack = false, relie = false;
  let piste = "", chansons = 0, arme = 0, spotify = null;
  let c = null; // épisode en cours

  const active = () => pack && S("radio.enabled", true) !== false && S("modules.spotify") !== false && S("modules.radio") !== false;
  // « 2-3 » : deux ou trois chansons, tiré au sort après chaque passage
  let tirage = Math.random();
  const chaque = () => { const [a, b = a] = String(S("radio.rythme", "2-3")).split("-").map(Number); return Math.max(1, (a || 2) + Math.floor(tirage * ((b || 2) - (a || 2) + 1))); };
  const volume = () => Math.max(0, Math.min(1, Number(S("radio.volume", 0.7)) || 0));

  async function recharger(st) {
    pack = !!(st || (await H.radio.status().catch(() => null)) || {}).installed;
    liste = pack ? await H.radio.liste().catch(() => []) : [];
  }

  // La lettre d'Iris (core/mara.js) : ses passages attendent leur question, puis viennent aider celui qui bloque
  const lettre = () => A.lettre() || { tus: [], dus: [], chance: 0 };
  let dernierNo = 0;

  // ---------------------------------------------------------------- quel épisode ?
  // D'abord ceux que tu n'as jamais entendus, sinon les plus anciens. Jamais deux fois de suite le même genre, et
  // une actualité dont la date de fin est passée ne revient plus. Une fois sur trois ou quatre, une petite phrase suffit.
  function choisir(genre = "") {
    const jour = new Date().toLocaleDateString("sv-SE"), lus = mem.get("radio.lus", {}) || {}, dernier = mem.get("radio.dernier", "");
    const L = lettre(), aide = !genre && Math.random() < L.chance && pick(liste.filter((e) => L.dus.includes(e.no) && e.no !== dernierNo));
    let l = liste.filter((e) => !["transition", "ouverture", "partie"].includes(e.genre) && !L.tus.includes(e.no) && (!e.fin || e.fin >= jour));
    const du = !genre && A.erratum() && l.find((e) => e.genre === "recherche" && /erratum|rectif|correction/i.test(e.titre)); // l'épisode qu'elle attend, une seule fois
    if (du) { A.erratum(true); return du; }
    if (aide) return aide;
    if (!genre && l.some((e) => e.genre === "jingle") && l.some((e) => e.genre !== "jingle")) { const court = dernier !== "jingle" && Math.random() < 0.28; l = l.filter((e) => (e.genre === "jingle") === court); }
    const avec = { flash: ["flash", "actu"], voisins: ["voisins", "histoire"] }; // « mets Fernand et Gaspard » : le guichet ou une histoire
    if (genre) l = l.filter((e) => (avec[genre] || [genre]).includes(e.genre));
    else if (l.some((e) => e.genre !== dernier)) l = l.filter((e) => e.genre !== dernier);
    if (!l.length) return null;
    const neufs = l.filter((e) => !lus[e.no]);
    if (neufs.length) l = neufs; else l = [...l].sort((a, b) => lus[a.no] - lus[b.no]).slice(0, Math.max(3, Math.ceil(l.length / 3)));
    const genres = [...new Set(l.map((e) => e.genre))], poids = genres.map((g) => Math.sqrt(l.filter((e) => e.genre === g).length));
    let x = Math.random() * poids.reduce((a, b) => a + b, 0), i = 0;
    while (i < genres.length - 1 && (x -= poids[i]) > 0) i++;
    return pick(l.filter((e) => e.genre === genres[i]));
  }
  // ---------------------------------------------------------------- ce qui vient de t'arriver
  const vecus = new Map(); let ancien = null; // ancien : le dernier lieu connu, pour ne pas annoncer deux fois la même arrivée
  function vecu(k, x = "") {
    if (k === "ici") { ancien = lieuDe(x); return; } // en entrant en jeu : tu y es déjà, ce n'est pas une arrivée
    if (k === "lieu") { const l = lieuDe(x); if (l === ancien) return; ancien = l; vecus.delete("lieu"); if (l) vecus.set("lieu", { l, at: Date.now(), vol: !A.pose() }); return; }
    if (k === "pose") { const l = vecus.get("lieu"); if (l) { l.at = Date.now(); l.vol = false; } return; } // l'arrivée compte à partir du moment où tu es posé
    if (!VECU[k]) return;
    if (k === "mort") vecus.clear(); // le reste n'a plus grand intérêt
    vecus.set(k, { at: Date.now() });
  }
  // De quoi parler maintenant ? → { k, l : les épisodes possibles }. Au plus deux par heure, et pas trop rapprochés.
  function sujet() {
    if (S("radio.partie", true) === false || !vecus.size) return null;
    const t = Date.now(), dits = (mem.get("radio.vecus", []) || []).filter((a) => t - a < 3600e3);
    if (dits.length >= PAR_HEURE) return null;
    const depuis = dits.length ? (t - Math.max(...dits)) / 60e3 : 1e9, bons = [], { tus } = lettre();
    for (const [k, v] of vecus) {
      // Trop vieux, ou tu es déjà reparti de là : on n'en parle plus
      if (k === "lieu" && lieuDe(A.ici()) !== v.l) { vecus.delete(k); continue; }
      // Encore en vol au-dessus de la ville : on attend, pour ne pas parler par-dessus la tour du jeu, que Helm n'entend pas
      if (k === "lieu" && (v.vol || !A.pose())) continue;
      if (t - v.at > VECU[k].vie * 60e3) { vecus.delete(k); continue; }
      if (depuis < VECU[k].ecart) continue;
      const pour = (p) => liste.filter((e) => e.genre === "partie" && e.pour === p && !tus.includes(e.no)), l = k === "lieu" ? { siens: pour("lieu " + v.l), tous: pour("lieu tout") } : { siens: pour(k), tous: [] };
      if (l.siens.length || l.tous.length) bons.push({ k, tas: k === "lieu" ? "lieu " + v.l : k, ...l });
    }
    const f = Math.max(...bons.map((b) => VECU[b.k].force));
    return bons.length ? pick(bons.filter((b) => VECU[b.k].force === f)) : null;
  }
  function duVecu() {
    const s = sujet();
    if (!s) return null;
    return s.siens.length && (!s.tous.length || Math.random() < 0.7) ? aTour("partie " + s.tas, s.siens) : aTour("partie lieu", s.tous);
  }
  function noter(e) {
    dernierNo = e.no; A.lettre(e.no);
    if (e.genre === "partie") { vecus.delete(e.pour.split(" ")[0]); mem.set("radio.vecus", [...(mem.get("radio.vecus", []) || []), Date.now()].slice(-6)); return; }
    const lus = mem.get("radio.lus", {}) || {};
    lus[e.no] = Date.now(); mem.set("radio.lus", lus); mem.set("radio.dernier", e.genre);
  }

  // Petites phrases autour d'un épisode (« après ce long interlude musical… ») : ou = « avant » ou « apres », pour = le genre
  // de l'épisode ou « tout ». Celles de son genre passent d'abord, et jamais deux fois la même de suite.
  function transition(quand, genre) {
    const l = liste.filter((e) => e.genre === "transition" && e.ou === quand);
    const siennes = l.filter((e) => e.pour === genre), communes = l.filter((e) => e.pour === "tout");
    return siennes.length && (Math.random() < 0.6 || !communes.length) ? aTour(quand + " " + genre, siennes) : aTour(quand, communes);
  }
  // Chacune son tour, au hasard : tout le tas passe avant qu'une phrase revienne, et jamais deux fois la même de suite
  function aTour(tas, l) {
    if (!l.length) return null;
    const faits = mem.get("radio.tours", {}) || {}, vus = (faits[tas] || []).filter((n) => l.some((e) => e.no === n));
    const reste = l.filter((e) => !vus.includes(e.no)), libres = reste.length ? reste : l.length > 1 ? l.filter((e) => e.no !== vus.at(-1)) : l;
    const e = pick(libres);
    faits[tas] = reste.length ? [...vus, e.no] : [e.no];
    mem.set("radio.tours", faits);
    return e;
  }
  // Ce qui ouvre l'épisode : une annonce dite sur le jingle, de temps en temps la signature de la radio. Jamais de musique sans
  // un mot. « La petite histoire » de Fernand et Gaspard : toujours une de ses annonces (« Nous interrompons votre musique… »)
  function ouverture(genre) {
    const tas = (g) => liste.filter((e) => e.genre === "ouverture" && e.pour === g), siennes = tas(genre);
    if (siennes.length && (genre === "histoire" || Math.random() >= 0.16)) return aTour("annonce " + genre, siennes);
    return aTour("signature", tas("signature")) || aTour("annonce " + genre, siennes);
  }
  async function son(no) {
    const o = await H.radio.son(no);
    return o ? audioCtx().decodeAudioData(o.buffer.slice(o.byteOffset, o.byteOffset + o.byteLength)) : null;
  }
  // Met les sons bout à bout. « suite » : la pièce d'après commence à cet instant, sur la fin de celle-ci (la queue du
  // jingle passe sous la première phrase). Rend le tout, et l'instant de départ de chaque pièce.
  function coller(l) {
    const ac = audioCtx(), sr = ac.sampleRate, at = []; let p = 0, n = 0;
    for (const x of l) { at.push(p); n = Math.max(n, p + x.b.length); p += x.suite != null ? Math.round(x.suite * sr) : x.b.length + Math.round(0.12 * sr); }
    if (l.length === 1) return { buf: l[0].b, at: [0] };
    const b = ac.createBuffer(Math.max(...l.map((x) => x.b.numberOfChannels)), n, sr);
    for (let k = 0; k < b.numberOfChannels; k++) {
      const y = b.getChannelData(k);
      l.forEach((x, i) => { const d = x.b.getChannelData(Math.min(k, x.b.numberOfChannels - 1)), o = at[i]; for (let j = 0; j < d.length; j++) y[o + j] = Math.max(-0.98, Math.min(0.98, y[o + j] + d[j])); });
    }
    return { buf: b, at: at.map((x) => x / sr) };
  }

  // Son chargé, réplique d'Iris choisie et préparée par sa voix avant le début
  async function preparer(e, autour = true) {
    let buf = await son(e.no);
    if (!buf) return null;
    let re = null, devant = [];
    if (e.reactions && e.reactions.length && S("radio.iris", true) !== false && Math.random() < A.chanceIris()) {
      const dites = mem.get("radio.dites", []) || [], l = e.reactions.filter((r) => r.t > 0 && r.t <= buf.duration + 0.5);
      re = pick(l.filter((r) => !dites.includes(r.texte)).length ? l.filter((r) => !dites.includes(r.texte)) : l) || null;
      // L'IA recherchée : une fois sur deux, elle accuse sa cousine, à son dernier instant de l'épisode
      const co = e.genre === "recherche" && re && Math.random() < 0.5 ? A.cousine() : [];
      if (co.length) re = { t: Math.max(...l.map((r) => r.t)), texte: pick(co.filter((x) => !dites.includes(x)).length ? co.filter((x) => !dites.includes(x)) : co) };
      const fin = e.genre === "recherche" && l.length ? A.fin() : [];
      if (fin.length) re = { t: Math.max(...l.map((r) => r.t)), texte: pick(fin.filter((x) => !dites.includes(x)).length ? fin.filter((x) => !dites.includes(x)) : fin) };
      if (re) prepareVoice([{ text: re.texte }], 1);
    }
    if (autour && e.genre !== "jingle") {
      // Son annonce coupe déjà la musique : pas d'autre phrase devant
      const ou = ouverture(e.genre), av = e.genre !== "histoire" && Math.random() < (ou ? 0.15 : 0.45) && transition("avant", e.genre), ap = Math.random() < 0.25 && transition("apres", e.genre);
      const piece = async (x) => { const b = x && await son(x.no).catch(() => null); return b ? { b, suite: x.suite } : null; };
      const a = await piece(av), o = await piece(ou), z = await piece(ap), nu = { b: buf }, l = [a, o, nu, z].filter(Boolean), r = coller(l);
      buf = r.buf; devant = [av, ou].filter(Boolean).map((x) => x.titre);
      if (re) re = { ...re, t: re.t + r.at[l.indexOf(nu)] };
    }
    return { e, buf, re, devant };
  }

  // ---------------------------------------------------------------- lecture
  const pos = () => (c && c.src ? c.ac.currentTime - c.t0 : c ? c.pos : 0);
  function jouer() {
    if (!c || c.src) return;
    const s = c.ac.createBufferSource(), moi = c;
    s.buffer = c.buf; s.connect(c.g); c.src = s; c.t0 = c.ac.currentTime - c.pos;
    s.onended = () => { if (c === moi && c.src === s) finir("fin"); };
    s.start(0, c.pos);
  }
  function suspendre() { if (!c || !c.src) return; const s = c.src; c.pos = pos(); c.src = null; try { s.stop(); } catch {} }
  function niveau(v, s = 0.25) { if (c) { const g = c.g.gain, t = c.ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(Math.max(0.0001, volume() * v), t + s); } }

  async function passer(p, apres = null) {
    if (!p || c) return false;
    const ac = audioCtx(), g = ac.createGain();
    const niv = A.chaud() ? "tendu" : "seul";
    g.gain.value = Math.max(0.0001, volume() * NIVEAU[niv]); g.connect(ac.destination);
    for (const n of (A.externe && A.externe()) || []) g.connect(n); // communication externe : tes équipiers l'entendent aussi ; et les clips vidéo
    c = { ...p, ac, g, pos: 0, src: null, t0: 0, apres, niv, parole: 0, occupe: false, debut: performance.now() };
    noter(p.e);
    A.panneau(p.e);
    jouer();
    c.t = setInterval(suivre, 80);
    console.log(`[radio] ${p.e.genre} : ${p.e.titre}${p.devant && p.devant.length ? ` (devant : ${p.devant.join(" + ")})` : ""}`);
    return true;
  }
  // Dix fois par seconde : réaction d'Iris à son instant, et le niveau qui convient au moment
  function suivre() {
    if (!c || c.occupe) return;
    // En pause parce que tu discutes avec Iris : l'épisode reprend quand le calme est revenu depuis une seconde
    if (c.pause) { if (!A.calme() || voixEnCours()) c.calme = 0; else if (!c.calme) c.calme = performance.now(); else if (performance.now() - c.calme > 1000) relancer(); return; }
    if (c.re && pos() >= c.re.t) { const re = c.re; c.re = null; if (!A.tendu()) return reponse(re); }
    // Il descend tout de suite, et attend une demi-seconde de silence pour remonter : pas de va-et-vient entre deux phrases
    const v = voixEnCours(), t = performance.now(), chaud = A.chaud();
    if (v) c.parole = t;
    const niv = v || t - c.parole < 500 ? (chaud ? "deux" : "voix") : chaud ? "tendu" : "seul";
    if (niv !== c.niv) { const monte = NIVEAU[niv] > NIVEAU[c.niv]; c.niv = niv; niveau(NIVEAU[niv], monte ? 0.7 : 0.12); }
    if (!v && !A.visible()) A.panneau(c.e); // une bulle d'Iris est passée : le panneau revient
  }
  async function reponse(re) {
    const moi = c;
    if (!(await H.nv.has(re.texte).catch(() => false)) || c !== moi || !A.libre(true)) return;
    c.occupe = true;
    if (re.geste === "baisse") niveau(0.15, 0.3); // elle baisse le son et parle par-dessus la musique de fond
    else suspendre();
    mem.set("radio.dites", [...(mem.get("radio.dites", []) || []), re.texte].slice(-40));
    await Promise.race([A.reagir(re.texte, re.geste), attendre(15000)]);
    if (c !== moi) return;
    c.occupe = false;
    if (re.geste === "coupe") return finir("iris");
    remonter(); A.panneau(c.e);
    if (pos() >= c.buf.duration - 0.05) return finir("fin");
    jouer();
  }
  function remonter() { c.niv = A.chaud() ? "tendu" : "seul"; niveau(NIVEAU[c.niv], 0.4); }
  function relancer() { c.pause = false; c.calme = 0; remonter(); A.panneau(c.e); jouer(); }
  // Fin, PASSER, « coupe la radio » : la musique reprend, sauf si tu l'as déjà relancée toi-même
  function finir(cause) {
    if (!c) return;
    const x = c; c = null; clearInterval(x.t);
    if (x.src) {
      const t = x.ac.currentTime, f = cause === "fin" ? 0.02 : 0.25;
      x.g.gain.cancelScheduledValues(t); x.g.gain.setValueAtTime(x.g.gain.value, t); x.g.gain.linearRampToValueAtTime(0.0001, t + f);
      try { x.src.onended = null; x.src.stop(t + f + 0.02); } catch {}
    }
    setTimeout(() => { try { x.g.disconnect(); } catch {} }, 600);
    A.fermer();
    chansons = 0; tirage = Math.random();
    if (cause !== "toi" && x.apres) x.apres();
  }

  // ---------------------------------------------------------------- entre deux chansons
  // voix : l'épisode a été demandé ou passé à la voix. La musique s'arrête et repart alors par Windows, pas par le compte Spotify
  let voix = false;
  const cmd = (a) => (voix ? H.mix.lecteur(a) : H.spotify.cmd(a)).catch((e) => ({ ok: false, msg: e.message }));
  async function reprendre(suivante) {
    await cmd(suivante ? "next" : "play");
    await attendre(1200);
    const s = await H.spotify.state().catch(() => null);
    if (s && s.ok && !s.playing && !c) await cmd("play");
  }
  // État de Spotify, lu toutes les 5 s par le mini-lecteur de l'en-tête
  function etat(s) {
    spotify = s && s.ok && !s.idle ? s : null; relie = !!s && s.ok !== false;
    if (c && spotify && spotify.playing && c.apres && performance.now() - c.debut > 2500) return finir("toi"); // tu as relancé la musique
    if (!spotify || !spotify.playing || !spotify.track || c) return;
    const k = spotify.track + "|" + spotify.artist;
    if (k !== piste) { if (piste) chansons++; piste = k; }
    const reste = spotify.duration * (1 - spotify.progress);
    if (!active() || arme || chansons + 1 < (sujet() ? 1 : chaque()) || spotify.duration < 20000 || reste > 14000 || reste < 1500) return;
    arme = Date.now(); viser(k).catch((e) => console.warn("[radio]", e.message)).finally(() => { arme = 0; });
  }
  async function viser(k) {
    if (!A.libre()) return;
    const e = duVecu() || choisir(), p = e && await preparer(e);
    if (!p) return;
    // Relit la position au dernier moment, puis coupe juste avant la fin de la chanson
    let s = await H.spotify.state(), reste = s.ok && s.playing ? s.duration * (1 - s.progress) : 0;
    if (reste > 3500) { await attendre(reste - 3000); s = await H.spotify.state(); reste = s.ok && s.playing ? s.duration * (1 - s.progress) : 0; }
    if (!s.ok || !s.playing) return;
    voix = false;
    const meme = s.track + "|" + s.artist === k;
    if (meme) await attendre(Math.max(0, reste - 650));
    else if (s.progress * s.duration > 6000) return; // chanson changée à la main entre-temps
    if (!A.libre() || !active()) return;
    const r = await cmd("pause");
    if (r && r.ok === false) return console.warn("[radio] Spotify n'a pas pris la pause :", r.msg);
    await passer(p, () => reprendre(meme));
  }

  // Tout de suite : à la voix ou depuis Réglages
  async function maintenant(genre = "", dit = false) {
    if (!pack) return { ok: false, msg: "Le pack de Fréquence Orbite n'est pas installé" };
    if (A.tendu()) return { ok: false, msg: "Pas de radio en plein danger, ni en approche" };
    if (c) finir("toi");
    const e = choisir(genre) || (genre === "histoire" && choisir("voisins")) || null, p = e && await preparer(e).catch(() => null);
    if (!p) return { ok: false, msg: "Aucun épisode à passer" };
    const s = await H.spotify.state().catch(() => null), joue = !!(s && s.ok && s.playing);
    voix = dit;
    if (joue) await cmd("pause");
    await passer(p, joue ? () => reprendre(false) : null);
    return { ok: true, titre: e.titre };
  }

  H.radio.onStatus((s) => { if (!s.travail) recharger(s); });
  recharger();
  bus.on("spotify-etat", etat);
  bus.on("settings", () => { if (c) { if (S("radio.enabled", true) === false) finir("arret"); else if (!c.occupe) niveau(NIVEAU[c.niv]); } });
  return {
    passe: (l) => active() && liste.some((e) => l.includes(e.no)), // un de ces épisodes peut-il s'entendre ici ?
    enCours: () => !!c, passer: (dit = false) => { if (dit) voix = true; finir("passe"); }, arreter: () => finir("arret"), taire: () => finir("toi"), maintenant, vecu,
    // Tu parles à Iris : l'épisode attend que vous ayez fini. Quand elle parle toute seule, il baisse (suivre)
    pause() { if (c && !c.occupe && !c.pause) { c.pause = true; c.calme = 0; suspendre(); } },
    essai: { etat: () => ({ pack, n: liste.length, relie, piste, chansons, arme, cours: c && { titre: c.e.titre, genre: c.e.genre, pos: pos(), pause: !!c.pause, occupe: c.occupe, re: c.re, niv: c.niv, vol: c.g.gain.value } }), choisir, sujet, duVecu, vecus, preparer, passer, transition, ouverture, chaque, compter: (n) => { chansons = n; } },
  };
}
