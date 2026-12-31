// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Écrire le lore de mon personnage » (Réglages › Iris) : deux pages à remplir, un avertissement, puis l'IA locale lit ton récit.
// Tout est facultatif. Les phrases préparées ne sont jamais montrées.
import { esc, setHtml, setText, bus, WEB } from "../core/util.js";
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { sheet, keyboard, numpad, choose, segmented, toggle, toast, confirmHold } from "../core/ui.js";
import { S, store, setSetting } from "../core/store.js";
import { next as earNext, state as earState } from "../core/ear.js";
import * as HIST from "../core/histoire.js";
import { perdue } from "../core/absente.js";
import { annee, anneeJeu, ageDe, jourOk, leJour, MOIS, vide, TEXTE_MAX } from "../core/histoire-tri.js";
import { LIEUX, STATUTS, ARMEES, JEUX, METIERS } from "../data/lore.js";

const H = window.helm, nm = () => S("assistant.name", "Iris") || "Iris";
const champ = (a, texte, vide0) => `<button class="set-val" data-h="${a}"><span>${texte ? esc(texte) : `<i>${vide0}</i>`}</span>${icon("chevron")}</button>`;
const bloc = (titre, aide, corps) => `<div class="hi-b"><b>${titre}</b>${aide ? `<small>${aide}</small>` : ""}${corps}</div>`;

const fete = () => S("modules.discord") !== false && S("modules.externe") !== false;
let ouverte = false;
// Elle s'y met seule, jeu fermé
bus.on("histoire-seule", (r) => { if (!ouverte) toast(r.debut ? `The game is closed: ${nm()} is reading your story` : r.cede ? `The game is starting: ${nm()} will finish your story when you close it` : r.ok ? `${nm()} will remember your story` : r.msg, r.ok ? "ok" : r.msg ? "warn" : ""); });
// Au premier démarrage, elle s'ouvre d'elle-même. Pareil au premier démarrage d'une nouvelle version, pour qui ne l'a jamais remplie :
// accueil.histoire n'existe pas encore chez lui. « Plus tard » : elle revient au démarrage suivant, trois fois en tout. Jamais en vol.
// Rend la main une fois la fenêtre fermée, ou s'il n'y a rien à ouvrir
const FOIS = 3;
export async function premiereHistoire({ force = false } = {}) {
  const n = Number(S("accueil.histoire", 0)) || 0;
  if (!force && (WEB || (store.info && store.info.demo) || n >= FOIS || S("modules.voice") === false || S("assistant.enabled", true) === false || perdue())) return; // pas encore branchée : elle ne peut pas faire connaissance
  // Les autres fenêtres du premier démarrage passent avant
  for (let libre = 0; libre < 2;) { await new Promise((ok) => setTimeout(ok, 900)); libre = document.querySelector(".sheet-wrap, #boot, #veille") ? 0 : libre + 1; }
  if (HIST.etat().ecrite) { if (!force) setSetting("accueil.histoire", FOIS); return; } // remplie : si elle est effacée un jour, elle ne revient pas toute seule
  if (ouverte || (!force && (store.gameUp || store.status.state === "connected"))) return;
  if (!force) setSetting("accueil.histoire", n + 1);
  await ouvreHistoire({ premier: true });
}

