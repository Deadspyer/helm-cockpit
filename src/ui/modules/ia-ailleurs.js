// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Réglages › Iris › « Elle te répond librement » : où tourne son IA. Sur ce PC, sur une autre machine de la maison, ou en ligne avec le
// compte du joueur (main/services/ia-reseau.js et ia-ligne.js). En ligne : rien ne se relie avant l'avertissement, lu et coché.
import { esc, EN } from "../core/util.js";
import { icon } from "../core/icons.js";
import { tap, onTap } from "../core/touch.js";
import { sheet, keyboard, segmented, toast, confirmHold } from "../core/ui.js";
import { S, setSetting } from "../core/store.js";
import { row, btn, pill } from "./liaisons.js";

const H = window.helm;
const QUI = { // page : le compte se relie sur leur page, dans le navigateur ; sinon, une clé à copier
  chatgpt: { nom: "ChatGPT", chez: "OpenAI", limite: "iaChatgptLimite", page: "La page d'OpenAI s'ouvre dans ton navigateur. Helm ne voit jamais ton mot de passe.",
    carte: "Tu te connectes avec ton compte, sans clé à copier. Ça compte dans ton abonnement.",
    prix: "Chaque demande compte dans l'usage de ton abonnement ChatGPT. Dans ses réglages, tu peux donner une limite à Helm et voir ce qu'il prend." },
  mistral: { nom: "Mistral", chez: "Mistral", limite: "iaMistralLimite", cles: "iaMistral",
    carte: "Avec une clé à copier. Les abonnements Pro, Max et Team comprennent un quota pour les applis comme Helm.",
    prix: "Les abonnements Pro, Max et Team comprennent un quota d'API chaque mois. Au-delà, ou sans abonnement, tu paies en plus.",
    cle: "Sur leur site, crée une clé et copie-la tout de suite : elle ne s'affiche qu'une fois." },
  claude: { nom: "Claude", chez: "Anthropic", limite: "iaClaudeLimite", cles: "iaClaude",
    carte: "Avec une clé à copier. Les abonnements Max, Ultra et Team donnent des crédits chaque mois. Pro n'en donne pas.",
    prix: "Les abonnements Max, Ultra et Team donnent des crédits d'API chaque mois, à demander dans les réglages de claude.ai. Avec Pro ou sans abonnement, tu paies en plus.",
    cle: "« Create key », puis « Somewhere else » si la page le propose. Dans « Scope », choisis un seul espace de travail. Copie-la tout de suite : elle ne s'affiche qu'une fois." },
  openrouter: { nom: "OpenRouter", chez: "OpenRouter, puis chez celui qui prête le modèle", limite: "iaOpenrouterLimite", page: "La page d'OpenRouter s'ouvre dans ton navigateur. Vérifies-y la limite de dépense : Helm propose 5 $.",
    carte: "Un seul compte pour beaucoup de modèles, dont des gratuits. Tu te connectes sur leur page, sans clé à copier.",
    prix: "Tu achètes des crédits chez OpenRouter, avec leurs frais, et Helm prend un petit modèle. Il y en a aussi des gratuits, à choisir dans les réglages d'Iris, mais ceux qui les prêtent peuvent garder tes phrases et s'en servir.",
    age: "OpenRouter est réservé aux plus de 18 ans." },
};
const OU = {
  pc: "Sur la carte graphique de ce PC. Rien ne sort de la machine.",
  machine: "Un autre PC de la maison la fait tourner : ta carte graphique reste au jeu. Rien ne sort de ton réseau.",
  ligne: "Avec ton compte ChatGPT, Mistral, Claude ou OpenRouter. C'est payant, et à tes risques.",
};
export const SEGS_IA = {
  "assistant.iaOu": [["pc", "Ce PC"], ["machine", "Autre machine"], ["ligne", "En ligne"]],
  "ligne.plafond": [["30", "30"], ["100", "100"], ["300", "300"], ["1000", "1000"]],
  "ligne.modele": [["petit", "Petit prix"], ["gratuit", "Gratuit"]],
};
const SORTES = {
  petit: "Un petit modèle payant, chez ceux qui ne gardent pas tes phrases.",
  gratuit: "Rien à payer, mais plus lent. Celui qui prête le modèle peut garder tes phrases et s'en servir.",
};
const site = async (k) => { const r = await H.app.site(k); if (!r || !r.ok) toast("Le site ne s'ouvre pas", "warn"); };
// Le plus que ça peut coûter en un mois, arrondi au-dessus
const dollars = (x) => { const n = x < 1 ? Math.ceil(x * 10) / 10 : Math.ceil(x), t = n < 1 ? n.toFixed(2) : String(n); return EN ? "$" + t : t.replace(".", ",") + " $"; };
const auPlus = (p) => `Au plus ${dollars(p.prix)} par mois, hors taxes, aux prix de décembre 2026.`;

