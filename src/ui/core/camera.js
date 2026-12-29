// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les neuf positions de caméra du jeu (vue extérieure). C'est le jeu qui les garde : une touche tenue (F4 d'origine) puis 1 à 9 du
// pavé numérique y va, le même chiffre gardé appuyé enregistre la vue, l'étoile du pavé revient à la vue de base. Une vue qui a sa propre
// touche dans le jeu passe par elle (Réglages › Touches). Un appui ou une phrase = un seul raccourci du jeu. Le jeu ne dit rien de sa
// caméra : Helm ne sait pas si elle a bougé, et ne le prétend pas. Les noms, eux, sont à Helm.
import { esc, plat, mem, WEB } from "./util.js";
import { tap, longPress } from "./touch.js";
import { toast, sheet, keyboard } from "./ui.js";
import { icon } from "./icons.js";
import { S } from "./store.js";
import { sendKey } from "./vaisseau.js";

const GARDE_MS = 1800, NUMEROS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const tient = () => S("camera.tient", "f4");
// v : y aller, g : l'enregistrer
const combo = (quoi, n) => S(`camera.${quoi}${n}`, "") || (tient() && `${tient()}+num${n}`);
export const prete = () => !WEB && (!!tient() || NUMEROS.some((n) => combo("v", n)));
export const noms = () => mem.get("camera.noms", {}) || {};
const envoie = (quoi, n, ms, el) => (n >= 1 && n <= 9 ? sendKey("camera.tient", "CAMÉRA", el, { combo: combo(quoi, n), ms }) : false);
export const rappelle = (n, el) => envoie("v", n, 100, el);
export const garde = (n, el) => envoie("g", n, GARDE_MS, el);
export const base = (el) => sendKey("camera.base", "VUE DE BASE", el, { ms: 100 });

// ------------------------------------------------------------------ à la voix
const MOTS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9 }, N = "([1-9]|une?|deux|trois|quatre|cinq|six|sept|huit|neuf)";
const DEB = "^(?:(?:tiens|bon|alors|et|ok|allez|vas y|tu peux|peux tu|maintenant) )*", VUE = "(?:positions?|cameras?|vues?)";
const ALLER = "(?:(?:re)?(?:mets|met|mettre|passes?|passer|vas?|viens|bascules?|donnes?|affiches?|montres?|actives?|prends)(?: (?:toi|moi|nous))? )?(?:(?:en|a|dans|sur|la|le|ma|au) )*";
const RAPPEL = new RegExp(`${DEB}${ALLER}${VUE}(?: (?:${VUE}|numero|n|en|la))* ${N}$`), NOMMEE = new RegExp(`${DEB}${ALLER}(?:camera|vue) (.+)$`);
const GARDE = new RegExp(`${DEB}(?:(?:sauvegard|enregistr|gard|memoris|sauv|not)(?:e[rsz]?)|retiens)(?: moi)? (?:(?:cette|la|ma|l|ce|cet) )*(?:${VUE}|angle|place)(?: (?:${VUE}|de|la|le|en|sous|dans|comme|sur|au|a|numero|place|memoire))*(?: ${N})?$`);
const BASE = new RegExp(`${DEB}(?:(?:re)?(?:mets|met|mettre|passes?|passer|vas?|viens|venir|tournes?|tourner|bascules?|donnes?|affiches?|prends|initialises?|initialiser|set)(?: (?:toi|moi|nous))? )?(?:(?:en|a|dans|sur|la|le|ma|au) )*(?:camera|vue)(?: (?:a|dans|en) (?:sa|la) (?:position|place|vue))? (?:de base|d origine|initiale|par defaut|normale|de depart)$`);
export const numero = (t) => { const m = new RegExp(`^(?:(?:en|la|le|position|numero|camera|a) )*${N}$`).exec(plat(t)); return m ? MOTS[m[1]] || Number(m[1]) : 0; };
// → null, ou { quoi: "rappelle" | "garde", n }, { quoi: "base" } ; n à 0 : elle demande laquelle. « Garde cette position » tout court est
// un repère (CARTE)
export function comprend(brut) {
  if (WEB) return null;
  const t = plat(brut); if (!t || t.length > 80) return null;
  let m = RAPPEL.exec(t);
  if (m) return { quoi: "rappelle", n: MOTS[m[1]] || Number(m[1]) };
  if ((m = GARDE.exec(t))) return m[1] ? { quoi: "garde", n: MOTS[m[1]] || Number(m[1]) } : /\b(?:camera|vue|angle)\b/.test(t) ? { quoi: "garde", n: 0 } : null;
  m = NOMMEE.exec(t);
  const x = m && Object.entries(noms()).find(([, nom]) => plat(nom) && new RegExp(`^(?:(?:de|du|d|des|en|sur|pour|l|la|le) )*${plat(nom)}$`).test(m[1]));
  return x ? { quoi: "rappelle", n: Number(x[0]) } : BASE.test(t) ? { quoi: "base" } : null;
}

// ------------------------------------------------------------------ au doigt
export function ouvre() {
  if (!prete()) return toast("CAMÉRAS : touche à tenir à régler dans Réglages › Touches, carte Caméra extérieure", "warn");
  sheet({ title: "Positions de caméra", ico: "eye", size: "lg", body: (el) => {
    const dessine = () => {
      const l = noms();
      el.innerHTML = `<p class="note">Un appui : la caméra du jeu y va. Doigt gardé : la vue du moment est gardée à cette place.</p>
        <div class="cam-g">${NUMEROS.map((n) => `<div class="cam-p"><button class="cam-b" data-n="${n}"><b class="num">${n}</b><span>${esc(l[n] || "")}</span></button><button class="cam-e" data-e="${n}" aria-label="Nommer la position ${n}">${icon("edit")}</button></div>`).join("")}</div>
        <button class="btn cam-base">${icon("refresh")}<span>VUE DE BASE</span></button>`;
      tap(el.querySelector(".cam-base"), (e) => base(el.querySelector(".cam-base")));
      for (const b of el.querySelectorAll("[data-n]")) {
        const n = Number(b.dataset.n); let long = false;
        b.addEventListener("pointerdown", () => { long = false; });
        longPress(b, 700, async () => { long = true; if (await garde(n, b)) toast(`Position ${n} : envoyé au jeu. Un appui dessus pour vérifier`, "ok"); });
        tap(b, () => { if (!long) rappelle(n, b); });
      }
      for (const b of el.querySelectorAll("[data-e]")) tap(b, async () => {
        const n = b.dataset.e, v = await keyboard({ title: `Nom de la position ${n}`, value: noms()[n] || "", placeholder: "Atterrissage, de dos…", max: 24, ico: "eye" });
        if (v == null) return;
        const suite = { ...noms() }; if (v.trim()) suite[n] = v.trim(); else delete suite[n];
        mem.set("camera.noms", suite); dessine();
      });
    };
    dessine();
  } });
}
