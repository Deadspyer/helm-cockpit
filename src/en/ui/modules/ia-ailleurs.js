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
  chatgpt: { nom: "ChatGPT", chez: "OpenAI", limite: "iaChatgptLimite", page: "OpenAI's page opens in your browser. Helm never sees your password.",
    carte: "You sign in with your account, no key to copy. It counts towards your plan.",
    prix: "Every request counts towards your ChatGPT plan's usage. In its settings, you can give Helm a limit and see what it uses." },
  mistral: { nom: "Mistral", chez: "Mistral", limite: "iaMistralLimite", cles: "iaMistral",
    carte: "With a key to copy. The Pro, Max and Team plans include an allowance for apps like Helm.",
    prix: "The Pro, Max and Team plans include a monthly API allowance. Beyond it, or without a plan, you pay extra.",
    cle: "On their site, create a key and copy it right away: it's only shown once." },
  claude: { nom: "Claude", chez: "Anthropic", limite: "iaClaudeLimite", cles: "iaClaude",
    carte: "With a key to copy. The Max, Ultra and Team plans give credits every month. Pro doesn't.",
    prix: "The Max, Ultra and Team plans give API credits every month, to be claimed in claude.ai's settings. With Pro or without a plan, you pay extra.",
    cle: "“Create key”, then “Somewhere else” if the page offers it. In “Scope”, pick a single workspace. Copy it right away: it's only shown once." },
  openrouter: { nom: "OpenRouter", chez: "OpenRouter, then to whoever lends the model", limite: "iaOpenrouterLimite", page: "OpenRouter's page opens in your browser. Check the spending limit there: Helm suggests $5.",
    carte: "One account for many models, some of them free. You sign in on their page, no key to copy.",
    prix: "You buy credits from OpenRouter, with their fees, and Helm picks a small model. There are free ones too, to choose in Iris's settings, but whoever lends them can keep your sentences and use them.",
    age: "OpenRouter is for people aged 18 and over only." },
};
const OU = {
  pc: "On this PC's graphics card. Nothing leaves the machine.",
  machine: "Another PC at home runs it: your graphics card stays with the game. Nothing leaves your network.",
  ligne: "With your ChatGPT, Mistral, Claude or OpenRouter account. It costs money, and it's at your own risk.",
};
export const SEGS_IA = {
  "assistant.iaOu": [["pc", "This PC"], ["machine", "Other machine"], ["ligne", "Online"]],
  "ligne.plafond": [["30", "30"], ["100", "100"], ["300", "300"], ["1000", "1000"]],
  "ligne.modele": [["petit", "Low price"], ["gratuit", "Free"]],
};
const SORTES = {
  petit: "A small paid model, from those who don't keep your sentences.",
  gratuit: "Nothing to pay, but slower. Whoever lends the model can keep your sentences and use them.",
};
const site = async (k) => { const r = await H.app.site(k); if (!r || !r.ok) toast("The site won't open", "warn"); };
// Le plus que ça peut coûter en un mois, arrondi au-dessus
const dollars = (x) => { const n = x < 1 ? Math.ceil(x * 10) / 10 : Math.ceil(x), t = n < 1 ? n.toFixed(2) : String(n); return EN ? "$" + t : t.replace(".", ".") + " $"; };
const auPlus = (p) => `At most ${dollars(p.prix)} a month, before tax, at December 2026 prices.`;

