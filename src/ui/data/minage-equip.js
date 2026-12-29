// Équipement de minage : têtes, modules et gadgets, avec leurs valeurs du jeu (version 4.10.3).
// Tirées de l'API du wiki Star Citizen (api.star-citizen.wiki) et de FleetYards, le 26/12/2026 ; Star Citizen et ses données
// appartiennent à Cloud Imperium. À régénérer quand un patch change le minage. Attention : le wiki ne sépare pas les deux
// lasers et inverse le signe des inertes des modules. Les textes du jeu et ta feuille Geststock tranchent (FLTR, Vaux, XTR,
// Forel : laser d'extraction ; Stampede : les deux).
// Valeurs en % (modificateurs) : res = résistance, inst = instabilité, win = fenêtre de charge optimale,
// rate = vitesse de charge dans la fenêtre, inert = matériaux inertes ramassés, power / extr = laser de fracture / d'extraction,
// over = vitesse de surcharge, shatter = dégâts de fracture, cluster = regroupement.
// Têtes : power = puissance max de fracture, extr = puissance d'extraction, min = puissance minimale (% du max), opt / far = portée optimale / maximale (m),
// slots = emplacements de module, only = tête propre à un vaisseau. Modules actifs : uses = charges, secs = durée.
export let EQUIP_VERSION = "4.10.3";
export const HEADS = [
  {id:"Arbor MH1",size:1,power:2340,extr:1850,min:5,opt:60,far:180,slots:1,res:25,inst:-35,win:40,inert:-30},
  {id:"Helix I",size:1,power:3900,extr:1850,min:20,opt:15,far:45,slots:2,res:-30,win:-40,inert:-30},
  {id:"Hofstede-S1",size:1,power:2600,extr:1295,min:5,opt:45,far:135,slots:1,res:-30,inst:10,win:60,rate:20,inert:-30},
  {id:"Hyun S1",size:1,power:3150,min:20,opt:40,far:45,slots:2,res:25,inst:35,win:40,rate:-40,inert:-40,only:"hyun"},
  {id:"Impact I",size:1,power:2600,extr:2775,min:20,opt:45,far:135,slots:2,res:10,inst:-10,win:20,rate:-40,inert:-30},
  {id:"Klein-S1",size:1,power:3120,extr:2220,min:15,opt:45,far:135,slots:0,res:-45,inst:35,win:20,inert:-30},
  {id:"Lancet MH1",size:1,power:3120,extr:1850,min:20,opt:30,far:90,slots:1,inst:-10,win:-60,rate:40,inert:-30},
  {id:"Pitman",size:1,power:3900,extr:1295,min:20,opt:40,far:45,slots:2,res:25,inst:35,win:40,rate:-40,inert:-40,only:"golem"},
  {id:"Arbor MH2",size:2,power:2900,extr:2590,min:5,opt:90,far:270,slots:2,res:25,inst:-35,win:40,inert:-40},
  {id:"Helix II",size:2,power:4930,extr:2590,min:30,opt:30,far:90,slots:3,res:-30,win:-40,inert:-40},
  {id:"Hofstede-S2",size:2,power:4060,extr:1295,min:10,opt:60,far:180,slots:2,res:-30,inst:10,win:60,rate:20,inert:-40},
  {id:"Impact II",size:2,power:4060,extr:3145,min:30,opt:60,far:180,slots:3,res:10,inst:-10,win:20,rate:-40,inert:-40},
  {id:"Klein-S2",size:2,power:4350,extr:2775,min:20,opt:60,far:180,slots:1,res:-45,inst:35,win:20,inert:-40},
  {id:"Lancet MH2",size:2,power:4350,extr:2590,min:30,opt:45,far:135,slots:2,inst:-10,win:-60,rate:40,inert:-40},
];
export const MODULES = [
  {id:"Deluge",active:false,res:-15.5},
  {id:"FLTR",active:false,extr:-15,inert:-20},
  {id:"FLTR-L",active:false,extr:-10,inert:-23},
  {id:"FLTR-XL",active:false,extr:-5,inert:-24},
  {id:"Focus",active:false,power:-15,win:30},
  {id:"Focus II",active:false,power:-10,win:37},
  {id:"Focus III",active:false,power:-5,win:40},
  {id:"Overrun",active:false,res:-24.8},
  {id:"Rieger",active:false,power:15,win:-10},
  {id:"Rieger-C2",active:false,power:20,win:-3},
  {id:"Rieger-C3",active:false,power:25,win:-1},
  {id:"Torrent",active:false,win:-10,rate:30},
  {id:"Torrent II",active:false,win:-3,rate:35},
  {id:"Torrent III",active:false,win:-1,rate:45},
  {id:"Vaux",active:false,extr:15,rate:-20},
  {id:"Vaux-C2",active:false,extr:20,rate:-15},
  {id:"Vaux-C3",active:false,extr:25,rate:-5},
  {id:"XTR",active:false,extr:-15,win:15,inert:-5},
  {id:"XTR-L",active:false,extr:-10,win:22,inert:-5.75},
  {id:"XTR-XL",active:false,extr:-5,win:25,inert:-6},
  {id:"Brandt",active:true,uses:5,secs:60,power:35,res:15.5,shatter:-30},
  {id:"Clearcut",active:true,uses:6,secs:30,win:30},
  {id:"Forel",active:true,uses:6,secs:60,extr:50,res:15.5,over:-60},
  {id:"Lifeline",active:true,uses:3,secs:15,res:-15.5,inst:-20,over:60},
  {id:"Optimum",active:true,uses:5,secs:60,power:-15,inst:-10,over:-80},
  {id:"Rime",active:true,uses:10,secs:20,power:-15,res:-24.8,shatter:-10},
  {id:"Stampede",active:true,uses:6,secs:30,power:35,extr:-15,inst:-10,shatter:-10},
  {id:"Surge",active:true,uses:7,secs:15,power:50,res:-15.5,inst:10},
  {id:"Torpid",active:true,uses:5,secs:60,rate:60,over:-60,shatter:40},
];
export const GADGETS = [
  {id:"BoreMax",res:10,inst:-70,cluster:30},
  {id:"Okunis",win:50,rate:100,cluster:-20},
  {id:"OptiMax",res:-25,win:-30,cluster:60},
  {id:"Sabir",res:-50,inst:15,win:50},
  {id:"Stalwart",inst:-35,win:-30,rate:50,cluster:30},
  {id:"Waveshift",inst:-35,win:100,rate:-30},
];
// Vaisseaux de minage : un poste par laser. `re` les reconnaît dans les noms du jeu
export const SHIPS = [
  { id: "prospector", name: "PROSPECTOR", re: /prospector/i, size: 1, seats: [""], stock: "Arbor MH1" },
  { id: "mole", name: "MOLE", re: /(^|[\s_])mole($|[\s_])/i, size: 2, seats: ["GAUCHE", "CENTRE", "DROITE"], stock: "Arbor MH2" },
  { id: "golem", name: "GOLEM", re: /golem/i, size: 1, only: "golem", seats: [""], stock: "Pitman" },
];
// Ce que le jeu a changé depuis (services/donnees.js) : seules les valeurs qui ont bougé, les nouveautés et ce qui a disparu
export function suisMinage({ version, heads, modules, gadgets, vaisseaux = [] }) {
  for (const [L, e] of [[HEADS, heads], [MODULES, modules], [GADGETS, gadgets]]) {
    for (const { id, d } of e.change) { const x = L.find((y) => y.id === id); if (x) for (const [k, v] of Object.entries(d)) { if (v == null) delete x[k]; else x[k] = v; } }
    for (const x of e.ajoute) if (!L.some((y) => y.id === x.id)) L.push(x);
    for (const id of e.retire) { const i = L.findIndex((y) => y.id === id); if (i >= 0) L.splice(i, 1); }
  }
  for (const v of vaisseaux) if (!SHIPS.some((s) => s.id === v.id || s.re.test(v.name)) && HEADS.some((h) => h.id === v.stock)) SHIPS.push({ ...v, re: new RegExp("(^|[\\s_])" + v.name.replace(/[^\w]+/g, "[\\s_-]?") + "($|[\\s_])", "i") });
  EQUIP_VERSION = version;
}