// b : l'état de l'IA (as:brain). ici : les lignes de l'IA de ce PC, écrites par reglages.js
export async function corpsIA({ b, val, sw, seg, ici }) {
  const ou = S("assistant.iaOu", "pc"), choix = row("Où tourne son IA", OU[ou] || OU.pc, seg("assistant.iaOu"));
  if (ou === "machine") {
    const a = S("assistant.iaMachine", ""), marche = b.online && b.model;
    return choix
      + row("L'autre machine", marche ? `Elle répond, avec ${esc(b.model)}.` : a ? `Pas reliée : ${esc(b.erreur || "pas de réponse")}.` : "Donne son adresse sur ton réseau, par exemple 192.168.1.20.",
        `${a ? pill(marche, "RELIÉE", "PAS RELIÉE") : ""}${val("iaAdresse", a, "Son adresse")}${a ? btn("iaTeste", "Tester", "refresh", "ghost") : ""}`, "st")
      + (marche && b.models.length > 1 ? row("Modèle", "", val("irisModel", b.model)) : "")
      + row("Préparer l'autre machine", "Avec Ollama ou LM Studio.", btn("iaAide", "Comment faire", "search", "ghost"));
  }
  if (ou !== "ligne") return choix + ici;
  const e = await H.ligne.etat(), q = QUI[e.qui], relie = q && e.relie[e.qui];
  const secours = row("IA de ce PC, en secours", "Quand la ligne ne répond pas, et pour ce qui ne part jamais sur Internet : tes équipiers Discord et l'histoire de ton personnage.", sw("modules.ai", true));
  if (!relie) return choix + row("Ton compte", q && e.liaison.etat === "erreur" ? esc(e.liaison.dit) : "Helm t'explique d'abord ce que ça coûte et ce qui part sur Internet.", btn("iaRelier", "Relier", "link"), "st") + secours;
  const p = e.paliers.find((x) => x.n === e.plafond) || e.paliers[0];
  return choix
    + row(q.nom, `${e.compte ? `Utilise ton abonnement ChatGPT${e.adresse ? ` (${esc(e.adresse)})` : ""}. ` : ""}${e.pause ? esc(e.pause.dit) + " " : ""}${e.faites} sur ${e.plafond} aujourd'hui.`,
      `${pill(e.pret, "RELIÉ", e.faites >= e.plafond ? "PLAFOND ATTEINT" : "EN PAUSE")}${btn("iaGerer", e.compte ? "Gérer" : "Ma limite", "cog", "ghost")}${btn("iaRelier", "Changer", "refresh", "ghost")}${btn("iaDelier", "Délier", "trash", "ghost")}`, "st")
    + (e.qui === "openrouter" ? row("Modèle", SORTES[e.gratuit ? "gratuit" : "petit"], seg("ligne.modele")) : "")
    + row("Plafond par jour", `Au-delà, Iris reprend ses phrases à elle jusqu'à demain. ${e.compte ? "" : e.gratuit ? "OpenRouter s'arrête à 50 demandes gratuites par jour, ou 1000 si tu as déjà acheté 10 $ de crédits." : auPlus(p)}`, seg("ligne.plafond"))
    + secours;
}

export const ACTES_IA = {
  async iaAdresse() {
    const v = await keyboard({ title: "Adresse de l'autre machine", value: S("assistant.iaMachine", ""), placeholder: "192.168.1.20", max: 80 });
    if (v == null) return;
    await setSetting("assistant.iaMachine", v.trim());
    if (v.trim()) await ACTES_IA.iaTeste();
  },
  async iaTeste() {
    const b = await H.as.brain(true);
    toast(b.online && b.model ? `Elle répond, avec ${b.model}` : `Pas reliée : ${b.erreur || "pas de réponse"}`, b.online && b.model ? "ok" : "warn");
  },
  iaAide,
  iaRelier: () => relier(),
  iaGerer: async () => { const e = await H.ligne.etat(); if (QUI[e.qui]) site(QUI[e.qui].limite); },
  async iaDelier() {
    const e = await H.ligne.etat(), q = QUI[e.qui];
    if (!q || !(await confirmHold({ title: `Délier ${q.nom}`, text: e.compte ? "Helm n'utilise plus ton abonnement, et oublie ta connexion." : "Ta clé est effacée de ce PC. Pour l'annuler partout, supprime-la aussi sur leur site.", label: "Maintenir pour délier", ico: "trash" }))) return;
    const r = await H.ligne.oublie(e.qui); toast(r.msg, r.ok ? "ok" : "warn");
  },
};