// b : l'état de l'IA (as:brain). ici : les lignes de l'IA de ce PC, écrites par reglages.js
export async function corpsIA({ b, val, sw, seg, ici }) {
  const ou = S("assistant.iaOu", "pc"), choix = row("Where her AI runs", OU[ou] || OU.pc, seg("assistant.iaOu"));
  if (ou === "machine") {
    const a = S("assistant.iaMachine", ""), marche = b.online && b.model;
    return choix
      + row("The other machine", marche ? `It answers, with ${esc(b.model)}.` : a ? `Not linked: ${esc(b.erreur || "no answer")}.` : "Give its address on your network, for example 192.168.1.20.",
        `${a ? pill(marche, "LINKED", "NOT LINKED") : ""}${val("iaAdresse", a, "Its address")}${a ? btn("iaTeste", "Test", "refresh", "ghost") : ""}`, "st")
      + (marche && b.models.length > 1 ? row("Model", "", val("irisModel", b.model)) : "")
      + row("Set up the other machine", "With Ollama or LM Studio.", btn("iaAide", "How to", "search", "ghost"));
  }
  if (ou !== "ligne") return choix + ici;
  const e = await H.ligne.etat(), q = QUI[e.qui], relie = q && e.relie[e.qui];
  const secours = row("This PC's AI, as a backup", "When the online one doesn't answer, and for what never goes online: your Discord crewmates and your character's story.", sw("modules.ai", true));
  if (!relie) return choix + row("Your account", q && e.liaison.etat === "erreur" ? esc(e.liaison.dit) : "Helm first explains what it costs and what goes online.", btn("iaRelier", "Connect", "link"), "st") + secours;
  const p = e.paliers.find((x) => x.n === e.plafond) || e.paliers[0];
  return choix
    + row(q.nom, `${e.compte ? `Uses your ChatGPT plan${e.adresse ? ` (${esc(e.adresse)})` : ""}. ` : ""}${e.pause ? esc(e.pause.dit) + " " : ""}${e.faites} of ${e.plafond} today.`,
      `${pill(e.pret, "CONNECTED", e.faites >= e.plafond ? "LIMIT REACHED" : "PAUSED")}${btn("iaGerer", e.compte ? "Manage" : "My limit", "cog", "ghost")}${btn("iaRelier", "Change", "refresh", "ghost")}${btn("iaDelier", "Disconnect", "trash", "ghost")}`, "st")
    + (e.qui === "openrouter" ? row("Model", SORTES[e.gratuit ? "gratuit" : "petit"], seg("ligne.modele")) : "")
    + row("Daily limit", `Beyond it, Iris goes back to her own lines until tomorrow. ${e.compte ? "" : e.gratuit ? "OpenRouter stops at 50 free requests a day, or 1000 if you've already bought $10 of credits." : auPlus(p)}`, seg("ligne.plafond"))
    + secours;
}

export const ACTES_IA = {
  async iaAdresse() {
    const v = await keyboard({ title: "Address of the other machine", value: S("assistant.iaMachine", ""), placeholder: "192.168.1.20", max: 80 });
    if (v == null) return;
    await setSetting("assistant.iaMachine", v.trim());
    if (v.trim()) await ACTES_IA.iaTeste();
  },
  async iaTeste() {
    const b = await H.as.brain(true);
    toast(b.online && b.model ? `It answers, with ${b.model}` : `Not linked: ${b.erreur || "no answer"}`, b.online && b.model ? "ok" : "warn");
  },
  iaAide,
  iaRelier: () => relier(),
  iaGerer: async () => { const e = await H.ligne.etat(); if (QUI[e.qui]) site(QUI[e.qui].limite); },
  async iaDelier() {
    const e = await H.ligne.etat(), q = QUI[e.qui];
    if (!q || !(await confirmHold({ title: `Unlink ${q.nom}`, text: e.compte ? "Helm stops using your plan, and forgets your sign-in." : "Your key is erased from this PC. To cancel it everywhere, delete it on their site too.", label: "Hold to unlink", ico: "trash" }))) return;
    const r = await H.ligne.oublie(e.qui); toast(r.msg, r.ok ? "ok" : "warn");
  },
};

