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

const nb = (n) => Math.round(n).toLocaleString("fr-FR");
const pl = (n) => (n > 1 ? "s" : "");
let ouverte = null; // une seule fenêtre à la fois

export async function ouvre(c, f, nom, vueCourses = false, ferme = () => {}) {
  if (ouverte) ouverte();
  let e = null, gad = "", actifs = false, prevu = false, prix = {}, vue = "", fiche = null, muette = "", dessine = () => {}, annule = null;
  sheet({
    title: "Loadout · " + nom, ico: "workshop", size: "full", cls: "hq-sheet", onClose: () => { ouverte = null; dessine = () => {}; ferme(); },
    body: (el, close) => {
      ouverte = close;
      el.innerHTML = `<p class="empty">Lecture des emplacements…</p>`;
      EQ.lit(c, f).then((r) => {
        e = r; vue = vueCourses ? "courses" : e.mine ? "bonus" : "stats"; prevu = minePrevue();
        if (!e.slots.length) { el.innerHTML = `<p class="empty">Aucun emplacement connu pour ce vaisseau.</p>`; return; }
        el.innerHTML = `<div class="hq-cols"><div class="hq-gauche"><div class="hq-slots scroll"></div><div class="hq-bas"></div></div><div class="hq-cote card"><div class="hq-haut"><div class="hq-onglets"></div><div class="hq-outils"></div></div><div class="hq-vue scroll"></div></div></div>`;
        onTap(el.querySelector(".hq-slots"), "[data-s]", (b) => piece(e.slots.find((s) => s.id === b.dataset.s)));
        onTap(el.querySelector(".hq-cote"), "[data-c]", (b) => cote(b.dataset.c));
        onTap(el.querySelector(".hq-bas"), "[data-o]", origine);
        const onglet = segmented(el.querySelector(".hq-onglets"), [...(e.mine ? [{ id: "bonus", label: "BONUS" }] : []), { id: "stats", label: "STATS" }, { id: "courses", label: "À ACHETER" }], vue, (v) => { vue = v; dessine(); });
        dessine = () => {
          onglet(vue);
          el.querySelector(".hq-slots").innerHTML = emplacements();
          el.querySelector(".hq-bas").innerHTML = bas();
          el.querySelector(".hq-outils").innerHTML = vue === "bonus" ? outils() : "";
          el.querySelector(".hq-vue").innerHTML = vue === "bonus" ? bonus() : vue === "stats" ? stats() : achats();
        };
        dessine(); chiffre();
        ST.lit(f.slug).then((x) => { fiche = x; }, (x) => { muette = x.message; }).then(() => { if (el.isConnected && vue === "stats") dessine(); });
      }).catch((x) => { el.innerHTML = `<p class="empty">Emplacements indisponibles : ${esc(x.message)}.</p>`; });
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
    if (!r.ok) toast("Prix : " + r.msg, "warn");
    dessine();
  }

  // ------------------------------------------------------------------ à gauche : les emplacements
  function emplacements() {
    return EQ.GROUPES.map(([k, titre, ico, sortes]) => {
      const l = e.slots.filter((s) => sortes.includes(s.k));
      if (!l.length) return "";
      const une = (s) => {
        const vide = !s.monte, seul = l.filter((x) => x.k === s.k).length < 2;
        const nom = s.k === "minemod" ? `MODULE ${s.j + 1}` : s.k === "minage" && e.mine ? "TÊTE" : [k === "quantique" || k === "outil" ? EQ.SORTES[s.k].toUpperCase() : "", seul ? "" : s.p].filter(Boolean).join(" · ");
        const quoi = `<span>${esc(nom || "TAILLE " + s.max)}</span>${nom && s.k !== "minemod" ? `<i>T${s.max}</i>` : ""}`;
        return `<button class="hq-s${s.monte !== s.o ? " mod" : ""}${s.prevu ? " prev" : ""}" data-s="${esc(s.id)}"${s.fixe ? " disabled" : ""}><small>${quoi}</small><b${vide ? ` class="vide"` : ""}>${vide ? (s.pas ? "avec la tête prévue" : "vide") : esc(s.monte)}</b>${s.prevu ? `<em>${icon("cart")}${esc(s.prevu)}</em>` : ""}</button>`;
      };
      const rangs = k === "minage" && e.mine ? e.mine.seats.map((p, i) => `<div class="hq-poste">${p ? `<span>${p}</span>` : ""}${l.filter((s) => s.id.startsWith(`mine.${i}.`)).map(une).join("")}</div>`).join("") : `<div class="hq-grille${l.length > 1 && l.some((s) => s.p.length > 18) ? " large" : ""}">${l.map(une).join("")}</div>`;
      return `<section><div class="bp-sec">${icon(ico)}${titre}</div>${rangs}</section>`;
    }).join("") + `<p class="hq-note">C'est ton carnet : le jeu ne dit pas à Helm ce qui est monté, et Helm ne change rien dans le jeu. Emplacements et pièces : fleetyards.net.</p>`;
  }

  // Sous les emplacements : ce qui diffère de l'origine, et le bouton pour y revenir (ou pour annuler ce retour)
  function bas() {
    const { changes: m, prevus: p } = EQ.ecarts(e);
    if (!m && !p) return annule ? `<span>Tout est d'origine.</span><button class="btn ghost" data-o="annule">${icon("back")}<span>Remettre le mien</span></button>` : "";
    return `<span>${[m ? `${m} pièce${pl(m)} changée${pl(m)}` : "", p ? `${p} à acheter` : ""].filter(Boolean).join(" · ")}</span><button class="btn ghost" data-o="origine">${icon("refresh")}<span>Loadout d'origine</span></button>`;
  }
  async function origine(b) {
    if (b.dataset.o === "annule") { annule(); annule = null; toast("Ton loadout est revenu", "ok"); return relit(); }
    const { changes: m, prevus: p } = EQ.ecarts(e);
    if (!(await confirmHold({ title: "Revenir au loadout d'origine ?", ico: "refresh", danger: false, label: "Maintenir pour revenir", ms: 800,
      text: `${[m ? `${m} pièce${pl(m)} changée${pl(m)} redevien${m > 1 ? "nent celles" : "t celle"} d'origine` : "", p ? `${p} ${p > 1 ? "achats prévus sortent" : "achat prévu sort"} de ta liste` : ""].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase())}. Helm ne change rien dans le jeu, c'est ton carnet.` }))) return;
    annule = EQ.origine(e); prevu = false;
    toast("Loadout d'origine", "ok");
    await relit();
  }

  // ------------------------------------------------------------------ à droite : bonus et malus
  function outils() {
    const act = EQ.lasers(e, prevu).some((x) => x.mods.some((m) => (modOf(m) || {}).active));
    return `<button class="btn primary small" data-c="auto">${icon("cog")}<span>Calcul auto</span></button><button class="btn ghost small" data-c="gadget">${icon("cube")}<span>${gad ? esc(gad) : "Gadget"}</span></button>
      ${act ? `<button class="btn ${actifs ? "primary" : "ghost"} small" data-c="actifs">${icon("bolt")}<span>Actifs</span></button>` : ""}
      ${minePrevue() ? `<button class="btn ${prevu ? "primary" : "ghost"} small" data-c="prevu">${icon("cart")}<span>${prevu ? "Prévu" : "Monté"}</span></button>` : ""}`;
  }
  function bonus() {
    const l = EQ.lasers(e, prevu), t = total(l, gad, actifs), multi = l.length > 1, col = multi ? [...t.lasers, t] : [t];
    // Une ligne sans effet nulle part ne prend pas la place d'une qui compte
    const rien = BONUS.filter(([k]) => col.every((x) => Math.abs(x[k] - 1) < 5e-4));
    const val = (x, k, s) => { const v = Math.round((x[k] - 1) * 1000) / 10; return `<td class="num${!v ? " nul" : v * s > 0 ? " ok" : " bad"}">${v ? signe(v) : "—"}</td>`; };
    return `<table class="hq-tab"><thead><tr><th></th>${multi ? e.mine.seats.map((s) => `<th>${s}</th>`).join("") + "<th>ENSEMBLE</th>" : "<th></th>"}</tr></thead><tbody>
        <tr><th>Fracturation</th>${col.map((x) => `<td class="num fort">${nb(x.power)}</td>`).join("")}</tr>
        <tr><th>Minimum</th>${col.map((x) => `<td class="num">${nb(x.min)}</td>`).join("")}</tr>
        <tr><th>Extraction</th>${col.map((x) => `<td class="num">${x.extr ? nb(x.extr) : "?"}</td>`).join("")}</tr>
        ${BONUS.filter((b) => !rien.includes(b)).map(([k, n, s]) => `<tr><th>${n}</th>${col.map((x) => val(x, k, s)).join("")}</tr>`).join("")}</tbody></table>
      <div class="hq-lourd"><span>ROCHER LE PLUS LOURD${multi ? ", LES 3 ENSEMBLE" : ""}</span>${[0, 25, 50, 75].map((r) => `<div><b class="num">${nb(lourd(t, r))}</b><small>résistance ${r} %</small></div>`).join("")}</div>
      ${rien.length ? `<p class="hq-sans">Sans effet : ${rien.map((b) => b[1].toLowerCase()).join(", ")}.</p>` : ""}`;
  }
  // ------------------------------------------------------------------ à droite : les stats du vaisseau avec ces pièces
  const compte = (quoi) => ST.calcule(fiche, e.slots.filter((s) => !s.pas), quoi);
  function stats() {
    if (!fiche) return `<p class="empty">${muette ? "Stats indisponibles : " + esc(muette) + "." : "Lecture des chiffres…"}</p>`;
    const { changes: m, prevus: p } = EQ.ecarts(e), C = [compte((s) => s.o)], T = ["D'ORIGINE"]; if (m) { C.push(compte((s) => s.monte)); T.push("MONTÉ"); } if (p) { C.push(compte((s) => s.prevu || s.monte)); T.push("PRÉVU"); }
    const der = C[C.length - 1], n = der.nbBou - der.actifs;
    return `<table class="hq-tab hq-st">${C.length > 1 ? `<thead><tr><th></th>${T.map((t) => `<th>${t}</th>`).join("")}</tr></thead>` : ""}${ST.groupes(C).map((g) => `<tbody><tr class="hq-tg"><th colspan="${C.length + 1}">${icon(g.ico)}${g.titre}</th></tr>${g.l.map((l) => `<tr><th>${l.nom}</th>${l.cases.map((c) => `<td class="num ${c.c}">${c.t}</td>`).join("")}</tr>`).join("")}</tbody>`).join("")}</table>
      <div class="hq-lourd"><span>LE VAISSEAU LUI-MÊME</span>${ST.fixes(fiche).map(([k, v]) => `<div><b class="num">${v}</b><small>${k}</small></div>`).join("")}</div>
      ${n > 0 ? `<p class="hq-sans">${n > 1 ? `${n} boucliers sont de secours : pas comptés.` : "Un bouclier est de secours : pas compté."}</p>` : ""}${der.sans.length ? `<p class="hq-sans">Sans chiffres, pas compté : ${[...new Set(der.sans)].map(esc).join(", ")}.</p>` : ""}
      <p class="hq-note">Calculé par Helm d'après les fiches de fleetyards.net. Les signatures sont un ordre de grandeur : en jeu, elles suivent ta répartition d'énergie.</p>`;
  }
  async function cote(a) {
    if (a === "auto") return auto();
    if (a === "gadget") {
      const r = await choose({ title: "Gadget posé sur le rocher", value: gad || "_", ico: "cube", items: [{ id: "_", label: "Aucun" }, ...GADGETS.map((g) => ({ id: g.id, label: g.id, sub: fx(g) }))] });
      if (r != null) gad = r === "_" ? "" : r;
    } else if (a === "actifs") actifs = !actifs; else if (a === "prevu") prevu = !prevu;
    else if (a.startsWith("monte:")) return fait(EQ.courses(e).find((x) => x.vente === a.slice(6)));
    else if (a.startsWith("retire:")) { const x = EQ.courses(e).find((o) => o.vente === a.slice(7)); if (x) EQ.prevoit(e, x.slots, ""); return relit(); }
    dessine();
  }
  async function fait(x) {
    if (!x) return;
    if (!EQ.monte(e, x.slots, x.n)) toast("Monte d'abord la tête prévue : celle d'aujourd'hui n'a pas cet emplacement", "warn"); else toast(`${x.n} : noté comme monté`, "ok");
    await relit();
  }

  // ------------------------------------------------------------------ le calcul automatique : trois équipements, un par but
  function auto() {
    const sh = e.mine, multi = sh.seats.length > 1, monte = EQ.monteMinage(e);
    let seul = multi && ((mem.get("minage.on", {}) || {})[sh.id] || sh.seats).length < 2, boutique = true, ventes = null, l = [];
    sheet({
      title: "Calcul automatique · " + nom, ico: "cog", size: "full", cls: "hq-auto",
      body: (el, close) => {
        el.innerHTML = `<div class="hq-a-haut">${multi ? '<div class="qui"></div>' : ""}<div class="quoi"></div><p>D'après les chiffres du jeu et le calcul de la communauté. Modules actifs non comptés.</p></div><div class="hq-a-cols"></div>`;
        const permis = (id) => !boutique || !ventes || !!(ventes[id + " Module"] || ventes[id + " Mining Laser"]);
        const montre = () => {
          const un = (f) => total(seul ? [f[0]] : f), avant = un(monte);
          el.querySelector(".hq-a-cols").innerHTML = l.map((x, i) => {
            const t = un(x.fits), faut = EQ.manque(e, x.fits), prixDe = (p) => (ventes && ventes[p.vente] ? ventes[p.vente].offres[0].prix : 0), somme = faut.reduce((s, p) => s + prixDe(p), 0), sans = faut.filter((p) => !prixDe(p)).length;
            const lignes = [["Fracturation", nb(avant.power), nb(t.power), t.power - avant.power], ["Rocher à 50 % de résistance", nb(lourd(avant, 50)), nb(lourd(t, 50)), lourd(t, 50) - lourd(avant, 50)], ["Extraction", nb(avant.extr), nb(t.extr), t.extr - avant.extr],
              ...BONUS.filter(([k]) => ["win", "rate", "inst", "inert"].includes(k)).map(([k, n, s]) => [n, signe((avant[k] - 1) * 100), signe((t[k] - 1) * 100), (t[k] - avant[k]) * s])];
            const mods = (m) => [...new Set(m)].filter(Boolean).map((id) => { const c = m.filter((y) => y === id).length; return (c > 1 ? c + " × " : "") + esc(id); }).join(", ");
            return `<section class="card"><header><h3>${x.b.nom}</h3><small>${x.b.dit}</small></header>
              <div class="hq-a-postes">${x.fits.map((f, k) => `<div>${sh.seats[k] ? `<i>${sh.seats[k]}</i>` : ""}<b>${esc(f.head)}</b><span>${mods(f.mods) || "sans module"}</span></div>`).join("")}</div>
              <div class="hq-cmp">${lignes.map((r) => `<span>${r[0]}</span><i class="num">${r[1]}</i><b class="num ${Math.abs(r[3]) < 5e-4 ? "" : r[3] > 0 ? "ok" : "bad"}">${r[2]}</b>`).join("")}</div>
              <footer><p>${!faut.length ? "C'est déjà ce que tu as." : `<b class="num">${ventes ? nb(somme) + " aUEC" : "…"}</b>${faut.length} pièce${pl(faut.length)}${ventes && sans ? `, dont ${sans} hors boutique` : ""}`}</p>
              <button class="btn ghost" data-m="${i}"${faut.length ? "" : " disabled"}>${icon("check")}<span>C'est monté</span></button><button class="btn primary" data-p="${i}"${faut.length ? "" : " disabled"}>${icon("cart")}<span>À acheter</span></button></footer></section>`;
          }).join("");
        };
        const refait = () => { l = BUTS.map((b) => ({ b, fits: aligne(calcule(sh, b.id, permis, seul).fits, monte) })); montre(); };
        if (multi) segmented(el.querySelector(".qui"), [{ id: "0", label: "ENSEMBLE" }, { id: "1", label: "CHACUN SON ROCHER" }], seul ? "1" : "0", (v) => { seul = v === "1"; refait(); });
        segmented(el.querySelector(".quoi"), [{ id: "1", label: "EN BOUTIQUE" }, { id: "0", label: "TOUTES LES PIÈCES" }], "1", (v) => { boutique = v === "1"; refait(); });
        refait();
        EQ.prix([...headsFor(sh).map((h) => h.id + " Mining Laser"), ...MODULES.map((m) => m.id + " Module")], lieux(store.frame)).then((r) => { if (!r.ok) throw new Error(r.msg); ventes = r.l; if (el.isConnected) refait(); }).catch((x) => { ventes = null; toast("Prix : " + x.message, "warn"); });
        onTap(el.querySelector(".hq-a-cols"), "[data-p],[data-m]", async (b) => {
          const deja = b.dataset.m != null, x = l[Number(deja ? b.dataset.m : b.dataset.p)];
          EQ.minageEntier(e, x.fits, deja);
          prevu = !deja; if (!deja) vue = "courses";
          toast(deja ? "Noté comme monté" : "Ajouté à ta liste de courses", "ok");
          close(); await relit();
        });
      },
    });
  }

  // ------------------------------------------------------------------ à droite : à acheter
  function achats() {
    const l = EQ.courses(e);
    if (!l.length) return `<div class="empty">${icon("cart")}<p>Rien à acheter. Touche un emplacement, choisis une pièce, puis « À acheter ».</p></div>`;
    let somme = 0, sans = 0; const arrets = new Map();
    const lignes = l.map((x) => {
      const f = prix[x.vente], o = f && f.offres[0], p = f && f.pres;
      if (o) { somme += o.prix * x.nb; for (const y of new Map(f.offres.map((z) => [z.systeme + "|" + z.lieu, z]).reverse()).values()) { const k = y.systeme + "|" + y.lieu, a = arrets.get(k) || { lieu: y.lieu, systeme: y.systeme, n: 0, t: 0 }; a.n++; a.t += y.prix * x.nb; arrets.set(k, a); } } else sans++;
      const ou = (y) => `${esc(y.boutique === "Refinery Shop" ? "Raffinerie" : y.boutique)}, ${esc(y.lieu)}${y.systeme ? ` · ${esc(y.systeme)}` : ""}`;
      return `<div class="hq-a"><div class="hq-a-t"><b>${x.nb > 1 ? `${x.nb} × ` : ""}${esc(x.n)}</b><small>${o ? ou(o) : f === null ? "Pas en boutique : à trouver en jeu ou à fabriquer" : "Prix en cours…"}</small>${p && p.lieu !== o.lieu ? `<small class="pres">Plus près : ${nb(p.prix)}, ${ou(p)}</small>` : ""}</div><span class="num">${o ? nb(o.prix * x.nb) : "—"}</span>
        <button class="btn ok icon-only" data-c="monte:${esc(x.vente)}" aria-label="C'est monté">${icon("check")}</button><button class="btn ghost icon-only" data-c="retire:${esc(x.vente)}" aria-label="Retirer">${icon("trash")}</button></div>`;
    }).join("");
    const a = [...arrets.values()].sort((x, y) => y.n - x.n || x.t - y.t)[0];
    return `${lignes}<div class="hq-total"><span>TOTAL AU MEILLEUR PRIX${sans && Object.keys(prix).length ? `, SANS ${sans} PIÈCE${pl(sans).toUpperCase()}` : ""}</span><b class="num">${nb(somme)} aUEC</b></div>
      ${a && l.length > 1 && a.n > 1 ? `<p class="hq-arret">En un seul arrêt : ${esc(a.lieu)}${a.systeme ? ` (${esc(a.systeme)})` : ""} vend ${a.n === l.length ? "tout" : `${a.n} pièces sur ${l.length}`}, pour ${nb(a.t)}.</p>` : ""}
      <p class="hq-note">Prix relevés par les joueurs sur UEX (uexcorp.space). ${icon("check")} quand c'est monté.</p>`;
  }

  // ------------------------------------------------------------------ choisir une pièce
  async function piece(s) {
    if (!s) return;
    let l;
    try { l = await EQ.possibles(e, s); } catch (x) { toast("Pièces indisponibles : " + x.message, "warn"); return; }
    const freres = EQ.jumeaux(e, s), mine = s.k === "minage" && e.mine || s.k === "minemod", vente = (n) => EQ.enBoutique(s, n);
    // Module de minage : jugé avec la tête prévue s'il y en a une, sinon avec la tête montée
    const poste = mine ? Number(s.id.split(".")[1]) : 0, vise = !!s.pas || (s.k === "minemod" && !!(e.slots.find((x) => x.id === `mine.${poste}.tete`) || {}).prevu);
    const tete = s.k === "minemod" ? EQ.lasers(e, vise)[poste] : null, ici = tete && s.j < headOf(tete.head).slots, idee = ici ? conseil(tete, s.j, e.mine) : "";
    if (idee) l = [l[0], l.find((p) => p.n === idee), ...l.slice(1).filter((p) => p.n !== idee)];
    let choix = s.prevu || s.monte || idee, tous = false, cherche = "", offres = null;
    if (!l.some((p) => p.n === choix)) choix = l.length ? l[0].n : "";
    sheet({
      title: [EQ.SORTES[s.k] + (s.k === "minemod" ? ` ${s.j + 1}` : ""), s.k === "minemod" ? "" : `taille ${s.max}`, freres.length > 1 ? s.p.toLowerCase() : ""].filter(Boolean).join(" · "), ico: (EQ.GROUPES.find((g) => g[3].includes(s.k)) || [])[2], size: "lg", cls: "hq-choix",
      body: (el, close) => {
        el.innerHTML = `<div class="hq-cols"><div class="hq-pieces"><button class="search-field">${icon("search")}<span>Rechercher…</span></button><div class="hq-liste scroll"></div></div><div class="hq-detail"></div></div>`;
        const vu = () => l.filter((p) => !cherche || norm([p.n, p.c && EQ.GENRES[p.c], p.d, p.m].join(" ")).includes(norm(cherche)));
        const sous = (p) => (p.vide ? "Aucun module" : p.h ? (p.h.size ? `${nb(p.h.power)} · min ${p.h.min} % · ${p.h.slots} module${pl(p.h.slots)}` : fx(p.h)) : [p.g && `Classe ${p.g}`, EQ.GENRES[p.c], p.d].filter(Boolean).join(" · "));
        const cher = (p) => { const o = offres && offres[vente(p.n)]; return o ? nb(o.offres[0].prix) : ""; };
        const liste = () => {
          const v = vu();
          el.querySelector(".hq-liste").innerHTML = v.map((p) => `<button class="hq-l${p.n === choix ? " on" : ""}" data-n="${esc(p.n)}"><span><b>${p.vide ? "Vide" : esc(p.n)}${p.h && p.h.active ? " <i>actif</i>" : ""}</b><small>${esc(sous(p))}</small></span>${p.n === s.monte ? `<i class="pill ok">MONTÉ</i>` : p.n === s.prevu ? `<i class="pill acc">PRÉVU</i>` : p.n && p.n === idee ? `<i class="pill acc">CONSEILLÉ</i>` : p.n && p.n === s.o ? `<i class="pill">D'ORIGINE</i>` : ""}<span class="num">${cher(p)}</span></button>`).join("") || `<p class="empty">Rien à ce nom.</p>`;
        };
        const detail = () => {
          const p = l.find((x) => x.n === choix), cibles = tous ? freres : [s], o = offres && offres[vente(choix)];
          if (!p) { el.querySelector(".hq-detail").innerHTML = ""; return; }
          const monte = cibles.every((x) => x.monte === choix), prevue = !!choix && cibles.every((x) => x.prevu === choix);
          el.querySelector(".hq-detail").innerHTML = `<div class="hq-d-h"><h3>${p.vide ? "Vide" : esc(p.n)}</h3><small>${esc(p.h ? (p.h.active ? `Module actif · ${p.h.uses} × ${p.h.secs} s` : p.h.size ? `Portée ${p.h.opt} à ${p.h.far} m` : p.vide ? "" : "Module passif") : [p.m, sous(p)].filter(Boolean).join(" · "))}</small></div>
            <div class="hq-d-c scroll">${mine ? `${p.h ? `<div class="hq-fx">${effets(p.h).map((x) => `<span class="${x.c}">${x.nom} <b class="num">${signe(x.v)}</b></span>`).join("")}</div>` : ""}${avis(p)}${compare(cibles)}` : essaie(cibles)}
            ${p.vide ? "" : o ? `<div class="bp-sec">OÙ L'ACHETER</div>${o.offres.slice(0, mine ? 2 : 5).map((x) => `<div class="hq-o"><b class="num">${nb(x.prix)}</b><span>${esc(x.boutique === "Refinery Shop" ? "Raffinerie" : x.boutique)}, ${esc(x.lieu)}<small>${esc([x.planete, x.systeme].filter(Boolean).join(" · "))}${x.vieux ? " · prix ancien" : ""}</small></span></div>`).join("")}` : `<p class="dim">${offres ? "Pas en boutique : à trouver en jeu ou à fabriquer." : "Prix en cours…"}</p>`}</div>
            <div class="hq-d-b">${freres.length > 1 ? `<button class="btn ${tous ? "primary" : "ghost"}" data-f="tous">${icon("layers")}<span>${tous ? `Les ${freres.length}` : "Celui-ci"}</span></button>` : ""}<span class="grow"></span>
              ${p.vide ? "" : `<button class="btn ghost" data-f="${prevue ? "retire" : "prevoit"}"${monte ? " disabled" : ""}>${icon("cart")}<span>${prevue ? "Retirer" : "À acheter"}</span></button>`}<button class="btn primary" data-f="monte"${monte ? " disabled" : ""}>${icon("check")}<span>C'est monté</span></button></div>`;
        };
        // Pourquoi ce module avec cette tête ; ou, pour une tête, les modules qui vont avec
        const avis = (p) => {
          if (ici) { const t = pourquoi(tete, s.j, e.mine, p.n); return t ? `<div class="hq-avis"><b>Avec ${esc(tete.head)}</b><span>${esc(t)}</span></div>` : ""; }
          if (!p.h || !p.h.size) return "";
          const c = conseils(p.n, e.mine);
          return `<div class="bp-sec">MODULES QUI VONT AVEC</div>${c.l.map((x) => `<div class="hq-avis"><b>${esc(x.id)}</b><span>${esc(x.texte)}</span></div>`).join("") || '<p class="dim">Cette tête n\'a pas d\'emplacement de module.</p>'}${c.reste.length ? `<p class="hq-reste">Reste à surveiller : ${c.reste.map((d) => `${d.nom} (${signe(d.v)})${d.gadget ? `, un gadget ${esc(d.gadget.id)} aide` : ""}`).join(" ; ")}.</p>` : ""}`;
        };
        // Avant → après, pour le poste touché (ou l'ensemble)
        const compare = (cibles) => {
          const i = poste, essai = Object.fromEntries(cibles.map((x) => [x.id, choix])), a = EQ.lasers(e, vise), b = EQ.lasers(e, vise, essai), un = (x) => (tous ? total(x, "", true) : total([x[i]], "", true)), x = un(a), y = un(b);
          const l = [["power", "Fracturation", 1], ["extr", "Extraction", 1]].map(([k, n]) => [n, nb(x[k]), nb(y[k]), y[k] - x[k]]).concat(BONUS.map(([k, n, d]) => [n, signe((x[k] - 1) * 100), signe((y[k] - 1) * 100), (y[k] - x[k]) * d])).filter((r) => Math.abs(r[3]) > 1e-6);
          return `<div class="bp-sec">${tous ? "LES " + e.mine.seats.length + " ENSEMBLE" : e.mine.seats[i] ? "LASER " + e.mine.seats[i] : "TON LASER"}, AVEC CETTE PIÈCE</div>${l.length ? `<div class="hq-cmp">${l.map((r) => `<span>${r[0]}</span><i class="num">${r[1]}</i><b class="num ${r[3] > 0 ? "ok" : "bad"}">${r[2]}</b>`).join("")}</div>` : `<p class="dim">Rien ne change.</p>`}`;
        };
        // Le vaisseau avec cette pièce, à côté de ce qui est monté
        const essaie = (cibles) => {
          if (!fiche || !choix) return ""; const l = ST.ecarts(compte((x) => x.monte), compte((x) => (cibles.some((c) => c.id === x.id) ? choix : x.monte))), deja = cibles.every((x) => x.monte === choix); if (deja) return "";
          return `<div class="bp-sec">TON VAISSEAU AVEC ${cibles.length > 1 ? "CES " + cibles.length + " PIÈCES" : "CETTE PIÈCE"}</div>${l.length ? `<div class="hq-cmp">${l.map((r) => `<span>${r.nom}</span><i class="num">${r.avant}</i><b class="num ${r.c}">${r.apres}</b>`).join("")}</div>` : `<p class="dim">${fiche.de(s, choix) ? "Rien ne change." : "Pas de chiffres pour cette pièce."}</p>`}`;
        };
        const tout = () => { liste(); detail(); };
        tout();
        const on = el.querySelector(".hq-l.on"); if (on) on.scrollIntoView({ block: "center" });
        EQ.prix(l.map((p) => vente(p.n)).filter(Boolean), lieux(store.frame)).then((r) => { offres = r.ok ? r.l : {}; if (el.isConnected) { const y = el.querySelector(".hq-liste").scrollTop; tout(); el.querySelector(".hq-liste").scrollTop = y; } }).catch(() => { offres = {}; });
        onTap(el, ".search-field", async () => { const r = await keyboard({ title: "Rechercher", value: cherche, ico: "search", okLabel: "Chercher" }); if (r != null) { cherche = r; el.querySelector(".search-field span").textContent = r || "Rechercher…"; liste(); } });
        onTap(el.querySelector(".hq-liste"), "[data-n]", (b) => { choix = b.dataset.n; for (const x of el.querySelectorAll(".hq-l")) x.classList.toggle("on", x === b); detail(); });
        onTap(el.querySelector(".hq-detail"), "[data-f]", async (b) => {
          const cibles = tous ? freres : [s], a = b.dataset.f;
          if (a === "tous") { tous = !tous; return detail(); }
          if (a === "monte") { if (!EQ.monte(e, cibles, choix)) { toast(`La tête montée n'a pas cet emplacement : monte d'abord ${e.slots.find((x) => x.id === s.id.replace(/m\d$/, "tete")).prevu || "l'autre tête"}`, "warn"); return; } }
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
  return [m ? `${m} pièce${pl(m)} changée${pl(m)}` : "", p ? `${p} à acheter` : ""].filter(Boolean).join(" · ");
}
