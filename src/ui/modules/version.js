// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Une nouvelle version de Helm est en ligne (services/version.js) : une fenêtre au démarrage, jamais en jeu. Elle dit ce qui change ;
// METTRE À JOUR la télécharge, ferme Helm et ouvre l'installeur. « Plus tard » : elle revient au démarrage suivant.
import { icon } from "../core/icons.js";
import { esc, EN } from "../core/util.js";
import { store } from "../core/store.js";
import { toast, sheet } from "../core/ui.js";

const H = window.helm;
const mo = (o) => `${Math.round(o / 1e6)} ${EN ? "MB" : "Mo"}`;
const enJeu = () => store.gameUp || store.status.state === "connected";

export function montreVersion(e) {
  const n = e.neuf;
  return new Promise((fini) => {
    let off = null, ferme = false;
    const f = sheet({
      title: "Nouvelle version de Helm", ico: "download", size: "md", cls: "maj-helm", dismiss: false, onClose: () => { ferme = true; if (off) off(); fini(); },
      body: (el) => (el.innerHTML = `<p class="maj-v"><span class="num">${esc(e.version)}</span>${icon("chevron")}<b class="num">${esc(n.version)}</b></p>
        <div class="maj-notes scroll">${n.notes.map((b) => `${b.titre ? `<h3 class="set-sub">${esc(b.titre)}</h3>` : ""}<ul>${b.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`).join("")}</div>
        <p class="note maj-suite">${mo(n.octets)}, depuis GitHub. Helm se ferme, l'installeur s'ouvre. Tes réglages ne bougent pas.</p>
        <div class="moi-barre" hidden><i></i></div>`),
      actions: [
        { label: "Plus tard", kind: "ghost", onTap: (close) => close(null) },
        { label: "Mettre à jour", kind: "primary", icon: "download", onTap: (close, b) => prend(close, b) },
      ],
    });
    const suite = (t) => { const p = f.el.querySelector(".maj-suite"); if (p) p.textContent = t; }, barre = f.el.querySelector(".moi-barre");
    async function prend(close, b) {
      b.disabled = true; barre.hidden = false; suite("Téléchargement…");
      off ||= H.version.onEtat((x) => { if (x.travail === "telechargement") { barre.firstElementChild.style.width = x.pct + "%"; suite(`Téléchargement… ${x.pct} %`); } });
      const r = await H.version.telecharge();
      if (ferme) return; // « Plus tard » entre-temps : l'installeur est prêt pour la prochaine fois, il ne s'ouvre pas
      if (!r.pret) { b.disabled = false; barre.hidden = true; return suite(`Le téléchargement n'a pas abouti : ${r.detail || "réessaie"}`); }
      if (!r.installe) { suite("Essai terminé : l'installeur ne s'ouvre que depuis l'application installée."); return; }
      if (enJeu()) { b.disabled = false; barre.hidden = true; return suite("L'installeur est prêt. Quitte le jeu d'abord, puis recommence."); }
      suite("C'est prêt. Helm se ferme, l'installeur s'ouvre…");
      if (!(await H.version.ouvre())) { b.disabled = false; barre.hidden = true; suite("L'installeur ne s'est pas ouvert. Réessaie."); }
      else close(true);
    }
  });
}

// Au démarrage. Rend la main tout de suite s'il n'y a rien à dire
export async function proposeVersion() {
  if (!H.version) return; // sur la tablette, rien : Helm s'installe sur le PC
  const e = await H.version.attend().catch(() => null);
  if (e && e.actif && e.neuf && !enJeu()) await montreVersion(e);
}
// Le bouton de RÉGLAGES
export async function verifieVersion() {
  const e = await H.version.verifier();
  if (e.neuf) return montreVersion(e);
  toast(e.detail ? "GitHub ne répond pas, réessaie plus tard" : `Helm est à jour : ${e.version}`, e.detail ? "warn" : "ok");
}
