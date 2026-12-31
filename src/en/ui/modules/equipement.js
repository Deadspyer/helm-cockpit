// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fenêtre ÉQUIPEMENT d'un vaisseau du hangar : ses emplacements, ce qui est monté, ce que tu prévois d'acheter et où.
// Vaisseau de minage : le tableau des bonus et malus, sur la logique de ton Geststock. La mémoire est dans core/equip.js.
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { esc, norm, mem } from "../core/util.js";
import { store } from "../core/store.js";
import { toast, sheet, segmented, choose, keyboard, confirmHold } from "../core/ui.js";
import { lieux } from "../data/decks.js";
import * as EQ from "../core/equip.js";
import * as ST from "../core/stats.js";
import { BONUS, total, lourd, effets, fx, modOf, headOf, headsFor, signe } from "../core/fracture-calc.js";
import { BUTS, calcule, aligne, conseil, conseils, pourquoi } from "../core/minage-auto.js";
import { GADGETS, MODULES } from "../data/minage-equip.js";

const nb = (n) => Math.round(n).toLocaleString("en-GB");
const pl = (n) => (n > 1 ? "s" : "");
let ouverte = null; // une seule fenêtre à la fois

export async function ouvre(c, f, nom, vueCourses = false, ferme = () => {}) {
  if (ouverte) ouverte();
  let e = null, gad = "", actifs = false, prevu = false, prix = {}, vue = "", fiche = null, muette = "", dessine = () => {}, annule = null;
  sheet({
    title: "Loadout · " + nom, ico: "workshop", size: "full", cls: "hq-sheet", onClose: () => { ouverte = null; dessine = () => {}; ferme(); },
    body: (el, close) => {
      ouverte = close;
      el.innerHTML = `<p class="empty">Reading the slots…</p>`;
      EQ.lit(c, f).then((r) => {
        e = r; vue = vueCourses ? "courses" : e.mine ? "bonus" : "stats"; prevu = minePrevue();
        if (!e.slots.length) { el.innerHTML = `<p class="empty">No known slot for this ship.</p>`; return; }
        el.innerHTML = `<div class="hq-cols"><div class="hq-gauche"><div class="hq-slots scroll"></div><div class="hq-bas"></div></div><div class="hq-cote card"><div class="hq-haut"><div class="hq-onglets"></div><div class="hq-outils"></div></div><div class="hq-vue scroll"></div></div></div>`;
        onTap(el.querySelector(".hq-slots"), "[data-s]", (b) => piece(e.slots.find((s) => s.id === b.dataset.s)));
        onTap(el.querySelector(".hq-cote"), "[data-c]", (b) => cote(b.dataset.c));
        onTap(el.querySelector(".hq-bas"), "[data-o]", origine);
        const onglet = segmented(el.querySelector(".hq-onglets"), [...(e.mine ? [{ id: "bonus", label: "BONUS" }] : []), { id: "stats", label: "STATS" }, { id: "courses", label: "TO BUY" }], vue, (v) => { vue = v; dessine(); });
        dessine = () => {
          onglet(vue);
          el.querySelector(".hq-slots").innerHTML = emplacements();
          el.querySelector(".hq-bas").innerHTML = bas();
          el.querySelector(".hq-outils").innerHTML = vue === "bonus" ? outils() : "";
          el.querySelector(".hq-vue").innerHTML = vue === "bonus" ? bonus() : vue === "stats" ? stats() : achats();
        };
        dessine(); chiffre();
        ST.lit(f.slug).then((x) => { fiche = x; }, (x) => { muette = x.message; }).then(() => { if (el.isConnected && vue === "stats") dessine(); });
      }).catch((x) => { el.innerHTML = `<p class="empty">Slots unavailable: ${esc(x.message)}.</p>`; });
    },
  });
  const minePrevue = () => !!e.mine && e.slots.some((s) => s.prevu && (s.k === "minage" || s.k === "minemod"));
  // Après un changement : la fiche relue, et les prix des pièces prévues
  async function relit() { e = await EQ.lit(c, f); if (!minePrevue()) prevu = false; dessine(); chiffre(); }
  async function chiffre() {
    const noms = EQ.courses(e).map((x) => x.vente).filter((n) => !(n in prix));
    if (!noms.length) return;
    const r = await EQ.prix(noms, lieux(store.frame)).catch((x) => ({ ok: false, msg: x.message }));
    for (const n of noms) prix[n] = r.ok ? r.l[n] || null : undefined;
    if (!r.ok) toast("Prices: " + r.msg, "warn");
    dessine();
  }

  // ------------------------------------------------------------------ à gauche : les emplacements
  function emplacements() {
    return EQ.GROUPES.map(([k, titre, ico, sortes]) => {
      const l = e.slots.filter((s) => sortes.includes(s.k));
      if (!l.length) return "";
      const une = (s) => {
        const vide = !s.monte, seul = l.filter((x) => x.k === s.k).length < 2;
        const nom = s.k === "minemod" ? `MODULE ${s.j + 1}` : s.k === "minage" && e.mine ? "HEAD" : [k === "quantique" || k === "outil" ? EQ.SORTES[s.k].toUpperCase() : "", seul ? "" : s.p].filter(Boolean).join(" · ");
        const quoi = `<span>${esc(nom || "SIZE " + s.max)}</span>${nom && s.k !== "minemod" ? `<i>S${s.max}</i>` : ""}`;
        return `<button class="hq-s${s.monte !== s.o ? " mod" : ""}${s.prevu ? " prev" : ""}" data-s="${esc(s.id)}"${s.fixe ? " disabled" : ""}><small>${quoi}</small><b${vide ? ` class="vide"` : ""}>${vide ? (s.pas ? "with the planned head" : "empty") : esc(s.monte)}</b>${s.prevu ? `<em>${icon("cart")}${esc(s.prevu)}</em>` : ""}</button>`;
      };
      const rangs = k === "minage" && e.mine ? e.mine.seats.map((p, i) => `<div class="hq-poste">${p ? `<span>${p}</span>` : ""}${l.filter((s) => s.id.startsWith(`mine.${i}.`)).map(une).join("")}</div>`).join("") : `<div class="hq-grille${l.length > 1 && l.some((s) => s.p.length > 18) ? " large" : ""}">${l.map(une).join("")}</div>`;
      return `<section><div class="bp-sec">${icon(ico)}${titre}</div>${rangs}</section>`;
    }).join("") + `<p class="hq-note">This is your notebook: the game doesn't tell Helm what is fitted, and Helm changes nothing in the game. Slots and parts: fleetyards.net.</p>`;
  }

  // Sous les emplacements : ce qui diffère de l'origine, et le bouton pour y revenir (ou pour annuler ce retour)
  function bas() {
    const { changes: m, prevus: p } = EQ.ecarts(e);
    if (!m && !p) return annule ? `<span>Everything is stock.</span><button class="btn ghost" data-o="annule">${icon("back")}<span>Put mine back</span></button>` : "";
    return `<span>${[m ? `${m} part${pl(m)} changed from the original${pl(m)}` : "", p ? `${p} to buy` : ""].filter(Boolean).join(" · ")}</span><button class="btn ghost" data-o="origine">${icon("refresh")}<span>Stock loadout</span></button>`;
  }
  async function origine(b) {
    if (b.dataset.o === "annule") { annule(); annule = null; toast("Your loadout is back", "ok"); return relit(); }
    const { changes: m, prevus: p } = EQ.ecarts(e);
    if (!(await confirmHold({ title: "Go back to the stock loadout?", ico: "refresh", danger: false, label: "Hold to go back", ms: 800,
      text: `${[m ? `${m} changed part${pl(m)} ${m > 1 ? "go" : "goes"} back to the original${pl(m)}` : "", p ? `${p} ${p > 1 ? "planned purchases leave" : "planned purchase leaves"} your list` : ""].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase())}. Helm changes nothing in the game, this is your notebook.` }))) return;
    annule = EQ.origine(e); prevu = false;
    toast("Stock loadout", "ok");
    await relit();
  }

  // ------------------------------------------------------------------ à droite : bonus et malus
  function outils() {
    const act = EQ.lasers(e, prevu).some((x) => x.mods.some((m) => (modOf(m) || {}).active));
    return `<button class="btn primary small" data-c="auto">${icon("cog")}<span>Auto calc</span></button><button class="btn ghost small" data-c="gadget">${icon("cube")}<span>${gad ? esc(gad) : "Gadget"}</span></button>
      ${act ? `<button class="btn ${actifs ? "primary" : "ghost"} small" data-c="actifs">${icon("bolt")}<span>Actives</span></button>` : ""}
      ${minePrevue() ? `<button class="btn ${prevu ? "primary" : "ghost"} small" data-c="prevu">${icon("cart")}<span>${prevu ? "Planned" : "Fitted"}</span></button>` : ""}`;
  }
  function bonus() {
    const l = EQ.lasers(e, prevu), t = total(l, gad, actifs), multi = l.length > 1, col = multi ? [...t.lasers, t] : [t];
    // Une ligne sans effet nulle part ne prend pas la place d'une qui compte
    const rien = BONUS.filter(([k]) => col.every((x) => Math.abs(x[k] - 1) < 5e-4));
    const val = (x, k, s) => { const v = Math.round((x[k] - 1) * 1000) / 10; return `<td class="num${!v ? " nul" : v * s > 0 ? " ok" : " bad"}">${v ? signe(v) : "—"}</td>`; };
    return `<table class="hq-tab"><thead><tr><th></th>${multi ? e.mine.seats.map((s) => `<th>${s}</th>`).join("") + "<th>TOGETHER</th>" : "<th></th>"}</tr></thead><tbody>
        <tr><th>Fracture</th>${col.map((x) => `<td class="num fort">${nb(x.power)}</td>`).join("")}</tr>
        <tr><th>Minimum</th>${col.map((x) => `<td class="num">${nb(x.min)}</td>`).join("")}</tr>
        <tr><th>Extraction</th>${col.map((x) => `<td class="num">${x.extr ? nb(x.extr) : "?"}</td>`).join("")}</tr>
        ${BONUS.filter((b) => !rien.includes(b)).map(([k, n, s]) => `<tr><th>${n}</th>${col.map((x) => val(x, k, s)).join("")}</tr>`).join("")}</tbody></table>
      <div class="hq-lourd"><span>HEAVIEST ROCK${multi ? ", ALL 3 TOGETHER" : ""}</span>${[0, 25, 50, 75].map((r) => `<div><b class="num">${nb(lourd(t, r))}</b><small>resistance ${r}%</small></div>`).join("")}</div>
      ${rien.length ? `<p class="hq-sans">No effect: ${rien.map((b) => b[1].toLowerCase()).join(", ")}.</p>` : ""}`;
  }
  // ------------------------------------------------------------------ à droite : les stats du vaisseau avec ces pièces
  const compte = (quoi) => ST.calcule(fiche, e.slots.filter((s) => !s.pas), quoi);
  function stats() {
    if (!fiche) return `<p class="empty">${muette ? "Stats unavailable: " + esc(muette) + "." : "Reading the figures…"}</p>`;
    const { changes: m, prevus: p } = EQ.ecarts(e), C = [compte((s) => s.o)], T = ["STOCK"]; if (m) { C.push(compte((s) => s.monte)); T.push("FITTED"); } if (p) { C.push(compte((s) => s.prevu || s.monte)); T.push("PLANNED"); }
    const der = C[C.length - 1], n = der.nbBou - der.actifs;
    return `<table class="hq-tab hq-st">${C.length > 1 ? `<thead><tr><th></th>${T.map((t) => `<th>${t}</th>`).join("")}</tr></thead>` : ""}${ST.groupes(C).map((g) => `<tbody><tr class="hq-tg"><th colspan="${C.length + 1}">${icon(g.ico)}${g.titre}</th></tr>${g.l.map((l) => `<tr><th>${l.nom}</th>${l.cases.map((c) => `<td class="num ${c.c}">${c.t}</td>`).join("")}</tr>`).join("")}</tbody>`).join("")}</table>
      <div class="hq-lourd"><span>THE SHIP ITSELF</span>${ST.fixes(fiche).map(([k, v]) => `<div><b class="num">${v}</b><small>${k}</small></div>`).join("")}</div>
      ${n > 0 ? `<p class="hq-sans">${n > 1 ? `${n} shields are backups: not counted.` : "One shield is a backup: not counted."}</p>` : ""}${der.sans.length ? `<p class="hq-sans">No figures, not counted: ${[...new Set(der.sans)].map(esc).join(", ")}.</p>` : ""}
      <p class="hq-note">Worked out by Helm from the fleetyards.net pages. The signatures are a rough guide: in game, they follow your power distribution.</p>`;
  }
  async function cote(a) {
    if (a === "auto") return auto();
    if (a === "gadget") {
      const r = await choose({ title: "Gadget placed on the rock", value: gad || "_", ico: "cube", items: [{ id: "_", label: "None" }, ...GADGETS.map((g) => ({ id: g.id, label: g.id, sub: fx(g) }))] });
      if (r != null) gad = r === "_" ? "" : r;
    } else if (a === "actifs") actifs = !actifs; else if (a === "prevu") prevu = !prevu;
    else if (a.startsWith("monte:")) return fait(EQ.courses(e).find((x) => x.vente === a.slice(6)));
    else if (a.startsWith("retire:")) { const x = EQ.courses(e).find((o) => o.vente === a.slice(7)); if (x) EQ.prevoit(e, x.slots, ""); return relit(); }
    dessine();
  }
  async function fait(x) {
    if (!x) return;
    if (!EQ.monte(e, x.slots, x.n)) toast("Fit the planned head first: the current one doesn't have this slot", "warn"); else toast(`${x.n}: noted as fitted`, "ok");
    await relit();
  }

  // ------------------------------------------------------------------ le calcul automatique : trois équipements, un par but
  function auto() {
    const sh = e.mine, multi = sh.seats.length > 1, monte = EQ.monteMinage(e);
    let seul = multi && ((mem.get("minage.on", {}) || {})[sh.id] || sh.seats).length < 2, boutique = true, ventes = null, l = [];
    sheet({
      title: "Auto calculation · " + nom, ico: "cog", size: "full", cls: "hq-auto",
      body: (el, close) => {
        el.innerHTML = `<div class="hq-a-haut">${multi ? '<div class="qui"></div>' : ""}<div class="quoi"></div><p>Based on the game's figures and the community's formula. Active modules not counted.</p></div><div class="hq-a-cols"></div>`;
        const permis = (id) => !boutique || !ventes || !!(ventes[id + " Module"] || ventes[id + " Mining Laser"]);
        const montre = () => {
          const un = (f) => total(seul ? [f[0]] : f), avant = un(monte);
          el.querySelector(".hq-a-cols").innerHTML = l.map((x, i) => {
            const t = un(x.fits), faut = EQ.manque(e, x.fits), prixDe = (p) => (ventes && ventes[p.vente] ? ventes[p.vente].offres[0].prix : 0), somme = faut.reduce((s, p) => s + prixDe(p), 0), sans = faut.filter((p) => !prixDe(p)).length;
            const lignes = [["Fracture power", nb(avant.power), nb(t.power), t.power - avant.power], ["Rock at 50% resistance", nb(lourd(avant, 50)), nb(lourd(t, 50)), lourd(t, 50) - lourd(avant, 50)], ["Extraction", nb(avant.extr), nb(t.extr), t.extr - avant.extr],
              ...BONUS.filter(([k]) => ["win", "rate", "inst", "inert"].includes(k)).map(([k, n, s]) => [n, signe((avant[k] - 1) * 100), signe((t[k] - 1) * 100), (t[k] - avant[k]) * s])];
            const mods = (m) => [...new Set(m)].filter(Boolean).map((id) => { const c = m.filter((y) => y === id).length; return (c > 1 ? c + " × " : "") + esc(id); }).join(", ");
            return `<section class="card"><header><h3>${x.b.nom}</h3><small>${x.b.dit}</small></header>
              <div class="hq-a-postes">${x.fits.map((f, k) => `<div>${sh.seats[k] ? `<i>${sh.seats[k]}</i>` : ""}<b>${esc(f.head)}</b><span>${mods(f.mods) || "no module"}</span></div>`).join("")}</div>
              <div class="hq-cmp">${lignes.map((r) => `<span>${r[0]}</span><i class="num">${r[1]}</i><b class="num ${Math.abs(r[3]) < 5e-4 ? "" : r[3] > 0 ? "ok" : "bad"}">${r[2]}</b>`).join("")}</div>
              <footer><p>${!faut.length ? "That's already what you have." : `<b class="num">${ventes ? nb(somme) + " aUEC" : "…"}</b>${faut.length} part${pl(faut.length)}${ventes && sans ? `, ${sans} of them not in shops` : ""}`}</p>
              <button class="btn ghost" data-m="${i}"${faut.length ? "" : " disabled"}>${icon("check")}<span>It's fitted</span></button><button class="btn primary" data-p="${i}"${faut.length ? "" : " disabled"}>${icon("cart")}<span>To buy</span></button></footer></section>`;
          }).join("");
        };
        const refait = () => { l = BUTS.map((b) => ({ b, fits: aligne(calcule(sh, b.id, permis, seul).fits, monte) })); montre(); };
        if (multi) segmented(el.querySelector(".qui"), [{ id: "0", label: "TOGETHER" }, { id: "1", label: "ONE ROCK EACH" }], seul ? "1" : "0", (v) => { seul = v === "1"; refait(); });
        segmented(el.querySelector(".quoi"), [{ id: "1", label: "IN SHOPS" }, { id: "0", label: "ALL PARTS" }], "1", (v) => { boutique = v === "1"; refait(); });
        refait();
        EQ.prix([...headsFor(sh).map((h) => h.id + " Mining Laser"), ...MODULES.map((m) => m.id + " Module")], lieux(store.frame)).then((r) => { if (!r.ok) throw new Error(r.msg); ventes = r.l; if (el.isConnected) refait(); }).catch((x) => { ventes = null; toast("Prices: " + x.message, "warn"); });
        onTap(el.querySelector(".hq-a-cols"), "[data-p],[data-m]", async (b) => {
          const deja = b.dataset.m != null, x = l[Number(deja ? b.dataset.m : b.dataset.p)];
          EQ.minageEntier(e, x.fits, deja);
          prevu = !deja; if (!deja) vue = "courses";
          toast(deja ? "Noted as fitted" : "Added to your shopping list", "ok");
          close(); await relit();
        });
      },
    });
  }

  // ------------------------------------------------------------------ à droite : à acheter
  function achats() {
    const l = EQ.courses(e);
    if (!l.length) return `<div class="empty">${icon("cart")}<p>Nothing to buy. Tap a slot, choose a part, then “To buy”.</p></div>`;
    let somme = 0, sans = 0; const arrets = new Map();
    const lignes = l.map((x) => {
      const f = prix[x.vente], o = f && f.offres[0], p = f && f.pres;
      if (o) { somme += o.prix * x.nb; for (const y of new Map(f.offres.map((z) => [z.systeme + "|" + z.lieu, z]).reverse()).values()) { const k = y.systeme + "|" + y.lieu, a = arrets.get(k) || { lieu: y.lieu, systeme: y.systeme, n: 0, t: 0 }; a.n++; a.t += y.prix * x.nb; arrets.set(k, a); } } else sans++;
      const ou = (y) => `${esc(y.boutique === "Refinery Shop" ? "Refinery" : y.boutique)}, ${esc(y.lieu)}${y.systeme ? ` · ${esc(y.systeme)}` : ""}`;
      return `<div class="hq-a"><div class="hq-a-t"><b>${x.nb > 1 ? `${x.nb} × ` : ""}${esc(x.n)}</b><small>${o ? ou(o) : f === null ? "Not in shops: find it in game or craft it" : "Prices loading…"}</small>${p && p.lieu !== o.lieu ? `<small class="pres">Closer: ${nb(p.prix)}, ${ou(p)}</small>` : ""}</div><span class="num">${o ? nb(o.prix * x.nb) : "—"}</span>
        <button class="btn ok icon-only" data-c="monte:${esc(x.vente)}" aria-label="It's fitted">${icon("check")}</button><button class="btn ghost icon-only" data-c="retire:${esc(x.vente)}" aria-label="Remove">${icon("trash")}</button></div>`;
    }).join("");
    const a = [...arrets.values()].sort((x, y) => y.n - x.n || x.t - y.t)[0];
    return `${lignes}<div class="hq-total"><span>TOTAL AT THE BEST PRICE${sans && Object.keys(prix).length ? `, WITHOUT ${sans} PART${pl(sans).toUpperCase()}` : ""}</span><b class="num">${nb(somme)} aUEC</b></div>
      ${a && l.length > 1 && a.n > 1 ? `<p class="hq-arret">In a single stop: ${esc(a.lieu)}${a.systeme ? ` (${esc(a.systeme)})` : ""} sells ${a.n === l.length ? "everything" : `${a.n} of the ${l.length} parts`}, for ${nb(a.t)}.</p>` : ""}
      <p class="hq-note">Prices reported by players on UEX (uexcorp.space). ${icon("check")} once it's fitted.</p>`;
  }

  // ------------------------------------------------------------------ choisir une pièce
  async function piece(s) {
    if (!s) return;
    let l;
    try { l = await EQ.possibles(e, s); } catch (x) { toast("Parts unavailable: " + x.message, "warn"); return; }
    const freres = EQ.jumeaux(e, s), mine = s.k === "minage" && e.mine || s.k === "minemod", vente = (n) => EQ.enBoutique(s, n);
    // Module de minage : jugé avec la tête prévue s'il y en a une, sinon avec la tête montée
    const poste = mine ? Number(s.id.split(".")[1]) : 0, vise = !!s.pas || (s.k === "minemod" && !!(e.slots.find((x) => x.id === `mine.${poste}.tete`) || {}).prevu);
    const tete = s.k === "minemod" ? EQ.lasers(e, vise)[poste] : null, ici = tete && s.j < headOf(tete.head).slots, idee = ici ? conseil(tete, s.j, e.mine) : "";
    if (idee) l = [l[0], l.find((p) => p.n === idee), ...l.slice(1).filter((p) => p.n !== idee)];
    let choix = s.prevu || s.monte || idee, tous = false, cherche = "", offres = null;
    if (!l.some((p) => p.n === choix)) choix = l.length ? l[0].n : "";
    sheet({
      title: [EQ.SORTES[s.k] + (s.k === "minemod" ? ` ${s.j + 1}` : ""), s.k === "minemod" ? "" : `size ${s.max}`, freres.length > 1 ? s.p.toLowerCase() : ""].filter(Boolean).join(" · "), ico: (EQ.GROUPES.find((g) => g[3].includes(s.k)) || [])[2], size: "lg", cls: "hq-choix",
      body: (el, close) => {
        el.innerHTML = `<div class="hq-cols"><div class="hq-pieces"><button class="search-field">${icon("search")}<span>Search…</span></button><div class="hq-liste scroll"></div></div><div class="hq-detail"></div></div>`;
        const vu = () => l.filter((p) => !cherche || norm([p.n, p.c && EQ.GENRES[p.c], p.d, p.m].join(" ")).includes(norm(cherche)));
        const sous = (p) => (p.vide ? "No module" : p.h ? (p.h.size ? `${nb(p.h.power)} · min ${p.h.min}% · ${p.h.slots} module${pl(p.h.slots)}` : fx(p.h)) : [p.g && `Grade ${p.g}`, EQ.GENRES[p.c], p.d].filter(Boolean).join(" · "));
        const cher = (p) => { const o = offres && offres[vente(p.n)]; return o ? nb(o.offres[0].prix) : ""; };
        const liste = () => {
          const v = vu();
          el.querySelector(".hq-liste").innerHTML = v.map((p) => `<button class="hq-l${p.n === choix ? " on" : ""}" data-n="${esc(p.n)}"><span><b>${p.vide ? "Empty" : esc(p.n)}${p.h && p.h.active ? " <i>active</i>" : ""}</b><small>${esc(sous(p))}</small></span>${p.n === s.monte ? `<i class="pill ok">FITTED</i>` : p.n === s.prevu ? `<i class="pill acc">PLANNED</i>` : p.n && p.n === idee ? `<i class="pill acc">SUGGESTED</i>` : p.n && p.n === s.o ? `<i class="pill">STOCK</i>` : ""}<span class="num">${cher(p)}</span></button>`).join("") || `<p class="empty">Nothing by that name.</p>`;
        };
        const detail = () => {
          const p = l.find((x) => x.n === choix), cibles = tous ? freres : [s], o = offres && offres[vente(choix)];
          if (!p) { el.querySelector(".hq-detail").innerHTML = ""; return; }
          const monte = cibles.every((x) => x.monte === choix), prevue = !!choix && cibles.every((x) => x.prevu === choix);
          el.querySelector(".hq-detail").innerHTML = `<div class="hq-d-h"><h3>${p.vide ? "Empty" : esc(p.n)}</h3><small>${esc(p.h ? (p.h.active ? `Active module · ${p.h.uses} × ${p.h.secs} s` : p.h.size ? `Range ${p.h.opt} to ${p.h.far} m` : p.vide ? "" : "Passive module") : [p.m, sous(p)].filter(Boolean).join(" · "))}</small></div>
            <div class="hq-d-c scroll">${mine ? `${p.h ? `<div class="hq-fx">${effets(p.h).map((x) => `<span class="${x.c}">${x.nom} <b class="num">${signe(x.v)}</b></span>`).join("")}</div>` : ""}${avis(p)}${compare(cibles)}` : essaie(cibles)}
            ${p.vide ? "" : o ? `<div class="bp-sec">WHERE TO BUY IT</div>${o.offres.slice(0, mine ? 2 : 5).map((x) => `<div class="hq-o"><b class="num">${nb(x.prix)}</b><span>${esc(x.boutique === "Refinery Shop" ? "Refinery" : x.boutique)}, ${esc(x.lieu)}<small>${esc([x.planete, x.systeme].filter(Boolean).join(" · "))}${x.vieux ? " · old price" : ""}</small></span></div>`).join("")}` : `<p class="dim">${offres ? "Not in shops: find it in game or craft it." : "Prices loading…"}</p>`}</div>
            <div class="hq-d-b">${freres.length > 1 ? `<button class="btn ${tous ? "primary" : "ghost"}" data-f="tous">${icon("layers")}<span>${tous ? `All ${freres.length}` : "This one"}</span></button>` : ""}<span class="grow"></span>
              ${p.vide ? "" : `<button class="btn ghost" data-f="${prevue ? "retire" : "prevoit"}"${monte ? " disabled" : ""}>${icon("cart")}<span>${prevue ? "Remove" : "To buy"}</span></button>`}<button class="btn primary" data-f="monte"${monte ? " disabled" : ""}>${icon("check")}<span>It's fitted</span></button></div>`;
        };
        // Pourquoi ce module avec cette tête ; ou, pour une tête, les modules qui vont avec
        const avis = (p) => {
          if (ici) { const t = pourquoi(tete, s.j, e.mine, p.n); return t ? `<div class="hq-avis"><b>With ${esc(tete.head)}</b><span>${esc(t)}</span></div>` : ""; }
          if (!p.h || !p.h.size) return "";
          const c = conseils(p.n, e.mine);
          return `<div class="bp-sec">MATCHING MODULES</div>${c.l.map((x) => `<div class="hq-avis"><b>${esc(x.id)}</b><span>${esc(x.texte)}</span></div>`).join("") || "<p class=\"dim\">This head has no module slot.</p>"}${c.reste.length ? `<p class="hq-reste">Still to watch: ${c.reste.map((d) => `${d.nom} (${signe(d.v)})${d.gadget ? `, a ${esc(d.gadget.id)} gadget helps` : ""}`).join(" ; ")}.</p>` : ""}`;
        };
        // Avant → après, pour le poste touché (ou l'ensemble)
        const compare = (cibles) => {
          const i = poste, essai = Object.fromEntries(cibles.map((x) => [x.id, choix])), a = EQ.lasers(e, vise), b = EQ.lasers(e, vise, essai), un = (x) => (tous ? total(x, "", true) : total([x[i]], "", true)), x = un(a), y = un(b);
          const l = [["power", "Fracture power", 1], ["extr", "Extraction", 1]].map(([k, n]) => [n, nb(x[k]), nb(y[k]), y[k] - x[k]]).concat(BONUS.map(([k, n, d]) => [n, signe((x[k] - 1) * 100), signe((y[k] - 1) * 100), (y[k] - x[k]) * d])).filter((r) => Math.abs(r[3]) > 1e-6);
          return `<div class="bp-sec">${tous ? "ALL " + e.mine.seats.length + " TOGETHER" : e.mine.seats[i] ? "LASER " + e.mine.seats[i] : "YOUR LASER"}, WITH THIS PART</div>${l.length ? `<div class="hq-cmp">${l.map((r) => `<span>${r[0]}</span><i class="num">${r[1]}</i><b class="num ${r[3] > 0 ? "ok" : "bad"}">${r[2]}</b>`).join("")}</div>` : `<p class="dim">Nothing changes.</p>`}`;
        };
        // Le vaisseau avec cette pièce, à côté de ce qui est monté
        const essaie = (cibles) => {
          if (!fiche || !choix) return ""; const l = ST.ecarts(compte((x) => x.monte), compte((x) => (cibles.some((c) => c.id === x.id) ? choix : x.monte))), deja = cibles.every((x) => x.monte === choix); if (deja) return "";
          return `<div class="bp-sec">YOUR SHIP WITH ${cibles.length > 1 ? "THESE " + cibles.length + " PARTS" : "THIS PART"}</div>${l.length ? `<div class="hq-cmp">${l.map((r) => `<span>${r.nom}</span><i class="num">${r.avant}</i><b class="num ${r.c}">${r.apres}</b>`).join("")}</div>` : `<p class="dim">${fiche.de(s, choix) ? "Nothing changes." : "No figures for this part."}</p>`}`;
        };
        const tout = () => { liste(); detail(); };
        tout();
        const on = el.querySelector(".hq-l.on"); if (on) on.scrollIntoView({ block: "center" });
        EQ.prix(l.map((p) => vente(p.n)).filter(Boolean), lieux(store.frame)).then((r) => { offres = r.ok ? r.l : {}; if (el.isConnected) { const y = el.querySelector(".hq-liste").scrollTop; tout(); el.querySelector(".hq-liste").scrollTop = y; } }).catch(() => { offres = {}; });
        onTap(el, ".search-field", async () => { const r = await keyboard({ title: "Search", value: cherche, ico: "search", okLabel: "Search" }); if (r != null) { cherche = r; el.querySelector(".search-field span").textContent = r || "Search…"; liste(); } });
        onTap(el.querySelector(".hq-liste"), "[data-n]", (b) => { choix = b.dataset.n; for (const x of el.querySelectorAll(".hq-l")) x.classList.toggle("on", x === b); detail(); });
        onTap(el.querySelector(".hq-detail"), "[data-f]", async (b) => {
          const cibles = tous ? freres : [s], a = b.dataset.f;
          if (a === "tous") { tous = !tous; return detail(); }
          if (a === "monte") { if (!EQ.monte(e, cibles, choix)) { toast(`The fitted head doesn't have this slot: fit ${e.slots.find((x) => x.id === s.id.replace(/m\d$/, "tete")).prevu || "the other head"} first`, "warn"); return; } }
          else { EQ.prevoit(e, cibles, a === "prevoit" ? choix : ""); if (a === "prevoit") { prevu = !!mine || prevu; if (!mine) vue = "stats"; } }
          close(); await relit();
        });
      },
    });
  }
}
// Ce que la fiche du vaisseau en dit, sous son bouton
export function resume(c) {
  const p = EQ.nbPrevus(c), m = EQ.nbChanges(c);
  return [m ? `${m} part${pl(m)} changed from the original${pl(m)}` : "", p ? `${p} to buy` : ""].filter(Boolean).join(" · ");
}