// ------------------------------------------------------------------ l'autre machine
const PROG = {
  ollama: { nom: "Ollama", etapes: [
    ["Installe Ollama sur l'autre machine", "Puis télécharge un modèle, par exemple « ollama pull mistral-nemo » (environ 7 Go)."],
    ["Ouvre-le au réseau", "Dans les variables d'environnement de Windows, crée OLLAMA_HOST avec la valeur 0.0.0.0:11434, puis relance Ollama."],
    ["Laisse-le passer dans le pare-feu", "Port 11434, réseau privé seulement. N'ouvre jamais ce port sur ta box : n'importe qui pourrait s'en servir."],
    ["Donne son adresse à Helm", "Celle de cette machine sur ton réseau, par exemple 192.168.1.20. Un nom de machine va aussi."],
  ] },
  lm: { nom: "LM Studio", etapes: [
    ["Installe LM Studio sur l'autre machine", "Puis télécharge un modèle, et charge-le."],
    ["Ouvre-le au réseau", "Dans les réglages de son serveur, allume « Serve on Local Network », puis démarre le serveur."],
    ["Laisse-le passer dans le pare-feu", "Le port qu'il affiche, réseau privé seulement. N'ouvre jamais ce port sur ta box : n'importe qui pourrait s'en servir."],
    ["Donne son adresse à Helm, avec le port", "Par exemple 192.168.1.20:1234."],
  ] },
};
function iaAide() {
  let quoi = "ollama";
  sheet({ title: "Son IA sur une autre machine", ico: "chip", size: "lg", cls: "lia", body: (el) => {
    el.innerHTML = `<div class="lia-tete"><div class="lia-choix"></div></div><div class="lia-etapes"></div>
      <p class="lia-mot">Elle reçoit ce que tu dis à Iris et l'histoire de ton personnage. Ce que dit le jeu, ta position et ton vaisseau, reste sur ce PC.</p>`;
    const dessine = () => { el.querySelector(".lia-etapes").innerHTML = PROG[quoi].etapes.map(([t, d], i) => row(`<span class="step-n">${i + 1}</span>${t}`, d, "", "step")).join(""); };
    segmented(el.querySelector(".lia-choix"), Object.entries(PROG).map(([id, p]) => ({ id, label: p.nom })), quoi, (v) => { quoi = v; dessine(); });
    dessine();
  } });
}

