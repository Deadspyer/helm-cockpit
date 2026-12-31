// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Composants tactiles : notifications, fenêtres (feuilles), confirmation par appui maintenu,
// clavier à l'écran (la fenêtre de Helm ne prend jamais le focus : le clavier physique reste
// au jeu), pavé numérique, choix dans une liste, jauges et courbes SVG.
import { icon } from "./icons.js";
import { esc, clamp01, norm, setText, setHtml, bus, WEB } from "./util.js";
import { tap, onTap, hold } from "./touch.js";

const layer = () => document.getElementById("layer");

// ------------------------------------------------------------------ notifications
let toastTimer = null;
export function toast(msg, kind = "") {
  const t = document.getElementById("toast");
  t.innerHTML = `${icon(kind === "ok" ? "check" : kind === "bad" ? "alert" : kind === "warn" ? "alert" : "bubble")}<span>${esc(msg)}</span>`;
  t.className = "toast show " + kind;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = "toast " + kind), kind === "bad" ? 3600 : 2400);
}
// Réponse d'un service : refusée, on dit pourquoi et on renvoie vrai
export function refus(r, texte) {
  if (!r || (r.ok !== false && !r.error)) return false;
  toast(r.msg || r.error || texte, "warn");
  return true;
}

// ------------------------------------------------------------------ feuilles (fenêtres)
// sheet({ title, icon, size: "sm"|"md"|"lg"|"full", body: (el, close) => {}, actions: [{label, kind, onTap}] })
export function sheet({ title = "", ico = null, size = "md", cls = "", body, actions = [], dismiss = true, onClose } = {}) {
  bus.emit("reveil"); // l'écran de veille laisse voir la fenêtre
  let done = false;
  const root = document.createElement("div");
  root.className = `sheet-wrap ${size}`;
  root.innerHTML = `<div class="sheet-back"></div><section class="sheet ${size} ${cls}" role="dialog">
    <header class="sheet-head">${ico ? icon(ico) : ""}<h2>${esc(title)}</h2><button class="sheet-x" aria-label="Fermer">${icon("close")}</button></header>
    <div class="sheet-body"></div>${actions.length ? '<footer class="sheet-foot"></footer>' : ""}</section>`;
  layer().appendChild(root);
  requestAnimationFrame(() => root.classList.add("open"));
  const close = (v) => {
    if (done) return; done = true;
    root.classList.remove("open");
    setTimeout(() => root.remove(), 180);
    if (onClose) onClose(v);
  };
  tap(root.querySelector(".sheet-x"), () => close(null));
  if (dismiss) tap(root.querySelector(".sheet-back"), () => close(null));
  const foot = root.querySelector(".sheet-foot");
  for (const a of actions) {
    const b = document.createElement("button");
    b.className = "btn " + (a.kind || "");
    b.innerHTML = (a.icon ? icon(a.icon) : "") + `<span>${esc(a.label)}</span>`;
    if (a.hold) hold(b, a.hold, () => a.onTap(close, b));
    else tap(b, () => a.onTap(close, b));
    foot.appendChild(b);
  }
  const bodyEl = root.querySelector(".sheet-body");
  if (body) body(bodyEl, close, root);
  return { el: root, body: bodyEl, close, setTitle: (t) => (root.querySelector("h2").textContent = t) };
}

// Confirmation par appui maintenu (suppression, remplacement…) → Promise<boolean>
export function confirmHold({ title, text, label = "Maintenir pour confirmer", danger = true, ms = 1200, ico = "alert" }) {
  return new Promise((resolve) => {
    const s = sheet({
      title, ico, size: "sm", cls: danger ? "danger" : "",
      body: (el) => (el.innerHTML = `<p class="confirm-text">${esc(text)}</p>`),
      onClose: (v) => resolve(!!v),
      actions: [
        { label: "Annuler", kind: "ghost", onTap: (close) => close(false) },
        { label, kind: danger ? "danger hold-btn" : "primary hold-btn", icon: "hand", hold: ms, onTap: (close) => close(true) },
      ],
    });
    return s;
  });
}

