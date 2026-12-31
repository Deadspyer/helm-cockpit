// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// HANGAR › Réglages du vaisseau : son nom, ta répartition d'énergie, les écrans de son cockpit, sa soute et la page de COCKPIT à ouvrir.
// Rien n'est envoyé au jeu ici, sauf CHOISIR L'ÉCRAN, à bord : un appui, une commande.
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { esc, bus, mem, WEB } from "../core/util.js";
import { store } from "../core/store.js";
import { toast, sheet, segmented, choose, keyboard, numpad } from "../core/ui.js";
import { charge, titre, nomme } from "../core/flotte.js";
import { colonnes } from "./energie-colonnes.js";
import { SYS, plancher, cases, bloc, neutres, shipKey, pwBase, pwHabituel, pwLu, pwNoteLu, totalDe, sansTouche as sansCle } from "../core/vaisseau.js";
import { envoieEcran } from "../core/protocole.js";
import * as R from "../core/regle-vaisseau.js";
import * as C from "../core/cargo.js";
import { appelle } from "../core/soute-plan.js";
import { dessine as image, angleDe } from "./soute-dessin.js";
import { choisitModule, choisitPorte } from "./soute-choix.js";
const nomPage = (k) => (R.PAGES_BORD.find((p) => p[0] === k) || ["", ""])[1];
const regleE = (r) => ["scm", "nav"].some((m) => Object.values(r.energie[m] || {}).some((n) => n != null));
// Sur le bouton de la fiche : ce qui est réglé pour ce vaisseau
export function resume(m) {
  const r = R.regle(m), n = R.etapes(r).length;
  return [C.moduleNote(m), regleE(r) ? "Énergie" : "", n ? `${n} écran${n > 1 ? "s" : ""}` : "", r.page ? nomPage(r.page) : ""].filter(Boolean).join(" · ") || "Énergie, écrans, soute, nom";
}
// Tes autres vaisseaux, un par modèle → son modèle, ou null
async function autre(m) {
  const d = await charge().catch(() => null), l = new Map();
  if (d) for (const [f, nom] of [...d.vaisseaux.map((v) => [v.f, titre(v)]), ...d.prets.map((p) => [p.f, p.f.nom])]) if (f && f.jeu !== false && f.slug !== m && !l.has(f.slug)) l.set(f.slug, nom);
  if (!l.size) { toast("Pas d'autre vaisseau dans ton hangar", "warn"); return null; }
  const r = await choose({ title: "Copier ces réglages vers", ico: "copy", search: l.size > 12, items: [...l].map(([id, label]) => ({ id, label, sub: R.propre(id) ? "Déjà réglé, sera remplacé" : "", icon: "ship" })) });
  return r ? { id: r, nom: l.get(r) } : null;
}

