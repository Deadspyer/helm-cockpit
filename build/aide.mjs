// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fabrique l'aide de Helm : quel écran fait quoi, pour celui qui s'en sert. En français (aide/aide.md → src/aide) et en anglais
// (aide/aide-en.md → src/en/aide), à chaque fois les deux : si l'une a changé sans l'autre, rien n'est fait (jumelles, dans pages.mjs).
// Elle s'ouvre du logo HELM, de Réglages › Application, ou de la fenêtre ÉCRAN d'une tablette (src/ui/core/aide.js).
// Les images et la place des repères viennent de outils/aide/captures.mjs : aide/reperes.json et aide/reperes-en.json.
// Usage : npm run aide   (package.ps1 le lance aussi avant chaque installeur). --valide : une seule des deux langues avait à changer
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { esc, lire, gabarit, inline, jumelles } from "./pages.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const version = JSON.parse(read("package.json")).version;
const LANGUES = {
  fr: { texte: "aide/aide.md", reperes: "aide/reperes.json", sortie: "src/aide", titre: "Aide de Helm", cherche: "Rechercher dans l'aide", grand: "en grand", toutes: "Toutes les pages", retour: "Revenir à Helm" },
  en: { texte: "aide/aide-en.md", reperes: "aide/reperes-en.json", sortie: "src/en/aide", titre: "Helm help", cherche: "Search the help", grand: "full size", toutes: "All pages", retour: "Back to Helm" },
};
let plan = null;

