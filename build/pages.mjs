// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que partagent les deux pages écrites en texte simple, le wiki des développeurs (wiki.mjs) et l'aide (aide.mjs) :
// la lecture du texte, le tri des liens morts, la mise en page, le menu et la recherche. Une seule page, rien à charger.
// Chacune existe en français et en anglais (aide.md et aide-en.md, wiki.md et wiki-en.md) : même plan, mêmes images, mêmes adresses.
// jumelles() arrête la fabrication quand l'une a bougé sans l'autre.
import fs from "node:fs";
import crypto from "node:crypto";

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const table = (head, rows, cls = "") => `<div class="tw"><table class="${cls}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-h="${esc(head[i].replace(/<[^>]+>/g, ""))}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
export const inline = (s) => {
  const keep = [];
  return esc(s).replace(/`([^`]+)`/g, (m, c) => `\u0000${keep.push(`<code>${c}</code>`) - 1}\u0000`)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\[([^\]]+)\]\((#[^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/« /g, "«\u00a0").replace(/ ([»:;!?])/g, "\u00a0$1").replace(/(\d) (\d{3})\b/g, "$1\u00a0$2").replace(/\u0000(\d+)\u0000/g, (m, i) => keep[i]);
};
const cells = (l) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));

// Texte → pages. blocs : { nom: () => html } pour {{nom}} ; pleins : { nom: (titre, lignes, page) => html } pour :::nom titre … :::
// plan : les adresses des titres, dans l'ordre. L'anglais prend celles du français : un lien vaut dans les deux langues
export function lire(texte, { nom = "page", blocs = {}, pleins = {}, plan = null } = {}) {
  const pages = [], suite = [], reste = plan && [...plan];
  const adresse = (id) => { const x = reste ? reste.shift() : id; suite.push(x); return x; };
  let group = "", cur = null, i = 0;
  const L = texte.split("\n");
  const block = (re) => { const out = []; while (i < L.length && re.test(L[i])) out.push(L[i++]); return out; };
  while (i < L.length) {
    const l = L[i];
    let m;
    if (!l.trim()) i++;
    else if ((m = l.match(/^@groupe (.+)/))) { group = m[1]; i++; }
    else if ((m = l.match(/^# (.+)/))) { cur = { id: adresse(slug(m[1])), title: m[1], group, html: [] }; pages.push(cur); i++; }
    else if ((m = l.match(/^(###?) (.+)/))) { const h = "h" + m[1].length; cur.html.push(`<${h} id="${adresse(cur.id + "-" + slug(m[2]))}">${inline(m[2])}</${h}>`); i++; }
    else if ((m = l.match(/^\{\{(\w+)\}\}$/))) { if (!blocs[m[1]]) throw new Error(nom + " : bloc inconnu " + l); cur.html.push(blocs[m[1]]()); i++; }
    else if (l.startsWith("```")) { const b = []; i++; while (!L[i].startsWith("```")) b.push(L[i++]); i++; cur.html.push(`<pre><code>${esc(b.join("\n"))}</code></pre>`); }
    else if ((m = l.match(/^:::(\w+) (.+)/)) && pleins[m[1]]) { const b = []; i++; while (L[i] !== ":::") b.push(L[i++]); i++; cur.html.push(pleins[m[1]](m[2], b, cur)); }
    else if (l === ":::flux") { const b = []; i++; while (L[i] !== ":::") b.push(L[i++]); i++; cur.html.push(`<ol class="flux">${b.map((x) => { const [a, t] = x.split(" | "); return `<li><b>${inline(a)}</b><span>${inline(t || "")}</span></li>`; }).join("")}</ol>`); }
    else if ((m = l.match(/^> \[!(\w+)\] (.+)/))) { i++; const b = block(/^> /).map((x) => x.slice(2)); cur.html.push(`<aside class="call ${m[1]}"><b>${inline(m[2])}</b><p>${inline(b.join(" "))}</p></aside>`); }
    else if (l.startsWith("<")) cur.html.push(block(/\S/).join("\n"));
    else if (l.startsWith("|")) { const b = block(/^\|/).map(cells); cur.html.push(table(b[0].map(inline), b.slice(2).map((r) => b[0].map((h, k) => inline(r[k] || ""))))); }
    else if (/^- /.test(l)) cur.html.push(`<ul>${block(/^- /).map((x) => `<li>${inline(x.slice(2))}</li>`).join("")}</ul>`);
    else if (/^\d+\. /.test(l)) cur.html.push(`<ol>${block(/^\d+\. /).map((x) => `<li>${inline(x.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>`);
    else cur.html.push(`<p>${inline(block(/^[^#|<>@`:{\-\s]/).join(" ") || L[i++])}</p>`);
  }
  // Un lien vers une page ou un titre qui n'existe pas arrête la fabrication
  const html = pages.map((p) => p.html.join("\n"));
  const ids = new Set([...pages.map((p) => p.id), ...html.flatMap((h) => [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))]);
  for (const [k, h] of html.entries()) for (const m of h.matchAll(/href="#([^"]+)"/g)) if (!ids.has(m[1])) throw new Error(`${nom} : lien mort #${m[1]} dans « ${pages[k].title} »`);
  return { pages, html, plan: suite };
}

// Le dessin d'un texte, ligne par ligne : tout ce qui doit être pareil dans les deux langues
const forme = (l) => {
  const m = /^(#{1,3} |@groupe |- |\d+\. |> \[!\w+\] |> |```)/.exec(l), liens = [...l.matchAll(/\]\((#[^)]+)\)/g)].map((x) => x[1]).sort().join(" ");
  const g = m ? m[1].replace(/\d+/, "1") : l.startsWith("|") ? "| × " + cells(l).length : l.startsWith(":::") ? l.split(" ").slice(0, l.startsWith(":::image") ? 2 : 1).join(" ") : /^[\w-]+ \| /.test(l) ? l.split(" | ")[0] + " | × " + l.split(" | ").length : /^(\{\{|<)/.test(l) ? l.slice(0, 12) : "texte";
  return g + (liens && " " + liens);
};
const lignes = (t) => { let flux = false; return t.split("\n").map((l, i) => { if (l.startsWith(":::")) flux = l === ":::flux"; return [l, i + 1, flux && !l.startsWith(":::") ? "étape × " + l.split(" | ").length : l.trim() && forme(l)]; }).filter(([l]) => l.trim()); };
const parties = (t) => { const o = [[]]; for (const l of t.split("\n")) { if (/^#{1,3} /.test(l)) o.push([]); o.at(-1).push(l); } return o.slice(1).map((x) => crypto.createHash("sha1").update(x.join("\n").trim()).digest("hex").slice(0, 10)); };
// Les deux textes ont-ils bougé ensemble ? fichier garde l'empreinte de chaque partie, en français et en anglais, telle qu'elle a été relue
// Une faute corrigée dans une seule langue : relancer avec --valide, une fois l'autre relue
export function jumelles({ nom, fr, en, plan, fichier, valide = process.argv.includes("--valide") }) {
  const a = lignes(fr), b = lignes(en);
  for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i]?.[2] ?? "rien", y = b[i]?.[2] ?? "rien"; if (x !== y) throw new Error(`${nom} : le français et l'anglais n'ont plus le même plan. Français, ligne ${a[i]?.[1] ?? "fin"} : ${x}. Anglais, ligne ${b[i]?.[1] ?? "fin"} : ${y}`); }
  const F = parties(fr), E = parties(en), vu = fs.existsSync(fichier) ? JSON.parse(fs.readFileSync(fichier, "utf8")) : {}, mal = [];
  const partis = new Set(Object.entries(vu).filter(([id]) => !plan.includes(id)).map(([, v]) => v[1])); // un titre renommé change d'adresse : sa partie se reconnaît à l'anglais resté pareil
  for (const [i, id] of plan.entries()) { const v = vu[id]; if (!v && !valide && partis.has(E[i])) mal.push(`« ${id} » a changé de titre en français, pas en anglais`); if (!v || valide) continue; if (v[0] !== F[i] && v[1] === E[i]) mal.push(`« ${id} » a changé en français, pas en anglais`); if (v[0] === F[i] && v[1] !== E[i]) mal.push(`« ${id} » a changé en anglais, pas en français`); }
  if (mal.length) throw new Error(`${nom} : ${mal.join(" ; ")}. Faire la même modification des deux côtés, ou relancer avec --valide si l'autre texte n'a pas à changer`);
  const t = "{\n" + plan.map((id, i) => `  ${JSON.stringify(id)}: ${JSON.stringify([F[i], E[i]])}`).join(",\n") + "\n}\n";
  if (!fs.existsSync(fichier) || fs.readFileSync(fichier, "utf8") !== t) fs.writeFileSync(fichier, t);
}

// Les mots de la page elle-même
const MOTS = {
  fr: { cherche: "Rechercher", avant: "Page précédente", apres: "Page suivante", rien: "Aucun résultat." },
  en: { cherche: "Search", avant: "Previous page", apres: "Next page", rien: "No results." },
};

// La page entière. css et script : ce que l'une des deux a en plus
export function gabarit({ pages, html, titre, version, logo, par, cherche, css = "", script = "", langue = "fr" }) {
  const M = MOTS[langue];
  const nav = [...new Set(pages.map((p) => p.group))].map((g) => `<h3>${esc(g)}</h3>${pages.filter((p) => p.group === g).map((p) => `<a href="#${p.id}">${esc(p.title)}</a>`).join("")}`).join("");
  return `<!DOCTYPE html>
<!-- Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt. Page faite par build/${par} : ne pas la modifier à la main. -->
<html lang="${langue}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)}</title>
<style>
:root{--bg:#06090e;--side:#0a1017;--card:#0d141d;--card2:#121c28;--line:rgba(130,180,220,.16);--tx:#e8f0f7;--dim:#a3b4c4;--ac:#4cc9f0;--warn:#fbbf24;color-scheme:dark}
*{box-sizing:border-box}
html{scroll-padding-top:24px}
body{margin:0;background:var(--bg);color:var(--tx);font:18px/1.6 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;display:grid;grid-template-columns:290px minmax(0,1fr);min-height:100vh}
a{color:var(--ac)}
:focus-visible{outline:3px solid var(--ac);outline-offset:2px;border-radius:6px}
#side{position:sticky;top:0;height:100vh;overflow-y:auto;background:var(--side);border-right:1px solid var(--line);padding:22px 16px 40px;scrollbar-width:thin}
.logo{display:flex;align-items:center;gap:12px;padding:0 8px 16px;font-size:21px;font-weight:600;color:var(--tx);text-decoration:none}
.logo svg{width:34px;height:34px;color:var(--ac);flex:none}.logo small{display:block;font-size:15px;font-weight:400;color:var(--dim)}
#q{width:100%;font:inherit;font-size:17px;color:var(--tx);background:var(--card2);border:1px solid var(--line);border-radius:9px;padding:10px 12px}
#q::placeholder{color:var(--dim)}
#nav h3{font-size:15px;font-weight:600;color:var(--dim);margin:22px 8px 6px}
#nav a,#res a{display:block;color:var(--tx);text-decoration:none;padding:7px 12px;border-radius:8px;line-height:1.35}
#nav a:hover,#res a:hover{background:var(--card2)}
#nav a[aria-current=page]{background:rgba(76,201,240,.16);color:var(--ac);font-weight:600}
#res a{margin-top:8px;border:1px solid var(--line)}#res small{display:block;font-size:15px;color:var(--dim)}#res p{color:var(--dim);margin:16px 8px}
main{padding:44px 48px 90px;max-width:1080px;width:100%}
h1{font-size:36px;line-height:1.2;margin:0 0 20px;font-weight:650;text-wrap:balance}
h2{font-size:24px;line-height:1.3;margin:44px 0 12px;font-weight:600}
main h3{font-size:20px;line-height:1.3;margin:32px 0 10px;font-weight:600;color:var(--ac)}
p{margin:0 0 14px;max-width:70ch}ul,ol{margin:0 0 18px;padding-left:26px;max-width:74ch}li{margin:7px 0}
code{font:.87em Consolas,"Cascadia Mono",monospace;background:var(--card2);border-radius:5px;padding:2px 6px;overflow-wrap:anywhere}
pre{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px 18px;overflow-x:auto;margin:0 0 18px;line-height:1.5}pre code{background:none;padding:0;font-size:16px;overflow-wrap:normal}
.tw{overflow-x:auto;margin:0 0 20px;border:1px solid var(--line);border-radius:10px;background:var(--card)}
table{border-collapse:collapse;width:100%}th{font-size:16px;font-weight:600;color:var(--dim);text-align:left;padding:10px 16px;border-bottom:1px solid var(--line)}
td{padding:11px 16px;vertical-align:top;border-top:1px solid var(--line)}tbody tr:first-child td{border-top:0}
.files td:first-child,.set td:first-child,.cols td:first-child{width:30%}.files td:nth-child(2){text-align:right;font-variant-numeric:tabular-nums;color:var(--dim);width:90px}.files td:nth-child(3){font-size:17px}
.chan td:first-child{width:150px}.ch{display:grid;grid-template-columns:96px minmax(0,1fr);line-height:2}.ch i{font-style:normal;color:var(--dim);font-size:16px}
.deps{table-layout:fixed}.deps th:first-child{width:24%}.deps td{line-height:2}.deps code{white-space:nowrap}
.vide,.note,.path{color:var(--dim)}.path{margin-top:-8px}
.call{border:1px solid rgba(251,191,36,.45);background:rgba(251,191,36,.07);border-radius:10px;padding:14px 18px;margin:0 0 20px;max-width:76ch}.call b{color:var(--warn);font-weight:600}.call p{margin:4px 0 0}
.nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:10px;overflow:hidden;margin:0 0 10px}
.nums div{background:var(--card);padding:14px 18px;display:flex;flex-direction:column-reverse;justify-content:flex-end}.nums dt{color:var(--dim);font-size:16px;line-height:1.35}.nums dd{margin:0;font-size:29px;font-weight:600;line-height:1.3}
.flux{counter-reset:n;list-style:none;padding:0;max-width:none;display:flex;flex-wrap:wrap;gap:12px 30px;margin:0 0 22px}
.flux li{position:relative;flex:1 1 165px;max-width:260px;margin:0;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 14px;line-height:1.4}
.flux li{counter-increment:n}.flux b{display:block;font-weight:600}.flux b::before{content:counter(n) ". ";color:var(--ac)}.flux span{color:var(--dim);font-size:16px}
.flux li:not(:last-child)::after{content:"→";position:absolute;right:-25px;top:50%;transform:translateY(-50%);color:var(--ac);font-size:20px}
.arch{display:grid;grid-template-columns:minmax(0,1fr) 118px minmax(0,1.25fr) 118px minmax(0,1fr);gap:18px 0;margin:0 0 26px}
.bx{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px}.bx b{display:block;font-size:19px;font-weight:600}.bx span{display:block;color:var(--dim);font-size:16px;line-height:1.4;margin-top:8px}
.bx.main{border-color:var(--ac)}.bx.sous{grid-column:3;position:relative}.bx.sous::before{content:"↕";position:absolute;top:-23px;left:50%;color:var(--ac);line-height:1.2}
.lk{align-self:center;text-align:center;color:var(--ac);line-height:1.3}.lk i{display:block;font-style:normal;font-weight:600}.lk i::after{content:"⟷";display:block;font-size:24px;line-height:1}.lk small{font-size:15px;color:var(--dim);overflow-wrap:anywhere}
.pn{display:flex;justify-content:space-between;gap:14px;margin-top:56px;border-top:1px solid var(--line);padding-top:20px}.pn a{text-decoration:none}.pn small{display:block;color:var(--dim);font-size:15px}.pn a:last-child{text-align:right;margin-left:auto}
[hidden]{display:none!important}
@media(max-width:1000px){body{display:block}#side{position:static;height:auto;border-right:0;border-bottom:1px solid var(--line)}#nav{columns:2}#nav h3{break-after:avoid}#nav a{break-inside:avoid}main{padding:30px 20px 70px}
.arch{grid-template-columns:1fr}.bx.sous{grid-column:auto}.bx.sous::before{content:none}.lk i::after{content:"↕"}.nums{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:620px){#nav{columns:1}thead{display:none}tr,td{display:block}tr{padding:12px 16px;border-top:1px solid var(--line)}tbody tr:first-child{border-top:0}td{border:0;padding:3px 0;width:auto!important;text-align:left!important}td:empty{display:none}td:not(:first-child)::before{content:attr(data-h);display:block;font-size:15px;color:var(--dim)}.flux li{flex-basis:100%;max-width:none}.flux li:not(:last-child)::after{content:"↓";right:auto;left:50%;top:auto;bottom:-21px;transform:none;line-height:1}.flux{gap:22px}}${css}
</style></head><body>
<div id="side"><a class="logo" href="#${pages[0].id}">${logo}<span>${esc(titre)}<small>Version ${esc(version)}</small></span></a>
<input id="q" type="search" placeholder="${M.cherche}" aria-label="${esc(cherche)}" autocomplete="off"><nav id="nav" aria-label="Pages">${nav}</nav><div id="res" hidden></div></div>
<main>${pages.map((p, k) => `<article id="${p.id}" data-t="${esc(p.title)}"${k ? " hidden" : ""}><h1>${esc(p.title)}</h1>${html[k]}<div class="pn">${k ? `<a href="#${pages[k - 1].id}"><small>${M.avant}</small>${esc(pages[k - 1].title)}</a>` : ""}${pages[k + 1] ? `<a href="#${pages[k + 1].id}"><small>${M.apres}</small>${esc(pages[k + 1].title)}</a>` : ""}</div></article>`).join("\n")}</main>
<script>
const arts=[...document.querySelectorAll("article")],nav=document.getElementById("nav"),res=document.getElementById("res"),q=document.getElementById("q");
function go(){const id=decodeURIComponent(location.hash.slice(1)),t=id&&document.getElementById(id),a=t?t.closest("article"):arts[0];if(!a)return;
arts.forEach(x=>x.hidden=x!==a);nav.querySelectorAll("a").forEach(x=>x.hash==="#"+a.id?x.setAttribute("aria-current","page"):x.removeAttribute("aria-current"));
document.title=a.dataset.t+" · ${titre}";if(t&&t!==a)t.scrollIntoView();else scrollTo(0,0)}
addEventListener("hashchange",go);go();
const N=s=>s.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase(),idx=[];
for(const a of arts){let h={id:a.id,p:a.dataset.t,t:"",x:""};idx.push(h);for(const e of a.children){if(e.matches("h1,.pn"))continue;if(e.matches("h2,h3")){h={id:e.id,p:a.dataset.t,t:e.textContent,x:""};idx.push(h);continue}
for(const c of e.querySelectorAll("tbody tr,li,span,pre").length?e.querySelectorAll("tbody tr,li,pre,.bx,dl div"):[e])h.x+=[...(c.matches("tr")?c.children:[c])].map(y=>y.textContent).join(" : ")+"\\n"}}
q.addEventListener("input",()=>{const w=N(q.value).split(/\\s+/).filter(Boolean),on=w.join("").length>1;nav.hidden=on;res.hidden=!on;res.textContent="";if(!on)return;
const hit=idx.map(h=>{const a=N(h.p+" "+h.t),b=N(h.x);return w.every(k=>a.includes(k)||b.includes(k))?[w.filter(k=>a.includes(k)).length,h]:null}).filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,30);
if(!hit.length){const p=document.createElement("p");p.textContent="${M.rien}";res.append(p);return}
for(const[,h]of hit){const a=document.createElement("a"),s=document.createElement("small");a.href="#"+h.id;a.append(h.t||h.p);const l=h.x.split("\\n").find(y=>w.some(k=>N(y).includes(k)))||"";s.textContent=(h.t?h.p+(l?" · ":""):"")+(l.length>110?l.slice(0,110)+"…":l);a.append(s);res.append(a)}});${script}
</script></body></html>
`;
}