// Pas de fiche d'énergie, ou pas de réseau : à bord, le jeu dit sa classe. Tu donnes alors ses colonnes toi-même
const aBord = (m) => { const b = pwBase.get() || {}; return m === R.modeleIci() && shipKey() !== "_" ? { classe: shipKey(), total: b.total || 0, cols: b.cols || [], ecrans: [], sans: [] } : null; };
// d, i : ton hangar et ton vaisseau dedans, pour son nom. i vide : un prêt, qui garde le nom de son modèle
export function ouvre({ m, nom, d, i }, ferme = () => {}) {
  let vue = "energie", fiche, cale = null; // fiche : undefined pendant la lecture, null sans fiche. cale : sa soute, null s'il n'en a pas
  sheet({
    title: "Réglages · " + nom, ico: "cog", size: "full", cls: "fv", onClose: ferme,
    body: (el, close) => {
      el.innerHTML = `<div class="fv-haut"><div class="fv-vue"></div><span class="grow"></span><div class="fv-act"></div></div><div class="fv-corps"></div>`;
      const corps = el.querySelector(".fv-corps"), haut = () => {
        const v = i == null ? null : d.vaisseaux[i];
        el.querySelector(".fv-act").innerHTML = `${v ? `<button class="btn fv-b" data-h="nom"><small>SON NOM</small><b>${esc(v.mien || v.petit || "À donner")}</b>${icon("edit")}</button>` : ""}
          <button class="btn ghost" data-h="copie">${icon("copy")}<span>Copier vers…</span></button>`;
      };
      const dessine = () => (vue === "energie" ? energie(corps, m, fiche, nom) : vue === "soute" ? soute(corps, cale) : vue === "page" ? pageInitiale(corps, m) : cockpit(corps, m, fiche, close));
      const onglets = () => { const a = el.querySelector(".fv-vue"), b = a.cloneNode(false); a.replaceWith(b); segmented(b, [{ id: "energie", label: "ÉNERGIE" }, { id: "ecrans", label: "ÉCRANS DU COCKPIT" }, ...(cale ? [{ id: "soute", label: "SOUTE" }] : []), { id: "page", label: "PAGE INITIALE" }], vue, (v) => { vue = v; corps._etat = null; dessine(); }); };
      onglets();
      onTap(el, "[data-h]", async (b) => {
        const a = b.dataset.h;
        if (a === "nom") {
          const v = d.vaisseaux[i], t = await keyboard({ title: "Le nom de ton " + v.nom, value: v.mien || v.petit || "", placeholder: v.nom, max: 24, ico: "ship" });
          if (t != null) { nomme(d, i, t.trim() === v.petit ? "" : t.trim()); el.closest(".sheet").querySelector(".sheet-title, h2, h3").textContent = "Réglages · " + titre(v); }
        } else if (a.startsWith("p:")) { R.note(m, "page", a.slice(2)); dessine();
        } else { const v = await autre(m); if (v) { R.copie(m, v.id); toast(`Copié vers ${v.nom}`, "ok"); } }
        haut();
      });
      haut(); dessine();
      R.energieDe(m).then((r) => { fiche = r || aBord(m); if (corps.isConnected && vue !== "soute") dessine(); });
      if (!WEB) window.helm.hangar.grilles(m).then((r) => { if (r && r.ok && C.montages(r).some((x) => x.scu) && corps.isConnected) { cale = r; onglets(); } }).catch(() => {});
    },
  });
}

// ------------------------------------------------------------------ la page de COCKPIT que Helm ouvre quand le vaisseau est prêt
function pageInitiale(el, m) {
  const x = R.regle(m).page, b = (k, n, c = "") => `<button class="dk-c${c}${x === k ? " on" : ""}" data-h="p:${k}">${n}</button>`;
  el.innerHTML = `<div class="fv-ini"><p>La page de COCKPIT que Helm ouvre quand ton vaisseau vient de démarrer.</p><div class="fv-pages">${R.PAGES_BORD.map(([k, n]) => b(k, n)).join("")}${b("", "RESTER SUR LA PAGE OÙ JE SUIS", " fv-rien")}</div></div>`;
}