// ------------------------------------------------------------------ clavier à l'écran
const ROWS = {
  abc: [["a", "z", "e", "r", "t", "y", "u", "i", "o", "p"], ["q", "s", "d", "f", "g", "h", "j", "k", "l", "m"], ["⇧", "w", "x", "c", "v", "b", "n", "'", "-", "⌫"], ["123", "é", "è", "à", "ç", "␣", ".", "OK"]],
  num: [["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"], ["/", ":", ";", "(", ")", "&", "@", "#", "!", "?"], ["abc", "_", "+", "=", "\"", ",", "*", "%", "€", "⌫"], ["ABC", "ê", "ô", "ù", "â", "ï", "␣", ".", "OK"]],
};

// Fenêtre de Helm : clavier physique accepté le temps d'une saisie (voir app:textFocus)
const textFocus = (on) => Promise.resolve(!WEB && window.helm && window.helm.app.textFocus ? window.helm.app.textFocus(!!on) : true).catch(() => true);

// keyboard({ title, value, placeholder, suggest: (v) => [strings], max }) → Promise<string|null>
export function keyboard({ title = "Saisie", value = "", placeholder = "", suggest = null, max = 120, ico = "keyboard", okLabel = "Valider", secret = false } = {}) {
  return new Promise((resolve) => {
    let v = String(value || "");
    let mode = "abc";
    let shift = !v; // majuscule au début
    const s = sheet({
      title, ico, size: "kbd", cls: "kbd-sheet",
      onClose: (r) => { textFocus(false); resolve(r == null ? null : r); },
      body: (el, close) => {
        // Vrai champ de texte : clavier à l'écran, ou clavier physique et Ctrl+V (Helm prend le
        // clavier le temps de la saisie, puis le rend)
        el.innerHTML = `<div class="kb-input"><input class="kb-field" type="${secret ? "password" : "text"}"${WEB ? ' inputmode="none"' : ""} maxlength="${max}" spellcheck="false" autocomplete="off" placeholder="${esc(placeholder)}">
            <button class="kb-paste" aria-label="Coller"${WEB ? " hidden" : ""}>${icon("copy")}<span>Coller</span></button>
            <button class="kb-clear" aria-label="Effacer">${icon("close")}</button></div>
          <div class="kb-sugg"></div><div class="kb-keys"></div>`;
        const field = el.querySelector(".kb-field"), sugg = el.querySelector(".kb-sugg"), keys = el.querySelector(".kb-keys");
        field.addEventListener("input", () => { v = field.value.slice(0, max); shift = false; draw(); });
        field.addEventListener("keydown", (e) => {
          if (e.key === "Enter") { e.preventDefault(); close(v.trim()); }
          else if (e.key === "Escape") { e.preventDefault(); close(null); }
        });
        textFocus(true).then(() => { field.focus(); field.setSelectionRange(v.length, v.length); });
        // Les touches restent en place d'une lettre à l'autre : à deux pouces, celle de l'autre doigt ne disparaît pas
        const rangees = () => ROWS[mode].map((row) => `<div class="kb-row">${row.map((k) => {
          const label = k === "␣" ? "espace" : k === "OK" ? esc(okLabel) : k === "⇧" ? icon("upload") : k === "⌫" ? icon("back") : esc(k);
          const cls = k === "␣" ? "esp" : k === "OK" ? "ok" : ["⇧", "⌫", "123", "abc", "ABC"].includes(k) ? "fn" : "";
          return `<button class="kb-k ${cls}" data-k="${esc(k)}">${label}</button>`;
        }).join("")}</div>`).join("");
        const draw = () => {
          if (field.value !== v) field.value = v;
          setHtml(keys, rangees());
          for (const b of keys.querySelectorAll(".kb-k")) {
            const k = b.dataset.k;
            if (k === "⇧") b.classList.toggle("on", shift);
            else if (k.length === 1 && k !== k.toUpperCase()) setText(b, shift ? k.toUpperCase() : k);
          }
          const list = suggest ? suggest(v).slice(0, 8) : [];
          setHtml(sugg, list.map((x) => `<button class="kb-s" data-s="${esc(x)}">${esc(x)}</button>`).join(""));
          sugg.classList.toggle("empty", !list.length);
        };
        onTap(keys, ".kb-k", (b) => {
          const k = b.dataset.k;
          if (k === "OK") return close(v.trim());
          if (k === "⌫") v = v.slice(0, -1);
          else if (k === "⇧") shift = !shift;
          else if (k === "123") mode = "num";
          else if (k === "abc" || k === "ABC") mode = "abc";
          else if (v.length < max) {
            v += k === "␣" ? " " : shift ? k.toUpperCase() : k;
            if (shift && k !== "␣") shift = false;
          }
          draw(); field.focus();
        });
        onTap(sugg, ".kb-s", (b) => { v = b.dataset.s; draw(); close(v); });
        tap(el.querySelector(".kb-clear"), () => { v = ""; shift = true; draw(); field.focus(); });
        // Coller : le texte copié ailleurs (Helm ne prend jamais le clavier, Ctrl+V n'y arrive pas)
        tap(el.querySelector(".kb-paste"), async () => {
          const t = String((await window.helm.app.clipboard()) || "").replace(/\s+/g, " ").trim();
          if (!t) return toast("Presse-papiers vide", "warn");
          v = (v + t).slice(0, max); shift = false; draw(); field.focus();
        });
        draw();
      },
    });
    return s;
  });
}