// ------------------------------------------------------------------ l'autre machine
const PROG = {
  ollama: { nom: "Ollama", etapes: [
    ["Install Ollama on the other machine", "Then download a model, for example “ollama pull mistral-nemo” (about 7 GB)."],
    ["Open it to the network", "In Windows' environment variables, create OLLAMA_HOST with the value 0.0.0.0:11434, then restart Ollama."],
    ["Let it through the firewall", "Port 11434, private network only. Never open this port on your router: anyone could use it."],
    ["Give its address to Helm", "That machine's address on your network, for example 192.168.1.20. A machine name works too."],
  ] },
  lm: { nom: "LM Studio", etapes: [
    ["Install LM Studio on the other machine", "Then download a model, and load it."],
    ["Open it to the network", "In its server settings, turn on “Serve on Local Network”, then start the server."],
    ["Let it through the firewall", "The port it shows, private network only. Never open this port on your router: anyone could use it."],
    ["Give its address to Helm, with the port", "For example 192.168.1.20:1234."],
  ] },
};
function iaAide() {
  let quoi = "ollama";
  sheet({ title: "Her AI on another machine", ico: "chip", size: "lg", cls: "lia", body: (el) => {
    el.innerHTML = `<div class="lia-tete"><div class="lia-choix"></div></div><div class="lia-etapes"></div>
      <p class="lia-mot">It receives what you say to Iris and your character's story. What the game says, your position and your ship, stays on this PC.</p>`;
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
        <p class="ia-mot">Gemini isn't here: Google doesn't accept its subscription being used in another app.</p>`,
      avertit: () => { const q = QUI[qui], p = e.paliers.find((x) => x.n === plafond); return `<div class="ia-av"><div>
          <h3>${icon("alert")}It costs money</h3><p>${q.prix} Helm is free and earns nothing from it.</p>
          <h3>${icon("alert")}Your words go online</h3><p>When Iris has no answer of her own, your sentence goes to ${q.chez}, with her character and her story. Never your position, your ship, your handle, your character's past, or what's said in Discord. They keep it under their own rules.</p>
          <h3>${icon("alert")}It's at your own risk</h3><p>It's your account, under their terms. Helm isn't responsible for the price, an outage, a wrong answer or a blocked account. ${q.age || "Under 18, ask your parents, and check the age they accept."}</p>
        </div><div>
          <h3>Your limit</h3><p>Requests per day, at most.</p><div class="ia-paliers"></div>
          <p class="ia-prix">${qui === "chatgpt" ? "Counted in your plan." : auPlus(p)}</p>
          <p>Set a limit on their side too.</p>${`<button class="btn small ghost" data-f="limite">${icon("planet")}<span>Open ${q.nom}</span></button>`}
          <button class="ia-coche${lu ? " on" : ""}" data-f="lu" role="checkbox" aria-checked="${lu}"><i>${icon("check")}</i><span>I understand: it costs money, and it's at my own risk.</span></button>
        </div></div>${bas(`<button class="btn ghost" data-f="retour">Back</button>`, `<button class="btn primary" data-f="suite"${lu ? "" : " disabled"}>Continue</button>`)}`; },
      relie: () => { const q = QUI[qui], l = e.liaison;
        return (q.page ? `<div class="ia-chat"><p>${attend ? "Your browser has opened. Accept Helm's request, then come back here." : l.etat === "erreur" ? esc(l.dit) + "." : q.page}</p>
            ${attend ? `<button class="btn ghost" data-f="annule">Cancel</button>` : `<button class="btn primary" data-f="page">Continue with ${q.nom}</button>`}</div>`
          : `<div class="lia-etapes">${row(`<span class="step-n">1</span>Create a key for Helm`, q.cle, `<button class="btn small" data-f="cles">${icon("planet")}<span>Open ${q.nom}</span></button>`, "step")}
            ${row(`<span class="step-n">2</span>Paste it here`, "Encrypted on this PC, never shown. It's worth money: don't give it to anyone.", `<button class="btn small primary" data-f="colle">${icon("keyboard")}<span>Paste my key</span></button>`, "step")}</div>`)
          + (attend ? "" : bas(`<button class="btn ghost" data-f="retour">Back</button>`)); },
    };
    const dessine = () => {
      f.setTitle(vue === "choix" ? "Her AI online" : vue === "avertit" ? `Before linking ${QUI[qui].nom}` : `Link ${QUI[qui].nom}`);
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
        const cle = await keyboard({ title: `Your ${QUI[qui].nom} key`, max: 400, secret: true });
        if (!cle) return;
        const r = await H.ligne.pose(qui, cle);
        if (r.ok) fait(); else toast(r.msg, "warn");
      },
    };
    const fait = () => { toast(qui === "chatgpt" ? "Linked: Iris uses your ChatGPT plan" : `${QUI[qui].nom} is linked`, "ok"); f.close(true); };
    H.ligne.etat().then((x) => {
      e = x; plafond = x.plafond;
      const avant = x.relie[x.qui] && x.accord ? x.qui : ""; // abandon en route : le compte d'avant reste celui d'Iris
      f = sheet({ title: "Her AI online", ico: "planet", size: "lg", cls: "lia ia-l", dismiss: false, body: (b) => { el = b; },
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
