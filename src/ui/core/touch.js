// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Gestes tactiles : appui court (tolère un léger glissé, annulé si on fait défiler une liste),
// appui maintenu avec remplissage visible (actions protégées), appui long (édition).
const MOVE_TOL = 14; // px

// Touches fantômes de la dalle (parasites, chargeur à induction trop près) : contact d'environ 1 ms, un doigt
// reste posé bien plus longtemps. En dessous de GHOST_MS, le lever devient une annulation : aucun geste ne part.
// Durée prise sur l'heure des événements (e.timeStamp) : une page occupée ne raccourcit pas un vrai appui.
const GHOST_MS = 20;
const downAt = new Map(); // doigts (et souris) posés en ce moment, tous écrans confondus → heure du contact
window.addEventListener("pointerdown", (e) => { downAt.set(e.pointerId, e.pointerType === "touch" ? e.timeStamp : -Infinity); }, true);
window.addEventListener("pointercancel", (e) => downAt.delete(e.pointerId), true);
window.addEventListener("pointerup", (e) => {
  const t = downAt.get(e.pointerId);
  downAt.delete(e.pointerId);
  if (t === undefined || e.timeStamp - t >= GHOST_MS) return;
  e.stopImmediatePropagation();
  e.target.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: e.pointerId, pointerType: "touch", clientX: e.clientX, clientY: e.clientY }));
}, true);

// Le doigt est-il encore sur le bouton ? Posé dans sa marge (boutons du haut de l'écran), n'avoir presque pas bougé suffit.
const dedans = (r, x, y) => x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6;
const dessus = (el, s, e) => { const r = el.getBoundingClientRect(); return dedans(r, e.clientX, e.clientY) || !dedans(r, s.x, s.y); };

// Appui court sur un élément. Un deuxième contact sur le même bouton ne compte pas.
export function tap(el, fn) {
  let start = null;
  el.addEventListener("pointerdown", (e) => {
    if ((start && start.id !== e.pointerId && downAt.has(start.id)) || e.button > 0 || el.disabled || el.classList.contains("disabled")) return;
    start = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    el.classList.add("pressing");
  });
  const end = (e, ok) => {
    if (!start || e.pointerId !== start.id) return;
    el.classList.remove("pressing");
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y) > MOVE_TOL;
    const s = start; start = null;
    if (ok && !moved) {
      if (dessus(el, s, e)) {
        el.classList.add("tapped"); setTimeout(() => el.classList.remove("tapped"), 160);
        fn(e, 0, s);
      }
    }
  };
  el.addEventListener("pointerup", (e) => end(e, true));
  el.addEventListener("pointercancel", (e) => end(e, false));
  el.addEventListener("pointerleave", (e) => { if (start && e.pointerType === "mouse") end(e, false); });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  return el;
}

// Délégation : un seul écouteur pour une liste (cartes, touches…). fn(target, event)
// Chaque doigt a son geste (frappe à deux pouces) ; deux contacts sur la même touche n'en font qu'un.
export function onTap(root, selector, fn) {
  const doigts = new Map();
  root.addEventListener("pointerdown", (e) => {
    const t = e.target.closest(selector);
    if (!t || !root.contains(t) || e.button > 0 || t.disabled) return;
    for (const [id, s] of doigts) if (id === e.pointerId || !downAt.has(id)) { doigts.delete(id); s.t.classList.remove("pressing"); } // levé ailleurs
    if ([...doigts.values()].some((s) => s.t === t)) return;
    doigts.set(e.pointerId, { t, x: e.clientX, y: e.clientY });
    t.classList.add("pressing");
  });
  const end = (e, ok) => {
    const s = doigts.get(e.pointerId);
    if (!s) return;
    doigts.delete(e.pointerId);
    s.t.classList.remove("pressing");
    if (!ok || Math.hypot(e.clientX - s.x, e.clientY - s.y) > MOVE_TOL) return;
    if (!dessus(s.t, s, e)) return;
    s.t.classList.add("tapped"); setTimeout(() => s.t.classList.remove("tapped"), 160);
    fn(s.t, e);
  };
  root.addEventListener("pointerup", (e) => end(e, true));
  root.addEventListener("pointercancel", (e) => end(e, false));
  root.addEventListener("contextmenu", (e) => e.preventDefault());
}

// Appui maintenu : remplit l'élément pendant ms, puis fn(). Relâcher avant = annuler.
// Il protège l'éjection et compagnie : un seul doigt, posé du début à la fin. Un deuxième contact, même parasite,
// annule tout : on relâche et on refait. Doigt levé ailleurs, ou bouton disparu : rien ne part.
// L'élément reçoit la variable CSS --hold (durée) et la classe .holding.
export function hold(el, ms, fn, { onStart, onCancel } = {}) {
  const poses = new Set(); // contacts sur ce bouton
  let timer = null, id = null;
  el.style.setProperty("--hold", ms + "ms");
  const cancel = (fire) => {
    clearTimeout(timer); timer = id = null;
    el.classList.remove("holding");
    if (!fire && onCancel) onCancel();
  };
  el.addEventListener("pointerdown", (e) => {
    if (timer) cancel(false);
    for (const p of poses) if (!downAt.has(p)) poses.delete(p); // levé ailleurs
    poses.add(e.pointerId);
    if (poses.size > 1 || e.button > 0 || el.disabled || el.classList.contains("disabled")) return;
    id = e.pointerId;
    try { el.setPointerCapture(e.pointerId); } catch {}
    el.classList.add("holding");
    if (onStart) onStart();
    timer = setTimeout(() => { const ok = poses.size === 1 && downAt.has(id) && el.isConnected; cancel(ok); if (ok) fn(e); }, ms);
  });
  const lever = (e) => { poses.delete(e.pointerId); if (timer && e.pointerId === id) cancel(false); };
  el.addEventListener("pointerup", lever);
  el.addEventListener("pointercancel", lever);
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  return el;
}

// Appui long (édition d'une phrase, d'un réglage…) sans gêner l'appui court. Le premier doigt posé fait foi.
export function longPress(el, ms, fn) {
  let timer = null, id = null, sx = 0, sy = 0;
  const stop = () => { clearTimeout(timer); timer = null; };
  el.addEventListener("pointerdown", (e) => { if (timer) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; timer = setTimeout(() => { timer = null; if (downAt.has(id)) fn(e); }, ms); });
  el.addEventListener("pointermove", (e) => { if (timer && e.pointerId === id && Math.hypot(e.clientX - sx, e.clientY - sy) > MOVE_TOL) stop(); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(ev, (e) => { if (e.pointerId === id) stop(); });
}
