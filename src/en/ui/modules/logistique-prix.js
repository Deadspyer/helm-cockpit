// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE, première page de la recherche : ce qu'on a tapé, où l'acheter et où le vendre, côte à côte.
// Les prix viennent des tables d'UEX gardées sur ce PC (services/prix.js, « partout ») : la demande n'en sort pas.
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { esc, setHtml } from "../core/util.js";
import { store } from "../core/store.js";
import { lieux } from "../data/decks.js";
import { offres, sorte, age, RES } from "./acheter.js";

const H = window.helm;
const nb = (n) => Math.round(n).toLocaleString("en-GB");
const SUR = 0.85; // en dessous, le nom trouvé ne fait que ressembler : la recherche montre d'abord ce qui porte vraiment ce nom

export function monte(root) {
  let demande = "", res = null, choisi = 0, encours = null;
  root.innerHTML = `<div class="lp"><section class="card lp-noms"><div class="card-h">${icon("search")}<h3>Found</h3><span class="grow"></span><b class="num"></b></div><div class="ach-objets scroll"></div><p class="ach-src"></p></section>
    <section class="card lp-a"><div class="card-h">${icon("cart")}<h3>Where to buy it</h3><span class="grow"></span><small></small></div><div class="scroll"></div></section>
    <section class="card lp-v"><div class="card-h">${icon("transfer")}<h3>Where to sell it</h3><span class="grow"></span><small></small></div><div class="scroll"></div></section></div>`;
  const q = (s) => root.querySelector(s), objet = () => (res && res.objets && res.objets[choisi]) || null;

  const colonne = (sel, f, vide) => {
    const p = f && f.pres && f.pres.rang < 3 && f.pres !== f.offres[0] && (f.pres.lieu !== f.offres[0].lieu || f.pres.boutique !== f.offres[0].boutique) ? f.pres : null;
    setHtml(q(`${sel} small`), f ? (f.cat === RES ? "aUEC per SCU" : "aUEC") : "");
    setHtml(q(`${sel} .scroll`), !f ? `<p class="empty">${vide}</p>` : `${p ? `<div class="lp-t">NEAREST</div>${offres({ ...f, offres: [p] })}` : ""}<div class="lp-t">${f.vente ? "BEST PRICE FIRST" : "CHEAPEST FIRST"}</div>${offres(f)}`);
  };
  function dessine() {
    const l = (res && res.objets) || [], o = objet();
    setHtml(q(".lp-noms .num"), l.length ? String(l.length) : "");
    setHtml(q(".ach-objets"), l.map((x, i) => `<button class="${i === choisi ? "on" : ""}" data-lp="${i}"><b>${esc(x.nom)}</b><small>${esc(sorte(x.cat))}${x.cat === RES ? ", per SCU" : ""}</small><span class="num">${nb((x.a || x.v).offres[0].prix)}</span></button>`).join("")
      || `<p class="empty">${encours ? "Reading prices…" : !res || !res.ok ? "Prices unavailable: UEX isn't responding." : `Nothing by that name in shops or with buyers. Try the in-game name, or part of the name.`}</p>`);
    colonne(".lp-a", o && o.a, o ? `No known shop sells it.${o.cat === RES ? " You mine it or refine it." : ""}` : "");
    colonne(".lp-v", o && o.v, o ? "No known terminal buys it." : "");
    setHtml(q(".ach-src"), `Prices reported by players on UEX (uexcorp.space)${res && res.at ? `, received ${age(res.at)}` : ""}.`);
  }
  onTap(root, "[data-lp]", (b) => { choisi = +b.dataset.lp; dessine(); });

  return {
    // Une demande déjà lue n'est pas relue : la page se redessine souvent pendant une recherche
    async compte(t) {
      if (t !== demande || (!res && !encours)) {
        demande = t; res = null; choisi = 0;
        const moi = encours = H.prix.partout(t, lieux(store.frame)).catch(() => ({ ok: false }));
        dessine();
        const r = await moi;
        if (encours !== moi) return 0; // une autre demande est partie entre-temps
        encours = null; res = r; dessine();
      } else if (encours) await encours;
      return ((res && res.objets) || []).length;
    },
    sur: () => !!(res && res.objets && res.objets.length && res.objets[0].score >= SUR),
    nom: () => (objet() || {}).nom || "",
  };
}
