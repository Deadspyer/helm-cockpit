// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fiche d'un équipier du salon Discord : son surnom, tes vannes, et ce qu'Iris a retenu de lui.
// Tout reste dans la base de Helm, sur ce PC (tables discord_potes, discord_faits), et s'efface d'ici.
import { icon } from "../core/icons.js";
import { esc, bus } from "../core/util.js";
import { sheet, toast, keyboard, confirmHold } from "../core/ui.js";
import { onTap } from "../core/touch.js";

const H = window.helm;
const lit = async (id) => (await H.potes.all()).find((p) => p.id === id) || null;

export const lignes = (l) => l.map((p) => {
  const n = [p.vannes.length ? `${p.vannes.length} vanne${p.vannes.length > 1 ? "s" : ""}` : "", p.faits.length ? `${p.faits.length} chose${p.faits.length > 1 ? "s" : ""} retenue${p.faits.length > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
  return `<button class="eq-row" data-a="eq:${esc(p.id)}"><span class="eq-av">${esc((p.surnom || p.pseudo).slice(0, 1).toUpperCase())}</span><b>${esc(p.pseudo)}</b><span class="eq-sn">${p.surnom ? `« ${esc(p.surnom)} »` : ""}</span><small>${n || "fiche vide"}</small>${icon("chevron")}</button>`;
}).join("");

// Se résout quand la fiche est fermée
export async function fiche(id) {
  let p = await lit(id);
  if (!p) return;
  return new Promise((fini) => {
    sheet({
      title: p.pseudo, ico: "people", size: "lg", cls: "eq-sheet",
      onClose: () => { bus.emit("equipiers"); fini(); },
      body: (el, close) => {
        const dessine = () => {
          el.innerHTML = `<div class="eq-bloc"><h4>Surnom</h4><button class="set-val" data-e="surnom"><span>${p.surnom ? esc(p.surnom) : `<i>Iris l'appelle ${esc(p.pseudo)}</i>`}</span>${icon("keyboard")}</button></div>
            <div class="eq-cols"><div class="eq-bloc"><h4>Tes vannes</h4>${p.vannes.map((v, i) => `<div class="eq-l"><span>${esc(v)}</span><button class="btn small ghost" data-e="v:${i}" aria-label="Retirer">${icon("trash")}</button></div>`).join("") || `<p class="empty">Iris peut en placer une quand elle lui parle.</p>`}
              <button class="btn small" data-e="vanne">${icon("plus")}<span>Ajouter une vanne</span></button></div>
            <div class="eq-bloc"><h4>Ce qu'Iris a retenu</h4>${p.faits.map((f) => `<div class="eq-l"><span>${esc(f.fait)}</span><button class="btn small ghost" data-e="f:${f.id}" aria-label="Retirer">${icon("trash")}</button></div>`).join("") || `<p class="empty">Rien pour l'instant.</p>`}</div></div>
            <div class="eq-bas"><button class="btn small danger" data-e="oublier">${icon("trash")}<span>Oublier cet équipier</span></button></div>`;
        };
        const garde = async (x) => { await H.potes.set(id, { surnom: p.surnom, vannes: p.vannes, ...x }); p = (await lit(id)) || p; dessine(); };
        dessine();
        onTap(el, "[data-e]", async (b) => {
          const e = b.dataset.e;
          if (e === "surnom") { const v = await keyboard({ title: `Surnom de ${p.pseudo}`, value: p.surnom, placeholder: "Vide : son pseudo", max: 40, ico: "people" }); if (v != null) await garde({ surnom: v }); }
          else if (e === "vanne") {
            if (p.vannes.length >= 20) return toast("Vingt vannes, c'est déjà du harcèlement", "warn");
            const v = await keyboard({ title: `Une vanne sur ${p.pseudo}`, placeholder: "ex. il rate un atterrissage sur deux", max: 160, ico: "chat" });
            if (v && v.trim()) await garde({ vannes: [...p.vannes, v.trim()] });
          } else if (e.startsWith("v:")) await garde({ vannes: p.vannes.filter((_, i) => i !== +e.slice(2)) });
          else if (e.startsWith("f:")) { await H.potes.faitDel(+e.slice(2)); await garde({}); }
          else if (e === "oublier" && (await confirmHold({ title: `Oublier ${p.pseudo} ?`, text: "Son surnom, tes vannes et ce qu'Iris a retenu sont effacés. Une fiche vide reviendra s'il repasse dans ton salon.", label: "Maintenir pour oublier" }))) { await H.potes.del(id); close(); }
        });
      },
    });
  });
}