// ------------------------------------------------------------------ pavé numérique
// numpad({ title, value, decimals, min, max, units: [{id,label}], unit, presets: [n], hint }) → Promise<{value, unit}|null>
// value, max et presets sont donnés dans l'unité de départ : changer d'unité les convertit (1 SCU = 100 cSCU)
const CSCU = { scu: 100, cscu: 1 };
const convertir = (n, de, a) => (de === a || !CSCU[de] || !CSCU[a] ? n : Math.round((n * CSCU[de] * 1e6) / CSCU[a]) / 1e6);
const virgule = (n) => String(n).replace(".", ",");
export function numpad({ title = "Valeur", value = "", decimals = 0, min = 0, max = 1e9, units = null, unit = null, presets = [], hint = "", ico = "keyboard", okLabel = "Valider" } = {}) {
  return new Promise((resolve) => {
    let v = value === "" || value == null ? "" : virgule(value);
    let u = unit || (units && units[0].id);
    const u0 = u, ici = (n) => convertir(n, u0, u);
    let fresh = true; // la première touche remplace la valeur proposée
    sheet({
      title, ico, size: "pad", cls: "pad-sheet",
      onClose: (r) => { textFocus(false); resolve(r || null); },
      body: (el, close) => {
        el.innerHTML = `<div class="np-display"><b class="np-val"></b><span class="np-unit"></span></div>
          <div class="np-hint"></div>
          ${units ? `<div class="seg np-units">${units.map((x) => `<button data-u="${x.id}">${esc(x.label)}</button>`).join("")}</div>` : ""}
          ${presets.length ? `<div class="np-presets">${presets.map((p, i) => `<button data-p="${i}">${virgule(p)}</button>`).join("")}</div>` : ""}
          <div class="np-keys">${["7", "8", "9", "4", "5", "6", "1", "2", "3", decimals ? "," : "C", "0", "⌫"].map((k) => `<button data-k="${k}">${k === "⌫" ? icon("back") : k}</button>`).join("")}</div>
          <button class="btn primary np-ok">${icon("check")}<span>${esc(okLabel)}</span></button>`;
        const valEl = el.querySelector(".np-val"), hintEl = el.querySelector(".np-hint"), ok = el.querySelector(".np-ok");
        const num = () => (v === "" ? null : Number(v.replace(",", ".")));
        const draw = () => {
          valEl.textContent = v || "0";
          valEl.classList.toggle("fresh", fresh && v !== "");
          el.querySelector(".np-unit").textContent = units ? (units.find((x) => x.id === u) || {}).label || "" : "";
          el.querySelectorAll(".np-units button").forEach((b) => b.classList.toggle("on", b.dataset.u === u));
          el.querySelectorAll(".np-presets button").forEach((b) => setText(b, virgule(ici(presets[b.dataset.p]))));
          const n = num(), haut = ici(max);
          const bad = n == null || n < min || n > haut;
          ok.classList.toggle("disabled", bad);
          hintEl.textContent = n != null && n > haut ? `Maximum ${virgule(haut)}` : n != null && n < min ? `Minimum ${virgule(min)}` : hint;
          hintEl.classList.toggle("bad", n != null && bad);
        };
        const press = (k) => {
          if (fresh && k !== "⌫") { v = ""; }
          fresh = false;
          if (k === "C") v = "";
          else if (k === "⌫") v = v.slice(0, -1);
          else if (k === ",") { if (!v.includes(",")) v = (v || "0") + ","; }
          else {
            const [, dec = ""] = v.split(",");
            if (v.includes(",") && dec.length >= decimals) return;
            if (v.replace(",", "").length >= 9) return;
            v = (v === "0" ? "" : v) + k;
          }
          draw();
        };
        onTap(el.querySelector(".np-keys"), "button", (b) => press(b.dataset.k));
        if (units) onTap(el.querySelector(".np-units"), "button", (b) => { const n = num(); if (n != null) v = virgule(convertir(n, u, b.dataset.u)); u = b.dataset.u; draw(); });
        if (presets.length) onTap(el.querySelector(".np-presets"), "button", (b) => { v = virgule(ici(presets[b.dataset.p])); fresh = false; draw(); });
        const validate = () => { const n = num(); if (n == null || n < min || n > ici(max)) return; close({ value: n, unit: u }); };
        tap(ok, validate);
        // Clavier physique aussi : chiffres, virgule ou point, retour arrière, Entrée, Échap
        el.tabIndex = -1;
        el.addEventListener("keydown", (e) => {
          if (/^[0-9]$/.test(e.key)) press(e.key);
          else if ((e.key === "," || e.key === "." || e.key === "Decimal") && decimals) press(",");
          else if (e.key === "Backspace") press("⌫");
          else if (e.key === "Delete") press(decimals ? "⌫" : "C");
          else if (e.key === "Enter") validate();
          else if (e.key === "Escape") close(null);
          else return;
          e.preventDefault();
        });
        textFocus(true).then(() => el.focus());
        draw();
      },
    });
  });
}

