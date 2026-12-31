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
bus.on("histoire-seule", (r) => { if (!ouverte) toast(r.debut ? `Le jeu est fermé : ${nm()} lit ton histoire` : r.cede ? `Le jeu se lance : ${nm()} finira ton histoire quand tu le fermeras` : r.ok ? `${nm()} a retenu ton histoire` : r.msg, r.ok ? "ok" : r.msg ? "warn" : ""); });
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
  const retient = async () => { garde = true; f.texte = f.texte.trim(); await HIST.plusTard(f); toast(`C'est noté : ${nm()} va faire ta connaissance`, "ok"); };
  return new Promise((resolve) => {
    sheet({
      title: premier ? "Faisons connaissance" : "Le lore de mon personnage", ico: "heart", size: "lg", cls: "hi-sheet", dismiss: !premier,
      onClose: () => { if (premier && !garde && !vide(f)) retient(); ouverte = false; dicte = false; H.app.textFocus(false); if (off) off(); resolve(); },
      body: (el, close) => {
        const q = (s) => el.querySelector(s), va = (p) => { page = p; dicte = false; H.app.textFocus(false); dessine(); };
        const pied = (g, d) => `<div class="hi-pied">${g}<span class="grow"></span>${d}</div>`;
        const bouton = (a, t, ic, k = "") => `<button class="btn ${k}" data-h="${a}">${ic ? icon(ic) : ""}<span>${t}</span></button>`;

        function dessine() {
          el._h = null;
          if (page === 1) {
            const age = f.annee ? ageDe(f) : 0;
            setHtml(el, `<p class="hi-aide">${premier ? `${esc(nm())} veut savoir à qui elle a affaire. Commence par ta date de naissance. ` : ""}Remplis ce que tu veux, laisse le reste. Tout reste sur ce PC, ${esc(nm())} est seule à le lire.${store.gameUp ? " L'IA locale la lira plutôt jeu fermé." : ""}</p><div class="hi-deux">
              ${bloc("Date de naissance", "L'année : la vraie ou celle du jeu, 1992 devient 2922. Le jour est facultatif.", champ("annee", f.annee ? `${f.annee} · ${age} ans` : "", "Année : pas renseignée") + champ("jour", leJour(f), "Jour et mois : pas renseignés") + (fete() ? `<div class="hi-fete"><span><b>Le fêter dans ton salon Discord</b><small>Ce jour-là, ${esc(nm())} ouvre EXTERNE, l'annonce à tes équipiers et chante. Une fois, une demi-minute, et tu ne pourras pas la couper. Ton âge n'est pas dit.</small></span><button class="hi-sw" aria-label="Le fêter dans ton salon Discord"></button></div>` : ""))}
              ${bloc("Lieu de naissance", "Un monde habité de Star Citizen.", champ("lieu", f.lieu, "Pas renseigné"))}
              ${bloc("Dans l'empire", "Citoyen : un titre qui se mérite. Civil : tous les autres.", `<div class="seg hi-seg" data-s="statut"></div>`)}</div>
              ${pied(premier ? bouton("tard", vide(f) ? "PLUS TARD" : "TERMINER", "", "ghost") : HIST.etat().ecrite ? bouton("efface", "EFFACER", "trash", "ghost") : "", bouton("p2", "SUITE", "chevron", "primary"))}`);
            segmented(q('[data-s="statut"]'), STATUTS, f.statut, (v) => { f.statut = v; if (premier) setText(q('[data-h="tard"] span'), vide(f) ? "PLUS TARD" : "TERMINER"); });
            const sf = q(".hi-sw"); if (sf) toggle(sf, S("assistant.feteDiscord", true) !== false, (v) => setSetting("assistant.feteDiscord", v));
          } else if (page === 2) {
            setHtml(el, `<div class="hi-deux hi-trois"><div>
              ${bloc("Ton métier, avant", "Avant de voler pour ton compte.", champ("metier", f.metier, "Pas renseigné"))}
              ${bloc("As-tu servi dans l'armée ?", "", `<div class="seg hi-seg hi-grille" data-s="armee"></div>`)}</div><div>
              ${bloc("Ce que tu aimes faire", "Autant que tu veux.", `<div class="chips">${JEUX.map(([id, n]) => `<button class="chip${f.jeux.includes(id) ? " on" : ""}" data-j="${id}">${n}</button>`).join("")}</div>`)}</div>
              <div class="hi-recit"><b>Raconte-nous ton histoire</b><textarea class="hi-texte" maxlength="${TEXTE_MAX}" spellcheck="false" placeholder="D'où tu viens, ce que tu as laissé derrière toi, ce que tu cherches…">${esc(f.texte)}</textarea>
              <div class="hi-outils">${bouton("clavier", "CLAVIER", "keyboard", "ghost")}${bouton("colle", "COLLER", "copy", "ghost")}${bouton("dicte", "DICTER", "mic", "ghost")}<span class="grow"></span><small class="hi-n"></small></div></div></div>
              ${pied(bouton("p1", "RETOUR", "back", "ghost"), bouton("valide", "VALIDER", "check", "primary"))}`);
            segmented(q('[data-s="armee"]'), ARMEES, f.armee, (v) => { f.armee = v; });
            const t = q(".hi-texte"); t.addEventListener("input", () => { f.texte = t.value.slice(0, TEXTE_MAX); compte(); });
            t.addEventListener("pointerdown", () => H.app.textFocus(true).then(() => t.focus())); // clavier physique : Helm le prend le temps d'écrire
            compte();
          } else if (page === 3) attente();
        }
        const compte = () => { setText(q(".hi-n"), dicte ? "Je t'écoute, parle normalement" : `${f.texte.length} / ${TEXTE_MAX}`); const b = q('[data-h="dicte"]'); if (b) b.classList.toggle("on", dicte); };
        const ajoute = (t) => { const a = f.texte.trim(); f.texte = (a ? a + (/[.!?…]$/.test(a) ? " " : ". ") : "") + String(t || "").trim(); f.texte = f.texte.slice(0, TEXTE_MAX); const z = q(".hi-texte"); if (z) { z.value = f.texte; z.scrollTop = z.scrollHeight; } compte(); };
        // Phrase après phrase, jusqu'à ce que tu arrêtes. Rien n'est enregistré : Whisper écrit, le son est oublié
        async function dictee() {
          if (dicte) { dicte = false; return compte(); }
          if (!earState().on) return toast("L'écoute n'est pas active : écris au clavier, ou colle ton texte", "warn");
          dicte = true; compte();
          while (dicte && ouverte && page === 2 && f.texte.length < TEXTE_MAX) { const t = await earNext(9000); if (dicte && page === 2 && t) ajoute(t); }
          dicte = false; if (ouverte && page === 2) compte();
        }

        function attente() {
          const e = HIST.etat().cours;
          if (fini) return setHtml(el, `<div class="hi-fin">${icon(fini.ok ? "heart" : "alert")}<h3>${fini.ok ? "C'est prêt" : "Pas cette fois"}</h3><p>${fini.ok ? `${esc(nm())} a retenu ton histoire. Elle y fera allusion quand le vol est calme, et quand vous discutez. La suite, tu la découvriras en jeu.` : esc(fini.msg)}</p>${fini.voix ? `<p>${fini.voix.faites >= fini.voix.sur ? `La voix de ses ${fini.voix.sur} phrases est déjà enregistrée : tu peux éteindre l'IA locale, elle les dira quand même.` : `${fini.voix.faites} phrases sur ${fini.voix.sur} ont déjà leur voix. Les autres se feront quand le PC sera libre.`}</p>` : ""}${fini.sansRecit ? `<p class="warn">L'IA locale n'a pas répondu : tes réponses comptent, pas encore ton récit. Valide-le à nouveau dans un moment.</p>` : ""}</div>${pied("", bouton("ferme", "FERMER", "check", "primary"))}`);
          const enVoix = !!e && e.etape === "voix";
          if (!q(".hi-barre") || q(".hi-fin").dataset.v !== String(enVoix)) setHtml(el, `<div class="hi-fin" data-v="${enVoix}">${icon(enVoix ? "mic" : "heart")}<h3>${esc(nm())} ${enVoix ? "enregistre ses phrases" : "lit ton histoire"}</h3><p>${enVoix ? "Une fois pour toutes : ensuite, elle les dira même IA locale éteinte. Laisse le jeu fermé, et ferme cette fenêtre si tu veux : ça continue." : "Merci de patienter quelques instants. Tu peux fermer cette fenêtre, ça continue."}</p><div class="moi-barre hi-barre"><i></i></div><b class="num hi-pct"></b></div>${pied("", bouton("annule", "ANNULER", "close", "ghost"))}`);
          const p = e ? Math.round((e.fait / Math.max(1, e.sur)) * 100) : 0;
          q(".hi-barre > i").style.width = p + "%"; setText(q(".hi-pct"), enVoix ? `${e.fait} sur ${e.sur}` : p + " %");
        }
        async function lance() {
          fini = null; page = 3; const p = HIST.ecrire(); dessine();
          const r = await p;
          if (r.annule) return;
          fini = r;
          if (ouverte && page === 3) dessine(); else toast(r.ok ? `${nm()} a retenu ton histoire` : r.msg, r.ok ? "ok" : "warn");
        }
        function valide() {
          f.texte = f.texte.trim(); dicte = false;
          if (vide(f)) return toast("Remplis au moins une réponse", "warn");
          if (premier) return close(); // gardé à la fermeture
          const jeu = store.gameUp, go = async (c) => { c(); await HIST.garder(f); lance(); };
          sheet({ title: jeu ? "Plutôt quand le jeu sera fermé" : "Générer avec l'IA locale ?", ico: "chip", size: "md", cls: "hi-avis",
            body: (z) => { z.innerHTML = `<p><b>L'IA locale lit ton récit, puis la voix de chaque phrase est enregistrée.</b> C'est fait une fois pour toutes : ensuite, ${esc(nm())} s'en sert même IA locale éteinte.</p>${jeu ? `<p class="warn">Star Citizen tourne : ce travail lui prendrait la carte graphique. Le mieux est d'attendre : Helm s'y met tout seul quand tu fermes le jeu.</p>` : "<p>Compte quelques minutes, et laisse Star Citizen fermé pendant ce temps.</p>"}<p>Tu ne verras pas ce qui en sort, c'est une surprise.</p>`; },
            actions: [{ label: "ANNULER", kind: "ghost", onTap: (c) => c() }, ...(jeu ? [{ label: "MAINTENANT", kind: "ghost", onTap: go }, { label: "QUAND JE FERME LE JEU", kind: "primary", icon: "check", onTap: async (c) => { c(); await HIST.plusTard(f); toast(`C'est noté : ${nm()} lira ton histoire quand le jeu sera fermé`, "ok"); close(); } }] : [{ label: "C'EST PARTI", kind: "primary", icon: "check", onTap: go }])] });
        }

        onTap(el, "[data-j]", (b) => { const id = b.dataset.j; f.jeux = f.jeux.includes(id) ? f.jeux.filter((x) => x !== id) : [...f.jeux, id]; b.classList.toggle("on", f.jeux.includes(id)); });
        onTap(el, "[data-h]", async (b) => {
          const a = b.dataset.h;
          if (a === "p1" || a === "p2") return va(+a[1]);
          if (a === "ferme" || a === "tard") return close();
          if (a === "valide") return valide();
          if (a === "annule") { const v = (HIST.etat().cours || {}).etape === "voix"; HIST.annule(); if (v) { toast("Arrêté. Le reste de ses phrases s'enregistrera quand le PC sera libre", ""); return close(); } toast("Arrêté. Ton histoire est gardée, valide-la quand tu veux", ""); return va(2); }
          if (a === "efface") { if (await confirmHold({ title: "Effacer ton histoire ?", text: `Tes réponses et ce que ${esc(nm())} en a tiré sont supprimés de ce PC.`, ico: "trash" })) { await HIST.effacer(); toast("Histoire effacée", "ok"); close(); } return; }
          if (a === "annee") {
            const r = await numpad({ title: "Année de naissance", value: f.annee || "", max: 9999, hint: `La vraie (1992) ou celle du jeu (2922). On est en ${anneeJeu()}.`, okLabel: "Valider" });
            if (!r) return;
            if (!r.value) f.annee = 0; else { const x = annee(r.value); if (x.non) return toast(x.non, "warn"); f.annee = x.a; }
            return dessine();
          }
          if (a === "jour") {
            const v = await choose({ title: "Mois de naissance", ico: "heart", value: f.mois ? String(f.mois) : "", items: [{ id: "aucun", label: "Je passe", icon: "close" }, ...MOIS.map((m, i) => ({ id: String(i + 1), label: m[0].toUpperCase() + m.slice(1) }))] });
            if (!v) return;
            if (v === "aucun") { f.jour = f.mois = 0; return dessine(); }
            const r = await numpad({ title: `Jour de naissance, en ${MOIS[v - 1]}`, value: +v === f.mois && f.jour ? f.jour : "", max: 31, hint: `De 1 à ${new Date(2000, +v, 0).getDate()}.`, okLabel: "Valider" });
            if (!r || !r.value) return;
            if (!jourOk(Number(r.value), +v)) return toast(`Il n'y a pas de ${r.value} ${MOIS[v - 1]}`, "warn");
            f.jour = Number(r.value); f.mois = +v; return dessine();
          }
          if (a === "lieu") {
            const v = await choose({ title: "Où es-tu né ?", ico: "pin", search: true, value: f.lieu, items: [{ id: "autre", label: "Ailleurs…", sub: "Écris le nom toi-même", icon: "keyboard" }, { id: "aucun", label: "Je passe", icon: "close" }, ...LIEUX.map(([n, s]) => ({ id: n, label: n, sub: "Système " + s, icon: "pin" }))] });
            if (!v) return;
            if (v === "autre") { const t = await keyboard({ title: "Lieu de naissance", value: LIEUX.some(([n]) => n === f.lieu) ? "" : f.lieu, max: 80, placeholder: "Une ville, une planète, une station, un vaisseau…" }); if (t) f.lieu = t.trim(); } else f.lieu = v === "aucun" ? "" : v;
            return dessine();
          }
          if (a === "metier") { const t = await keyboard({ title: "Ton métier, avant", value: f.metier, max: 60, placeholder: "docker, infirmier, mécano…", suggest: (x) => METIERS.filter((m) => !x || m.includes(x.toLowerCase())) }); if (t != null) f.metier = t.trim(); return dessine(); }
          if (a === "clavier") { const t = await keyboard({ title: "Ajoute à ton histoire", max: 400 }); if (t) ajoute(t); return; }
          if (a === "colle") { const t = String((await H.app.clipboard()) || "").replace(/\s+/g, " ").trim(); if (!t) return toast("Presse-papiers vide", "warn"); return ajoute(t); }
          if (a === "dicte") return dictee();
        });
        const suit = () => { if (page === 3 && !fini && HIST.etat().cours) attente(); };
        off = bus.on("histoire", suit);
        dessine();
      },
    });
  });
}