// ------------------------------------------------------------------ sa soute : le module monté, la porte, et ce qui reste vide. Les mêmes réglages que dans CARGO
function soute(el, cale) {
  const s = (el._etat = el._etat && el._etat.s ? el._etat : { s: true, vue: -1, tour: mem.get("cargo.angle", 0) }), p = C.laSoute(cale), l = C.montages(cale), z = p.S[s.vue], porte = C.PORTES.find((x) => x[0] === p.porte) || C.PORTES[0];
  const vides = p.S.filter((x) => x.ferme).map((x) => (x.nom === "élévateur" ? "l'élévateur" : appelle(x)));
  el.innerHTML = `<div class="fv-c"><div class="cg-3d"><figure></figure>${z ? `<div class="cg-sur"><button class="btn" data-cg="loupe:-1">${icon("prev")}<span>TOUTE LA SOUTE</span></button><b>${esc(appelle(z).replace(/^./, (c) => c.toUpperCase()))}</b><em>${z.scu} SCU</em></div>` : ""}
      <div class="cg-sous"><button class="btn icon-only cg-tourne" data-cg="tourne" aria-label="Tourner la soute">${icon("refresh")}</button>${z ? `<button class="btn" data-cg="ferme:${s.vue}"><span>${z.ferme ? "Y METTRE DES CAISSES" : "NE RIEN Y METTRE"}</span></button>` : ""}</div></div>
    <div class="fv-cote"><div class="fv-reste"><small>CE QU'IL PORTE</small><b class="num">${p.total} SCU</b></div>
      ${l.length > 1 ? `<button class="btn fv-b fv-large" data-cg="module"><small>MODULE MONTÉ</small><b>${esc((l.find((x) => x.id === p.mod) || l[0]).nom)}</b>${icon("chevron")}</button>` : ""}
      ${p.total ? `<button class="btn fv-b fv-large" data-cg="porte"><small>PORTE</small><b>${porte[1]}</b>${icon("chevron")}</button>` : ""}
      ${vides.length ? `<p>Rien ne va dans : ${esc(vides.join(", "))}.</p>` : p.S.length > 1 ? "<p>Touche une partie de la soute pour ne rien y mettre.</p>" : ""}<p class="dim">LOGISTIQUE › CARGO range tes caisses avec ces réglages.</p></div></div>`;
  const f = el.querySelector("figure"), taille = [Math.max(300, f.clientWidth), Math.max(200, f.clientHeight)]; f.innerHTML = p.total || p.S.length ? image(p, [], { angle: (s.tour + angleDe(p.S)) % 4, loupe: z ? s.vue : -1, taille }) : `<p class="fv-vide">Sans module, ce vaisseau n'a pas de soute.</p>`;
  branche(el, "_s", () => onTap(el, "[data-cg]", (b) => el._s(b.dataset.cg)));
  el._s = async (d) => {
    const [a, i] = d.split(":");
    if (a === "loupe") s.vue = Number(i); else if (a === "tourne") { s.tour = (s.tour + 1) % 4; mem.set("cargo.angle", s.tour); } else if (a === "ferme") C.ferme(Number(i), cale);
    else if (a === "module") { await choisitModule(cale); s.vue = -1; } else if (a === "porte") await choisitPorte(cale);
    if (el.isConnected && el._etat === s) soute(el, cale);
  };
}