// ------------------------------------------------------------------ choix dans une liste
// choose({ title, items: [{id, label, sub, icon, mots}], value, search: true }) → Promise<id|null> ; mots : cherchés, jamais affichés
// Chaque mot tapé doit se retrouver, dans n'importe quel ordre ; « les freins » trouve « le frein »
const VIDES = new Set("le la les l un une des du de d au aux a et mon ma mes ton ta tes".split(" "));
const racine = (m) => (m.length > 3 ? m.replace(/(?:ees?|ers?|ez|es|s|x)$/, "") : m);
export function trouveMots(texte, cherche) {
  const t = norm(texte), l = norm(cherche).split(/[^a-z0-9]+/).filter(Boolean), utiles = l.filter((m) => !VIDES.has(m));
  return t.includes(norm(cherche)) || ((utiles.length ? utiles : l).length > 0 && (utiles.length ? utiles : l).every((m) => t.includes(racine(m))));
}
export function choose({ title, items, value = null, search = false, ico = "chevron", empty = "Aucun élément" }) {
  return new Promise((resolve) => {
    let q = "";
    sheet({
      title, ico, size: "md", cls: "choose-sheet",
      onClose: (r) => resolve(r == null ? null : r),
      body: (el, close) => {
        el.innerHTML = `${search ? `<button class="search-field">${icon("search")}<span class="sf-q">Rechercher…</span></button>` : ""}<div class="choose-list"></div>`;
        const list = el.querySelector(".choose-list");
        const draw = () => {
          const shown = items.filter((i) => !q || trouveMots([i.label, i.sub, i.mots].filter(Boolean).join(" "), q));
          list.innerHTML = shown.length ? shown.map((i) => `<button class="choose-item${i.id === value ? " on" : ""}" data-id="${esc(i.id)}">
            ${i.icon ? icon(i.icon) : ""}<span><b>${esc(i.label)}</b>${i.sub ? `<small>${esc(i.sub)}</small>` : ""}</span>${i.id === value ? icon("check", "tick") : ""}</button>`).join("") : `<p class="empty">${esc(empty)}</p>`;
        };
        onTap(list, ".choose-item", (b) => close(b.dataset.id));
        if (search) tap(el.querySelector(".search-field"), async () => {
          const r = await keyboard({ title: "Rechercher", value: q, ico: "search", okLabel: "Chercher" });
          if (r != null) { q = r; el.querySelector(".sf-q").textContent = q || "Rechercher…"; draw(); }
        });
        draw();
      },
    });
  });
}