// ------------------------------------------------------------------ en ligne : choisir, être prévenu, relier
export function relier() {
  return new Promise((fini) => {
    let vue = "choix", qui = "", plafond = 30, lu = false, f = null, el = null, attend = false, e = null, libere = () => {};
    const va = (v) => { vue = v; dessine(); f.body.scrollTop = 0; };
    const bas = (...l) => `<div class="ia-bas">${l.join("")}</div>`;
    const vues = {
      choix: () => `<div class="ia-cartes">${Object.entries(QUI).map(([id, q]) => `<button class="ia-carte" data-qui="${id}"><b>${q.nom}</b><span>${q.carte}</span></button>`).join("")}</div>
        <p class="ia-mot">Gemini n'y est pas : Google n'accepte pas que son abonnement serve dans une autre application.</p>`,
      avertit: () => { const q = QUI[qui], p = e.paliers.find((x) => x.n === plafond); return `<div class="ia-av"><div>
          <h3>${icon("alert")}C'est payant</h3><p>${q.prix} Helm est gratuit et ne touche rien là-dessus.</p>
          <h3>${icon("alert")}Tes mots partent sur Internet</h3><p>Quand Iris n'a pas de réponse à elle, ta phrase part chez ${q.chez}, avec son caractère et son histoire. Jamais ta position, ton vaisseau, ton pseudo, le passé de ton personnage, ni ce qui se dit dans Discord. Ils la gardent selon leurs règles.</p>
          <h3>${icon("alert")}C'est à tes risques</h3><p>C'est ton compte, sous leurs conditions. Helm n'est responsable ni du prix, ni d'une panne, ni d'une réponse fausse, ni d'un compte bloqué. ${q.age || "Avant 18 ans, demande à tes parents, et vérifie l'âge qu'ils acceptent."}</p>
        </div><div>
          <h3>Ton plafond</h3><p>Demandes par jour, au plus.</p><div class="ia-paliers"></div>
          <p class="ia-prix">${qui === "chatgpt" ? "Compté dans ton abonnement." : auPlus(p)}</p>
          <p>Pose aussi une limite chez eux.</p>${`<button class="btn small ghost" data-f="limite">${icon("planet")}<span>Ouvrir ${q.nom}</span></button>`}
          <button class="ia-coche${lu ? " on" : ""}" data-f="lu" role="checkbox" aria-checked="${lu}"><i>${icon("check")}</i><span>J'ai compris : c'est payant, et c'est à mes risques.</span></button>
        </div></div>${bas(`<button class="btn ghost" data-f="retour">Retour</button>`, `<button class="btn primary" data-f="suite"${lu ? "" : " disabled"}>Continuer</button>`)}`; },
      relie: () => { const q = QUI[qui], l = e.liaison;
        return (q.page ? `<div class="ia-chat"><p>${attend ? "Ton navigateur s'est ouvert. Accepte la demande de Helm, puis reviens ici." : l.etat === "erreur" ? esc(l.dit) + "." : q.page}</p>
            ${attend ? `<button class="btn ghost" data-f="annule">Annuler</button>` : `<button class="btn primary" data-f="page">Continuer avec ${q.nom}</button>`}</div>`
          : `<div class="lia-etapes">${row(`<span class="step-n">1</span>Fais une clé pour Helm`, q.cle, `<button class="btn small" data-f="cles">${icon("planet")}<span>Ouvrir ${q.nom}</span></button>`, "step")}
            ${row(`<span class="step-n">2</span>Colle-la ici`, "Chiffrée sur ce PC, jamais affichée. Elle vaut de l'argent : ne la donne à personne.", `<button class="btn small primary" data-f="colle">${icon("keyboard")}<span>Coller ma clé</span></button>`, "step")}</div>`)
          + (attend ? "" : bas(`<button class="btn ghost" data-f="retour">Retour</button>`)); },
    };
    const dessine = () => {
      f.setTitle(vue === "choix" ? "Son IA en ligne" : vue === "avertit" ? `Avant de relier ${QUI[qui].nom}` : `Relier ${QUI[qui].nom}`);
      el.innerHTML = vues[vue]();
      const p = el.querySelector(".ia-paliers");
      if (p) segmented(p, e.paliers.map((x) => ({ id: String(x.n), label: String(x.n) })), String(plafond), (v) => { plafond = Number(v); dessine(); });
    };
    const ACTE = {
      limite: () => site(QUI[qui].limite), cles: () => site(QUI[qui].cles),
      lu: () => { lu = !lu; dessine(); },
      retour: () => va(vue === "relie" ? "avertit" : "choix"),
      suite: async () => { if (!lu) return; e = await H.ligne.accord(qui, plafond); if (e.relie[qui]) return fait(); va("relie"); },
      annule: async () => { attend = false; e = await H.ligne.annule(); dessine(); },
      page: async () => { attend = true; dessine(); const r = await H.ligne.connecte(qui); if (!r.ok) { attend = false; toast(r.msg, "warn"); dessine(); } },
      colle: async () => {
        const cle = await keyboard({ title: `Ta clé ${QUI[qui].nom}`, max: 400, secret: true });
        if (!cle) return;
        const r = await H.ligne.pose(qui, cle);
        if (r.ok) fait(); else toast(r.msg, "warn");
      },
    };
    const fait = () => { toast(qui === "chatgpt" ? "Relié : Iris utilise ton abonnement ChatGPT" : `${QUI[qui].nom} est relié`, "ok"); f.close(true); };
    H.ligne.etat().then((x) => {
      e = x; plafond = x.plafond;
      const avant = x.relie[x.qui] && x.accord ? x.qui : ""; // abandon en route : le compte d'avant reste celui d'Iris
      f = sheet({ title: "Son IA en ligne", ico: "planet", size: "lg", cls: "lia ia-l", dismiss: false, body: (b) => { el = b; },
        onClose: async (ok) => { libere(); if (attend) await H.ligne.annule(); if (!ok && avant && avant !== e.qui) await H.ligne.accord(avant, x.plafond); fini(); } });
      onTap(el, "[data-qui]", (c) => { if (qui !== c.dataset.qui) lu = false; qui = c.dataset.qui; va("avertit"); });
      onTap(el, "[data-f]", (c) => ACTE[c.dataset.f]());
      ecoute = (n) => { e = n; if (!attend || n.liaison.etat === "attente") return; attend = false; if (n.relie[qui]) fait(); else if (vue === "relie") dessine(); };
      libere = () => { ecoute = null; };
      dessine();
    });
  });
}
let ecoute = null; // la fenêtre ouverte suit la page de connexion
export function initIA(change) { if (H.ligne) H.ligne.onChange((e) => { if (ecoute) ecoute(e); change(); }); }