// premier : la fenêtre du premier démarrage. Ce qui est rempli est gardé même sans aller au bout, et le travail de l'IA attend un moment calme
export function ouvreHistoire({ premier = false } = {}) {
  if (ouverte) return Promise.resolve(); ouverte = true; let garde = false;
  const f = { annee: 0, jour: 0, mois: 0, lieu: "", statut: "", metier: "", armee: "", jeux: [], texte: "", ...structuredClone(HIST.fiche() || {}) };
  let page = HIST.etat().cours ? 3 : 1, dicte = false, off = null, fini = null;
  const retient = async () => { garde = true; f.texte = f.texte.trim(); await HIST.plusTard(f); toast(`Noted: ${nm()} is going to get to know you`, "ok"); };
  return new Promise((resolve) => {
    sheet({
      title: premier ? "Let's get acquainted" : "My character's lore", ico: "heart", size: "lg", cls: "hi-sheet", dismiss: !premier,
      onClose: () => { if (premier && !garde && !vide(f)) retient(); ouverte = false; dicte = false; H.app.textFocus(false); if (off) off(); resolve(); },
      body: (el, close) => {
        const q = (s) => el.querySelector(s), va = (p) => { page = p; dicte = false; H.app.textFocus(false); dessine(); };
        const pied = (g, d) => `<div class="hi-pied">${g}<span class="grow"></span>${d}</div>`;
        const bouton = (a, t, ic, k = "") => `<button class="btn ${k}" data-h="${a}">${ic ? icon(ic) : ""}<span>${t}</span></button>`;

        function dessine() {
          el._h = null;
          if (page === 1) {
            const age = f.annee ? ageDe(f) : 0;
            setHtml(el, `<p class="hi-aide">${premier ? `${esc(nm())} wants to know who she's dealing with. Start with your date of birth. ` : ""}Fill in what you like, leave the rest. Everything stays on this PC, ${esc(nm())} is the only one who reads it.${store.gameUp ? " The local AI would rather read it with the game closed." : ""}</p><div class="hi-deux">
              ${bloc("Date of birth", "The year: your real one or the in-game one, 1992 becomes 2922. The day is optional.", champ("annee", f.annee ? `${f.annee} · ${age} years old` : "", "Year: not set") + champ("jour", leJour(f), "Day and month: not set") + (fete() ? `<div class="hi-fete"><span><b>Celebrate it in your Discord channel</b><small>On the day, ${esc(nm())} opens EXTERNAL, tells your crewmates and sings. Once, for half a minute, and you won't be able to cut her off. Your age isn't mentioned.</small></span><button class="hi-sw" aria-label="Celebrate it in your Discord channel"></button></div>` : ""))}
              ${bloc("Place of birth", "An inhabited world in Star Citizen.", champ("lieu", f.lieu, "Not set"))}
              ${bloc("In the Empire", "Citizen: a title you have to earn. Civilian: everyone else.", `<div class="seg hi-seg" data-s="statut"></div>`)}</div>
              ${pied(premier ? bouton("tard", vide(f) ? "LATER" : "DONE", "", "ghost") : HIST.etat().ecrite ? bouton("efface", "DELETE", "trash", "ghost") : "", bouton("p2", "NEXT", "chevron", "primary"))}`);
            segmented(q('[data-s="statut"]'), STATUTS, f.statut, (v) => { f.statut = v; if (premier) setText(q('[data-h="tard"] span'), vide(f) ? "LATER" : "DONE"); });
            const sf = q(".hi-sw"); if (sf) toggle(sf, S("assistant.feteDiscord", true) !== false, (v) => setSetting("assistant.feteDiscord", v));
          } else if (page === 2) {
            setHtml(el, `<div class="hi-deux hi-trois"><div>
              ${bloc("Your old job", "Before you started flying for yourself.", champ("metier", f.metier, "Not set"))}
              ${bloc("Did you serve in the military?", "", `<div class="seg hi-seg hi-grille" data-s="armee"></div>`)}</div><div>
              ${bloc("What you like doing", "As many as you like.", `<div class="chips">${JEUX.map(([id, n]) => `<button class="chip${f.jeux.includes(id) ? " on" : ""}" data-j="${id}">${n}</button>`).join("")}</div>`)}</div>
              <div class="hi-recit"><b>Tell us your story</b><textarea class="hi-texte" maxlength="${TEXTE_MAX}" spellcheck="false" placeholder="Where you come from, what you left behind, what you're looking for…">${esc(f.texte)}</textarea>
              <div class="hi-outils">${bouton("clavier", "KEYBOARD", "keyboard", "ghost")}${bouton("colle", "PASTE", "copy", "ghost")}${bouton("dicte", "DICTATE", "mic", "ghost")}<span class="grow"></span><small class="hi-n"></small></div></div></div>
              ${pied(bouton("p1", "BACK", "back", "ghost"), bouton("valide", "CONFIRM", "check", "primary"))}`);
            segmented(q('[data-s="armee"]'), ARMEES, f.armee, (v) => { f.armee = v; });
            const t = q(".hi-texte"); t.addEventListener("input", () => { f.texte = t.value.slice(0, TEXTE_MAX); compte(); });
            t.addEventListener("pointerdown", () => H.app.textFocus(true).then(() => t.focus())); // clavier physique : Helm le prend le temps d'écrire
            compte();
          } else if (page === 3) attente();
        }
        const compte = () => { setText(q(".hi-n"), dicte ? "I'm listening, speak normally" : `${f.texte.length} / ${TEXTE_MAX}`); const b = q('[data-h="dicte"]'); if (b) b.classList.toggle("on", dicte); };
        const ajoute = (t) => { const a = f.texte.trim(); f.texte = (a ? a + (/[.!?…]$/.test(a) ? " " : ". ") : "") + String(t || "").trim(); f.texte = f.texte.slice(0, TEXTE_MAX); const z = q(".hi-texte"); if (z) { z.value = f.texte; z.scrollTop = z.scrollHeight; } compte(); };
        // Phrase après phrase, jusqu'à ce que tu arrêtes. Rien n'est enregistré : Whisper écrit, le son est oublié
        async function dictee() {
          if (dicte) { dicte = false; return compte(); }
          if (!earState().on) return toast("Listening is off: type on the keyboard, or paste your text", "warn");
          dicte = true; compte();
          while (dicte && ouverte && page === 2 && f.texte.length < TEXTE_MAX) { const t = await earNext(9000); if (dicte && page === 2 && t) ajoute(t); }
          dicte = false; if (ouverte && page === 2) compte();
        }

        function attente() {
          const e = HIST.etat().cours;
          if (fini) return setHtml(el, `<div class="hi-fin">${icon(fini.ok ? "heart" : "alert")}<h3>${fini.ok ? "All set" : "Not this time"}</h3><p>${fini.ok ? `${esc(nm())} will remember your story. She'll allude to it when the flight is calm, and when you two talk. The rest, you'll find out in game.` : esc(fini.msg)}</p>${fini.voix ? `<p>${fini.voix.faites >= fini.voix.sur ? `The voice for her ${fini.voix.sur} lines is already recorded: you can turn the local AI off, she'll still say them.` : `${fini.voix.faites} of ${fini.voix.sur} lines already have their voice. The others will be done when the PC is free.`}</p>` : ""}${fini.sansRecit ? `<p class="warn">The local AI didn't respond: your answers count, but not your story yet. Confirm it again in a moment.</p>` : ""}</div>${pied("", bouton("ferme", "CLOSE", "check", "primary"))}`);
          const enVoix = !!e && e.etape === "voix";
          if (!q(".hi-barre") || q(".hi-fin").dataset.v !== String(enVoix)) setHtml(el, `<div class="hi-fin" data-v="${enVoix}">${icon(enVoix ? "mic" : "heart")}<h3>${esc(nm())} ${enVoix ? "is recording her lines" : "is reading your story"}</h3><p>${enVoix ? "Once and for all: after that, she'll say them even with the local AI off. Keep the game closed, and close this window if you like: it carries on." : "Please wait a moment. You can close this window, it carries on."}</p><div class="moi-barre hi-barre"><i></i></div><b class="num hi-pct"></b></div>${pied("", bouton("annule", "CANCEL", "close", "ghost"))}`);
          const p = e ? Math.round((e.fait / Math.max(1, e.sur)) * 100) : 0;
          q(".hi-barre > i").style.width = p + "%"; setText(q(".hi-pct"), enVoix ? `${e.fait} of ${e.sur}` : p + "%");
        }
        async function lance() {
          fini = null; page = 3; const p = HIST.ecrire(); dessine();
          const r = await p;
          if (r.annule) return;
          fini = r;
          if (ouverte && page === 3) dessine(); else toast(r.ok ? `${nm()} will remember your story` : r.msg, r.ok ? "ok" : "warn");
        }
        function valide() {
          f.texte = f.texte.trim(); dicte = false;
          if (vide(f)) return toast("Fill in at least one answer", "warn");
          if (premier) return close(); // gardé à la fermeture
          const jeu = store.gameUp, go = async (c) => { c(); await HIST.garder(f); lance(); };
          sheet({ title: jeu ? "Better once the game is closed" : "Generate with the local AI?", ico: "chip", size: "md", cls: "hi-avis",
            body: (z) => { z.innerHTML = `<p><b>The local AI reads your story, then the voice for each line is recorded.</b> It's done once and for all: after that, ${esc(nm())} uses them even with the local AI off.</p>${jeu ? `<p class="warn">Star Citizen is running: this work would take the graphics card away from it. It's best to wait: Helm gets started by itself when you close the game.</p>` : "<p>Allow a few minutes, and keep Star Citizen closed in the meantime.</p>"}<p>You won't see what comes out of it, it's a surprise.</p>`; },
            actions: [{ label: "CANCEL", kind: "ghost", onTap: (c) => c() }, ...(jeu ? [{ label: "NOW", kind: "ghost", onTap: go }, { label: "WHEN I CLOSE THE GAME", kind: "primary", icon: "check", onTap: async (c) => { c(); await HIST.plusTard(f); toast(`Noted: ${nm()} will read your story once the game is closed`, "ok"); close(); } }] : [{ label: "LET'S GO", kind: "primary", icon: "check", onTap: go }])] });
        }

        onTap(el, "[data-j]", (b) => { const id = b.dataset.j; f.jeux = f.jeux.includes(id) ? f.jeux.filter((x) => x !== id) : [...f.jeux, id]; b.classList.toggle("on", f.jeux.includes(id)); });
        onTap(el, "[data-h]", async (b) => {
          const a = b.dataset.h;
          if (a === "p1" || a === "p2") return va(+a[1]);
          if (a === "ferme" || a === "tard") return close();
          if (a === "valide") return valide();
          if (a === "annule") { const v = (HIST.etat().cours || {}).etape === "voix"; HIST.annule(); if (v) { toast("Stopped. The rest of her lines will be recorded when the PC is free", ""); return close(); } toast("Stopped. Your story is saved, confirm it whenever you like", ""); return va(2); }
          if (a === "efface") { if (await confirmHold({ title: "Delete your story?", text: `Your answers and what ${esc(nm())} took from them will be deleted from this PC.`, ico: "trash" })) { await HIST.effacer(); toast("Story deleted", "ok"); close(); } return; }
          if (a === "annee") {
            const r = await numpad({ title: "Year of birth", value: f.annee || "", max: 9999, hint: `Your real one (1992) or the in-game one (2922). The year is ${anneeJeu()}.`, okLabel: "Confirm" });
            if (!r) return;
            if (!r.value) f.annee = 0; else { const x = annee(r.value); if (x.non) return toast(x.non, "warn"); f.annee = x.a; }
            return dessine();
          }
          if (a === "jour") {
            const v = await choose({ title: "Month of birth", ico: "heart", value: f.mois ? String(f.mois) : "", items: [{ id: "aucun", label: "Skip", icon: "close" }, ...MOIS.map((m, i) => ({ id: String(i + 1), label: m[0].toUpperCase() + m.slice(1) }))] });
            if (!v) return;
            if (v === "aucun") { f.jour = f.mois = 0; return dessine(); }
            const r = await numpad({ title: `Day of birth, in ${MOIS[v - 1]}`, value: +v === f.mois && f.jour ? f.jour : "", max: 31, hint: `From 1 to ${new Date(2000, +v, 0).getDate()}.`, okLabel: "Confirm" });
            if (!r || !r.value) return;
            if (!jourOk(Number(r.value), +v)) return toast(`There is no ${r.value} ${MOIS[v - 1]}`, "warn");
            f.jour = Number(r.value); f.mois = +v; return dessine();
          }
          if (a === "lieu") {
            const v = await choose({ title: "Where were you born?", ico: "pin", search: true, value: f.lieu, items: [{ id: "autre", label: "Somewhere else…", sub: "Type the name yourself", icon: "keyboard" }, { id: "aucun", label: "Skip", icon: "close" }, ...LIEUX.map(([n, s]) => ({ id: n, label: n, sub: "System: " + s, icon: "pin" }))] });
            if (!v) return;
            if (v === "autre") { const t = await keyboard({ title: "Place of birth", value: LIEUX.some(([n]) => n === f.lieu) ? "" : f.lieu, max: 80, placeholder: "A city, a planet, a station, a ship…" }); if (t) f.lieu = t.trim(); } else f.lieu = v === "aucun" ? "" : v;
            return dessine();
          }
          if (a === "metier") { const t = await keyboard({ title: "Your old job", value: f.metier, max: 60, placeholder: "dockworker, nurse, mechanic…", suggest: (x) => METIERS.filter((m) => !x || m.includes(x.toLowerCase())) }); if (t != null) f.metier = t.trim(); return dessine(); }
          if (a === "clavier") { const t = await keyboard({ title: "Add to your story", max: 400 }); if (t) ajoute(t); return; }
          if (a === "colle") { const t = String((await H.app.clipboard()) || "").replace(/\s+/g, " ").trim(); if (!t) return toast("Clipboard is empty", "warn"); return ajoute(t); }
          if (a === "dicte") return dictee();
        });
        const suit = () => { if (page === 3 && !fini && HIST.etat().cours) attente(); };
        off = bus.on("histoire", suit);
        dessine();
      },
    });
  });
}