// ------------------------------------------------------------------ contrôles
// Sélecteur segmenté : renvoie set(value)
export function segmented(el, options, value, onChange) {
  el.classList.add("seg");
  el.innerHTML = options.map((o) => `<button data-v="${esc(o.id)}">${o.icon ? icon(o.icon) : ""}<span>${esc(o.label)}</span></button>`).join("");
  const set = (v) => { value = v; el.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === String(v))); };
  onTap(el, "button", (b) => { set(b.dataset.v); onChange(b.dataset.v); });
  set(value);
  return set;
}

// Interrupteur : renvoie set(bool)
export function toggle(el, value, onChange) {
  el.classList.add("switch");
  el.innerHTML = "<i></i>";
  const set = (v) => { value = !!v; el.classList.toggle("on", value); el.setAttribute("aria-checked", value); };
  tap(el, () => { set(!value); onChange(value); });
  set(value);
  return set;
}

// ------------------------------------------------------------------ jauges SVG
const polar = (cx, cy, r, deg) => { const a = (deg * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
function arc(cx, cy, r, from, to, start = 135, sweep = 270) {
  const [x1, y1] = polar(cx, cy, r, start + sweep * from), [x2, y2] = polar(cx, cy, r, start + sweep * to);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${sweep * (to - from) > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

// Anneau 270° : ring(ratio, { level: "ok"|"warn"|"bad", label, value, unit })
export function ring(ratio, { level = "", value = "", unit = "", label = "", sub = "" } = {}) {
  const r = ratio == null ? 0 : clamp01(ratio);
  return `<svg viewBox="0 0 120 112" class="ring ${level}">
    <path d="${arc(60, 58, 46, 0, 1)}" class="r-track"/>
    ${ratio != null && r > 0.003 ? `<path d="${arc(60, 58, 46, 0, r)}" class="r-val"/>` : ""}
    <text x="60" y="60" class="r-num">${esc(value)}</text><text x="60" y="76" class="r-unit">${esc(unit)}</text>
    ${sub ? `<text x="60" y="92" class="r-sub">${esc(sub)}</text>` : ""}<text x="60" y="108" class="r-label">${esc(label)}</text></svg>`;
}

// Courbe : spark(values, { max, min, h })
export function spark(values, { max = 100, min = 0, w = 200, h = 48, cls = "" } = {}) {
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * w, v == null ? null : h - ((Math.max(min, Math.min(max, v)) - min) / (max - min || 1)) * (h - 3) - 1.5]);
  let d = "", fill = "";
  for (const [x, y] of pts) { if (y == null) continue; d += (d ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1); }
  if (d) { const first = pts.find((p) => p[1] != null), last = [...pts].reverse().find((p) => p[1] != null); fill = `${d} L${last[0].toFixed(1)} ${h} L${first[0].toFixed(1)} ${h} Z`; }
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="spark ${cls}"><path d="${fill}" class="s-fill"/><path d="${d}" class="s-line"/></svg>`;
}

// Barre horizontale (div) : bar(ratio, level)
export const bar = (ratio, level = "") => `<span class="bar ${level}${ratio == null ? " na" : ""}"><i style="width:${ratio == null ? 0 : (clamp01(ratio) * 100).toFixed(1)}%"></i></span>`;
export function setBar(el, ratio, level) {
  if (!el) return;
  const i = el.firstElementChild;
  const w = ratio == null ? "0%" : (clamp01(ratio) * 100).toFixed(1) + "%";
  if (i.style.width !== w) i.style.width = w;
  const cls = `bar ${level || ""}${ratio == null ? " na" : ""}`;
  if (el.className !== cls) el.className = cls;
}