function fabrique(langue) {
const M = LANGUES[langue], REP = JSON.parse(read(M.reperes));

// :::image nom Titre, puis « repère | Nom | Explication » : l'image numérotée et sa légende
let premiere = true;
function image(reste, lignes) {
  const [, nom, titre] = reste.match(/^(\S+) (.+)$/), r = REP[nom], f = `images/${nom}.webp`;
  if (!r || !fs.existsSync(path.join(ROOT, M.sortie, f))) throw new Error(`aide (${langue}) : image à refaire, ${nom}`);
  const l = lignes.map((x) => { const [k, b, t] = x.split(" | "); if (!r.points[k]) throw new Error(`aide : repère « ${k} » absent de l'image ${nom}`); return { p: r.points[k], b, t }; });
  for (const k of Object.keys(r.points)) if (!lignes.some((x) => x.startsWith(k + " | "))) throw new Error(`aide : repère « ${k} » de ${nom} sans explication`);
  const pc = (n, d) => Math.round((n / d) * 10000) / 100, vite = premiere; premiere = false;
  return `<figure class="vue"><a class="im" href="${f}" target="_blank" rel="noopener" aria-label="${esc(titre)}, ${M.grand}"><img src="${f}" width="${r.w}" height="${r.h}" alt="${esc(titre)}"${vite ? "" : ' loading="lazy"'}>${l.map(({ p }, i) => `<i style="--x:${pc(p[0], r.w)}%;--y:${pc(p[1], r.h)}%">${i + 1}</i>`).join("")}</a><ol class="rep">${l.map(({ b, t }) => `<li><b>${inline(b)}</b> <span>${inline(t)}</span></li>`).join("")}</ol></figure>`;
}

const lu = lire(read(M.texte), { nom: `aide (${langue})`, pleins: { image }, plan }), { pages, html } = lu;
if (!plan) { plan = lu.plan; jumelles({ nom: "aide", fr: read(LANGUES.fr.texte), en: read(LANGUES.en.texte), plan, fichier: path.join(ROOT, "aide/jumelles.json") }); }
// Chaque écran de Helm mène à une page qui existe
const ids = new Set(pages.map((p) => p.id));
for (const m of read("src/ui/core/aide.js").match(/PAGES = \{[\s\S]*?\};/)[0].matchAll(/: "([^"]+)"/g)) if (!ids.has(m[1])) throw new Error(`aide : core/aide.js mène à « ${m[1]} », qui n'existe pas`);
if (!ids.has("bienvenue")) throw new Error("aide : la page « bienvenue » manque");

const css = `
main{max-width:1240px}
.vue{margin:0 0 26px}.im{position:relative;display:block;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#000;line-height:0}.im img{width:100%;height:auto;display:block}
.im i{--d:18px;position:absolute;left:clamp(var(--d),var(--x),100% - var(--d));top:clamp(var(--d),var(--y),100% - var(--d));transform:translate(-50%,-50%);width:30px;height:30px;border-radius:50%;background:var(--ac);color:#041018;font:700 17px/30px "Segoe UI",system-ui,sans-serif;text-align:center;box-shadow:0 0 0 3px rgba(4,10,16,.85)}
.rep{list-style:none;counter-reset:r;padding:0;margin:16px 0 0;max-width:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px 26px}
.rep li{counter-increment:r;position:relative;margin:0;padding-left:40px;line-height:1.45}.rep li::before{content:counter(r);position:absolute;left:0;top:-1px;width:28px;height:28px;border-radius:50%;border:2px solid var(--ac);color:var(--ac);font-weight:700;font-size:16px;line-height:24px;text-align:center}
.rep b{display:block;font-weight:600}.rep span{color:var(--dim)}
.call.info{border-color:rgba(76,201,240,.45);background:rgba(76,201,240,.07)}.call.info b{color:var(--ac)}
article>.tw td:first-child{width:38%}
.retour{display:block;width:100%;margin:0 0 14px;font:inherit;font-weight:600;color:#041018;background:var(--ac);border:0;border-radius:9px;padding:12px;cursor:pointer}
.plan{display:none;width:100%;margin:12px 0;font:inherit;font-weight:600;color:var(--tx,#e8f0f8);background:none;border:1px solid var(--line);border-radius:9px;padding:12px;cursor:pointer}
@media(max-width:1300px){.im i{--d:14px;width:24px;height:24px;font-size:14px;line-height:24px;box-shadow:0 0 0 2px rgba(4,10,16,.85)}}
@media(max-width:1000px){#nav a,#res a{padding:11px 12px}.rep{grid-template-columns:1fr}.plan{display:block}#side:not(.ouvert) #nav{display:none}}
@media(max-width:620px){article>.tw td:first-child{font-weight:600}}`;
// Servie par Helm à une tablette : un bouton ferme cet onglet, ou ramène à Helm si la page a pris sa place
// Écran étroit : le menu se replie derrière un bouton, la page passe avant
const script = `
{const s=document.getElementById("side"),b=document.createElement("button");b.className="plan";b.textContent="${M.toutes}";b.setAttribute("aria-expanded","false");const m=(o)=>{s.classList.toggle("ouvert",o);b.setAttribute("aria-expanded",o)};b.onclick=()=>m(!s.classList.contains("ouvert"));document.getElementById("nav").before(b);addEventListener("hashchange",()=>m(false))}
if(location.protocol!=="file:"){const b=document.createElement("button");b.className="retour";b.textContent="${M.retour}";b.onclick=()=>{close();setTimeout(()=>location.href="/",150)};document.getElementById("side").prepend(b)}`;
const logo = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.6c-.9.45-1.3 1-1.3 1.9"/><path d="M12 16.9v.1"/></svg>';

const D = path.join(ROOT, M.sortie);
fs.writeFileSync(path.join(D, "index.html"), gabarit({ pages, html, titre: M.titre, version, logo, par: "aide.mjs", cherche: M.cherche, css, script, langue }));
// Windows perd le « #page » d'une adresse de fichier : une petite page par sujet y mène
fs.rmSync(path.join(D, "p"), { recursive: true, force: true }); fs.mkdirSync(path.join(D, "p"));
for (const p of pages) fs.writeFileSync(path.join(D, "p", p.id + ".html"), `<!DOCTYPE html><html lang="${langue}"><meta charset="utf-8"><title>${M.titre}</title><meta http-equiv="refresh" content="0;url=../index.html#${p.id}"><style>body{background:#06090e}</style></html>\n`);
const poids = Object.keys(REP).reduce((a, n) => a + fs.statSync(path.join(D, "images", n + ".webp")).size, 0);
for (const f of fs.readdirSync(path.join(D, "images"))) if (!REP[path.basename(f, ".webp")]) throw new Error("aide : image inutile, " + f);
console.log(`aide (${langue}) : ${pages.length} pages, ${Object.keys(REP).length} images (${Math.round(poids / 1024)} Ko) → ${path.relative(ROOT, path.join(D, "index.html"))}`);
}
for (const l of Object.keys(LANGUES)) fabrique(l);