// ------------------------------------------------------------------ énergie : ce que tu veux, colonne par colonne, en SCM et en NAV
function energie(el, m, fiche, nom) {
  const s = (el._etat = el._etat && el._etat.e ? el._etat : { e: true, mode: "scm" });
  // Tes colonnes passent avant celles de la base
  const mienne = fiche && (mem.get("power.ships", {}) || {})[fiche.classe], recopie = !!(mienne && mienne.cols && mienne.cols.length), cfg = fiche && { ...(recopie ? mienne : fiche.cols.length ? fiche : { cols: neutres() }), total: totalDe(mienne, fiche) };
  if (!cfg) { el.innerHTML = `<p class="fv-vide">${fiche === undefined ? "Lecture de ses colonnes d'énergie…" : "Pas de fiche d'énergie pour ce vaisseau, ou pas de réseau. Monte à bord, puis reviens ici : tu pourras donner ses colonnes."}</p>`; return; }
  const garde = (k, n) => { const e = { ...R.regle(m).energie }; e[s.mode] = { ...(e[s.mode] || {}), [k]: n }; R.note(m, "energie", e); };
  const premier = (c, i) => cfg.cols.findIndex((x) => x.s === c.s) === i, touche = (c, i) => !!SYS[c.s] && !sansCle(SYS[c.s]) && premier(c, i) && !(c.s === "shd" && s.mode === "nav");
  // Sans touche dans le jeu : rien à envoyer. Helm y met ce que tu as lu dans le jeu, dans COCKPIT ou ici, sinon ce que le jeu met d'habitude
  const lue = (c) => !!SYS[c.s] && sansCle(SYS[c.s]), lu = (i) => pwLu(fiche.classe, s.mode, cfg.cols.length)[i];
  const niveau = (c, i) => { const w = (R.regle(m).energie[s.mode] || {})[c.s]; return touche(c, i) && w != null ? Math.max(plancher(c), Math.min(c.max, w)) : lue(c) && lu(i) != null ? Math.max(0, Math.min(c.max, lu(i))) : pwHabituel(c, s.mode); };
  const reste = () => (cfg.total ? cfg.total - cfg.cols.reduce((a, c, i) => a + niveau(c, i), 0) : null);
  const regle = (i, n) => {
    const c = cfg.cols[i], bas = plancher(c), avant = niveau(c, i), fixe = (R.regle(m).energie[s.mode] || {})[c.s] != null;
    if (lue(c)) { n = Math.max(0, Math.min(c.max, n)); if (n !== avant || lu(i) == null) pwNoteLu(fiche.classe, s.mode, cfg.cols.length, i, n); return dessine(); }
    if (n < bas && avant === bas && bas > 1) toast(`${SYS[c.s].name} : le jeu garde ce carré, il vaut ${bas}`, "");
    n = Math.max(bas, Math.min(c.max, n));
    if (n > avant && reste() != null && n - avant > reste()) { n = avant + Math.max(0, reste()); toast("Plus de puissance : baisse d'abord un autre système", "warn"); if (n === avant && fixe) return; }
    garde(c.s, n); dessine();
  };
  // La puissance de son power plant : celle de la base et de ton loadout, ou le chiffre que tu lis dans le jeu
  const total = async () => {
    const v = await numpad({ title: "Puissance totale", value: cfg.total || "", min: 1, max: 200, ico: "power", hint: `Le chiffre de droite, en haut du panneau d'énergie du jeu, donné par le power plant.${fiche.total ? ` D'après ton loadout : ${fiche.total}.` : ""}` });
    if (!v || !v.value) return;
    const t = { ...(mem.get("power.ships", {}) || {}) };
    if (!recopie && v.value === fiche.total) delete t[fiche.classe]; else t[fiche.classe] = { ...(mienne || {}), total: v.value, pour: fiche.total };
    mem.set("power.ships", t); bus.emit("mem", "power.ships"); // COCKPIT le relit
    refait();
  };
  const refait = () => { if (el.isConnected && el._etat === s) energie(el, m, fiche, nom); };
  const dessine = () => {
    const w = R.regle(m).energie[s.mode] || {}, r = reste(), fixes = cfg.cols.some(lue);
    el.innerHTML = `<div class="fv-e"><div class="fv-cols" style="--n:${cfg.cols.length}">${cfg.cols.map((c, i) => {
      const y = SYS[c.s] || SYS.wpn, t = touche(c, i), r = t || lue(c), n = niveau(c, i), mis = t && w[c.s] != null;
      return `<div class="fv-col${t ? "" : " fixe"}${mis ? " mis" : ""}"><b class="num">${n}<small> / ${c.max}</small></b><div class="fv-bar"${r ? ` data-bar="${i}"` : ""}>${cases(c).map(([q, v]) => `<i data-sq="${q}" class="${q <= n ? "on" : ""}"${bloc(v)}></i>`).join("")}</div>
        <span class="fv-nm">${icon(y.ico)}${y.short || y.name}</span>${r ? `<div class="fv-pas"><button data-n="${i}" data-d="-1" aria-label="${y.name} moins">−</button><button data-n="${i}" data-d="1" aria-label="${y.name} plus">+</button></div>` : `<div class="fv-pas"></div>`}</div>`;
    }).join("")}</div>
      <div class="fv-cote"><div class="fv-mode"></div><div class="fv-reste"><small>RESTE (ESTIMÉ)</small><b class="num${r != null && r < 0 ? " bad" : ""}">${r == null ? "—" : `${r} / ${cfg.total}`}</b></div>
        <div class="fv-deux"><button class="btn fv-b" data-total="1"><small>PUISSANCE TOTALE</small><b class="num">${cfg.total || "à donner"}</b>${icon("chevron")}</button>
        <button class="btn fv-b" data-colonnes="1"><small>COLONNES</small><b>${recopie ? "Les tiennes" : fiche.cols.length ? "Du loadout" : "à donner"}</b>${icon("chevron")}</button></div>
        ${fiche.total && fiche.total !== cfg.total ? `<p class="dim">Ton chiffre. D'après ton loadout : ${fiche.total}.</p>` : ""}
        <p>${Object.values(w).some((n) => n != null) ? `En ${s.mode.toUpperCase()}, Helm te guide vers cette répartition : ${s.mode === "scm" ? "au démarrage, puis " : ""}avec <b>MON RÉGLAGE</b>, dans COCKPIT › ÉNERGIE. Un appui, une touche du jeu.` : "Règle les colonnes avec − et +. Sans réglage, Helm laisse la répartition du jeu."}</p>
        ${fixes ? `<p class="dim">En gris : le jeu n'a pas de touche, Helm n'envoie rien. Mets ce que tu lis dans le jeu, pour que RESTE soit juste.</p>` : ""}${!recopie && fiche.sans.length ? `<p class="dim">Pas trouvé dans la base du Star Citizen Wiki : ${esc(fiche.sans.join(", "))}.</p>` : ""}
        <span class="grow"></span>${Object.values(w).some((n) => n != null) ? `<button class="btn ghost" data-jeu="1">${icon("refresh")}<span>Comme le jeu</span></button>` : ""}</div></div>`;
    segmented(el.querySelector(".fv-mode"), [{ id: "scm", label: "SCM" }, { id: "nav", label: "NAV" }], s.mode, (v) => { s.mode = v; dessine(); });
  };
  dessine();
  branche(el, "_e", () => {
    onTap(el, "[data-n]", (b) => el._e.regle(+b.dataset.n, el._e.niveau(+b.dataset.n) + +b.dataset.d));
    // Le carré sous le doigt. Au-dessus du plus haut : rien
    onTap(el, "[data-bar]", (b, ev) => {
      const l = [...b.children], y = ev && ev.clientY;
      if (!y || !l.length || y < l[0].getBoundingClientRect().top - 8) return;
      el._e.regle(+b.dataset.bar, +(l.find((x) => y <= x.getBoundingClientRect().bottom + 2) || l[l.length - 1]).dataset.sq);
    });
    onTap(el, "[data-jeu]", () => el._e.jeu());
    onTap(el, "[data-total]", () => el._e.total());
    onTap(el, "[data-colonnes]", () => el._e.colonnes());
  });
  el._e = { regle, total, colonnes: () => colonnes({ nom, cfg, mienne, fiche, fait: refait }), niveau: (i) => niveau(cfg.cols[i], i), jeu: () => { const e = { ...R.regle(m).energie }; delete e[s.mode]; R.note(m, "energie", e); dessine(); } };
}
// Les gestes ne se branchent qu'une fois : la fenêtre redessine le même cadre
function branche(el, k, f) { if (!el[k + "ok"]) { el[k + "ok"] = true; f(); } }

// ------------------------------------------------------------------ les écrans du cockpit : où ils sont, leur numéro, leur page
function cockpit(el, m, fiche, close) {
  const s = (el._etat = el._etat && el._etat.c ? el._etat : { c: true, sel: 0, bouge: false, num: 0 });
  // Rien de noté : les écrans que la base connaît, à corriger. Leurs numéros sont à vérifier à bord
  let l = R.regle(m).ecrans.map((e) => ({ ...e }));
  if (!l.length && fiche) l = [...fiche.ecrans].sort((a, b) => a.y - b.y || a.x - b.x).slice(0, R.ECRANS_MAX).map((e, i) => ({ n: i + 1, x: e.x, y: e.y, page: "" }));
  if (!l.some((e) => e.n === s.sel)) s.sel = l.length ? l[0].n : 0;
  const garde = () => R.note(m, "ecrans", l), de = (n) => l.find((e) => e.n === n), aBord = () => !WEB && R.modeleIci() === m && !!R.pilote(store.frame);
  // Un numéro déjà pris : les deux écrans échangent le leur
  const numero = (e, n) => { const b = de(n); if (b && b !== e) b.n = e.n; e.n = n; s.sel = n; };
  const dessine = () => {
    const e = de(s.sel), sans = R.sansTouche({ ecrans: l }), bord = aBord();
    const cases = Array.from({ length: R.LARGE * R.HAUT }, (_, k) => { const x = k % R.LARGE, y = Math.floor(k / R.LARGE), a = l.find((q) => q.x === x && q.y === y), p = a && R.pageMfd(a.page); return a ? `<button class="fv-ec${a === e && !s.num ? " on" : ""}${p ? "" : " vide"}" data-e="${a.n}"><b class="num">${a.n}</b><span>${p ? esc(p[1]) : "On n'y touche pas"}</span></button>` : `<button class="fv-ec libre" data-x="${x}" data-y="${y}" aria-label="Ajouter un écran ici">${s.bouge ? icon("target") : icon("plus")}</button>`; }).join("");
    const note = sans.length ? `<em>Il manque ${sans.length} touche${sans.length > 1 ? "s" : ""} du clavier.</em> Donne-les dans le jeu (« Multi Function Displays »), puis PRENDRE dans Réglages › Touches. <button class="btn small" data-a="touches"><span>Ouvrir Touches</span></button>`
      : s.bouge ? "Touche sa nouvelle place." : !l.length ? "Touche les places où ton cockpit a un écran." : "Range-les comme dans ton cockpit. Touche une place vide pour ajouter un écran.";
    const droite = s.num ? `<div class="bp-sec">QUEL ÉCRAN EST LE ${s.num} ?</div><p>1. Touche le bouton : le jeu choisit son écran ${s.num}.</p><button class="btn primary fv-gros" data-a="allume">${icon("app")}<span>CHOISIR L'ÉCRAN ${s.num}</span></button><p>2. Regarde lequel réagit dans ton cockpit, puis touche-le sur le schéma.</p><span class="grow"></span><button class="btn ghost" data-a="fin">${icon("check")}<span>J'ai fini</span></button>`
      : !e ? "" : `<div class="fv-num"><span class="bp-sec">NUMÉRO DANS LE JEU</span><button data-num="-1" aria-label="Numéro moins">−</button><b class="num">${e.n}</b><button data-num="1" aria-label="Numéro plus">+</button></div>
        <div class="bp-sec">CE QUE TU VEUX DESSUS</div><div class="fv-pages">${R.PAGES_MFD.map(([k, n]) => `<button class="dk-c${e.page === k ? " on" : ""}" data-p="${k}">${n}</button>`).join("")}<button class="dk-c fv-rien${e.page ? "" : " on"}" data-p="">NE PAS Y TOUCHER</button></div>
        <div class="fv-ligne"><button class="btn ghost" data-a="bouge">${icon("target")}<span>${s.bouge ? "Annuler" : "Déplacer"}</span></button><button class="btn ghost" data-a="retire">${icon("trash")}<span>Retirer</span></button></div>`;
    el.innerHTML = `<div class="fv-c"><div class="fv-g"><div class="fv-tableau">${cases}</div><div class="fv-note"><p>${note}</p>${l.length && !s.num ? (bord ? `<button class="btn" data-a="numerote">${icon("search")}<span>Vérifier les numéros</span></button>` : `<p class="dim">Les numéros se vérifient à bord, une seule fois.</p>`) : ""}</div></div><div class="fv-p">${droite}</div></div>`;
  };
  dessine();
  el._c = async (b) => {
    const t = b.dataset, e = de(s.sel);
    if (t.e != null) {
      if (s.num) { numero(de(+t.e), s.num); garde(); s.num++; if (s.num > l.length || s.num > R.ECRANS_MAX) { s.num = 0; toast("Numéros vérifiés", "ok"); } } else { s.sel = +t.e; s.bouge = false; }
    } else if (t.x != null) {
      if (s.num) return;
      if (s.bouge && e) { e.x = +t.x; e.y = +t.y; s.bouge = false; } else { if (l.length >= R.ECRANS_MAX) return toast("Le jeu ne numérote que dix écrans", "warn"); let n = 1; while (de(n)) n++; l.push({ n, x: +t.x, y: +t.y, page: "" }); s.sel = n; }
      garde();
    } else if (t.p != null) { e.page = t.p; garde(); }
    else if (t.num) { const n = Math.max(1, Math.min(R.ECRANS_MAX, e.n + +t.num)); numero(e, n); garde(); }
    else if (t.a === "bouge") s.bouge = !s.bouge;
    else if (t.a === "retire") { l = l.filter((q) => q !== e); s.sel = l.length ? l[0].n : 0; garde(); }
    else if (t.a === "numerote") { s.num = 1; s.bouge = false; garde(); }
    else if (t.a === "allume") { if (!aBord()) toast("À faire à bord, aux commandes de ce vaisseau", "warn"); else await envoieEcran(s.num, b); return; }
    else if (t.a === "fin") s.num = 0;
    else if (t.a === "touches") { close(null); return bus.emit("go", { id: "touches", manual: true, view: "helm" }); }
    dessine();
  };
  branche(el, "_c", () => onTap(el, "[data-e],[data-x],[data-p],[data-num],[data-a]", (b) => el._c(b)));
}
