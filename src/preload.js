// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Pont entre la page (sans accès à Node) et le processus principal : window.helm
const { contextBridge, ipcRenderer } = require("electron");

const call = (ch) => (...a) => ipcRenderer.invoke(ch, ...a);
const on = (ch) => (cb) => {
  const fn = (_e, data) => cb(data);
  ipcRenderer.on(ch, fn);
  return () => ipcRenderer.removeListener(ch, fn);
};

contextBridge.exposeInMainWorld("helm", {
  app: { info: call("app:info"), quit: call("app:quit"), demo: call("app:demo"), reload: call("app:reload"), langue: call("app:langue"), openData: call("app:openData"), openLogs: call("app:openLogs"), logErreur: (t) => ipcRenderer.send("app:logErreur", String(t)), peint: () => ipcRenderer.send("app:peint"), wiki: call("app:wiki"), site: call("app:site"), carte: call("app:carte"), aide: call("app:aide"), displays: call("app:displays"), clipboard: call("clipboard:text"), textFocus: call("app:textFocus") },
  telemetry: {
    onFrame: on("telemetry:frame"), onStatus: on("telemetry:status"), onActions: on("telemetry:actions"),
    trigger: call("telemetry:trigger"), refreshActions: call("telemetry:refreshActions"), state: call("telemetry:state"), diag: call("telemetry:diag"),
  },
  settings: {
    get: call("settings:get"), set: call("settings:set"), setSecret: call("settings:setSecret"), onChange: on("settings:changed"),
    exportProfile: call("settings:export"), importProfile: call("settings:import"),
  },
  // Mémoire de l'interface (table ui_memory de helm.db) et mémoire d'Iris (table iris_memory, 4 jours)
  mem: { all: () => ipcRenderer.sendSync("mem:all"), set: (k, v) => ipcRenderer.send("mem:set", k, v), import: (o) => ipcRenderer.send("mem:import", o), onAutre: on("mem:autre") }, // onAutre : changée sur un autre écran
  iris: {
    history: call("iris:history"), log: (kind, content, role) => ipcRenderer.send("iris:log", kind, content, role || null),
    dlgAll: call("iris:dlgAll"), dlgCount: call("iris:dlgCount"), dlgSeed: call("iris:dlgSeed"), dlgAsked: (id) => ipcRenderer.send("iris:dlgAsked", id),
    souvAll: call("iris:souvAll"), souvAdd: call("iris:souvAdd"), souvRecalled: (id) => ipcRenderer.send("iris:souvRecalled", id),
    profilAll: call("iris:profilAll"), profilSet: (k, v) => ipcRenderer.send("iris:profilSet", k, v),
  },
  refinery: { all: call("refinery:all"), put: call("refinery:put"), del: call("refinery:del"), onAutre: on("refinery:autre") },
  flightlog: { add: call("flightlog:add"), context: call("flightlog:context") },
  session: { garde: call("session:garde"), liste: call("session:liste"), vols: call("session:vols"), toujours: call("session:toujours") },
  keys: { combo: call("keys:combo"), chat: call("keys:chat"), console: call("keys:console"), brake: call("keys:brake"), brakeState: call("keys:brakeState"), onBrake: on("keys:brake"), check: call("keys:check"), guette: call("keys:guette"), onTouche: on("keys:touche") },
  perf: { onSample: on("perf:sample"), snapshot: call("perf:snapshot"), hwinfo: call("pc:hwinfo"), hwinfoSetup: call("pc:hwinfoSetup") },
  mix: { list: call("mix:list"), doucement: call("mix:doucement"), preparer: call("mix:preparer"), set: call("mix:set"), mute: call("mix:mute"), lecteur: call("mix:lecteur"), mic: call("mix:mic"), micMute: call("mix:micMute") },
  binds: { read: call("binds:read"), import: call("binds:import"), game: call("binds:game"), info: call("binds:info"), tour: call("binds:tour"), axes: call("binds:axes"), depart: call("binds:depart"), photo: call("binds:photo"), chooseDir: call("binds:chooseDir"), resetDir: call("binds:resetDir"), setChannel: call("binds:setChannel"), useLayout: call("binds:useLayout"), openDir: call("binds:openDir"), onChanged: on("binds:changed") },
  gamelog: { onNote: on("gamelog:note") },
  journal: { etat: call("journal:etat"), vivres: call("journal:vivres"), regle: call("journal:regle"), oublie: call("journal:oublie"), mort: call("journal:mort"), essai: call("journal:essai"), onChange: on("journal:change"), onAchat: on("journal:achat") },
  fret: { etat: call("fret:etat"), retire: call("fret:retire"), essai: call("fret:essai"), onChange: on("fret:change") },
  donnees: { lit: call("donnees:lit"), etat: call("donnees:etat"), maj: call("donnees:maj"), onEtat: on("donnees:etat"), onChange: on("donnees:change") },
  jeu: { maj: call("jeu:maj"), vue: call("jeu:vue"), plans: call("jeu:plans"), onMaj: on("jeu:maj"), change: call("jeu:change"), changeDit: call("jeu:changeDit"), onChange: on("jeu:change") },
  bp: { list: call("bp:list"), detail: call("bp:detail"), recette: call("bp:recette") },
  rep: { etat: call("rep:etat"), onMission: on("rep:mission"), onRang: on("rep:rang") },
  spotify: { info: call("spotify:info"), connect: call("spotify:connect"), disconnect: call("spotify:disconnect"), test: call("spotify:test"), state: call("spotify:state"), lists: call("spotify:lists"), cmd: call("spotify:cmd"), ouvre: call("spotify:ouvre"), portal: call("spotify:portal"), installed: call("spotify:installed"), store: call("spotify:store"), onMissing: on("spotify:missing"), onStatus: on("spotify:status") },
  radio: { status: call("radio:status"), liste: call("radio:liste"), son: call("radio:son"), onStatus: on("radio:status") },
  ajour: { etat: call("ajour:etat"), onEtat: on("ajour:etat") },
  rapport: { etat: call("rapport:etat"), demarre: call("rapport:demarre"), arrete: call("rapport:arrete"), ouvre: call("rapport:ouvre"), enregistre: call("rapport:enregistre"), vu: call("rapport:vu"), onEtat: on("rapport:etat"), onFini: on("rapport:fini") },
  version: { attend: call("version:attend"), verifier: call("version:verifier"), telecharge: call("version:telecharge"), ouvre: call("version:ouvre"), onEtat: on("version:etat") },
  carte: { tout: call("carte:tout"), reperes: call("carte:reperes"), pose: call("carte:pose"), retire: call("carte:retire"), copie: call("carte:copie"), onEtat: on("carte:etat"), onChange: on("carte:change"), onReperes: on("carte:reperes"), onPosition: on("carte:position") },
  dev: { onResult: on("dev:result"), check: call("dev:check"), last: call("dev:last") },
  discord: { onVoice: on("discord:voice"), get: call("discord:get"), toggle: call("discord:toggle"), golive: call("discord:golive"), guilds: call("discord:guilds"), channels: call("discord:channels"), join: call("discord:join"), portal: call("discord:portal") },
  demo: { sim: call("demo:sim"), state: call("demo:state") },
  sim: { open: call("sim:open"), relay: call("sim:relay"), onRun: on("sim:run") },
  ht: { status: call("ht:status"), onStatus: on("ht:status"), center: call("ht:center"), onCommand: on("ht:command"), pose: (p) => ipcRenderer.send("ht:pose", p) },
  ai: { status: call("ai:status"), install: call("ai:install"), onStatus: on("ai:status") },
  ligne: { etat: call("ligne:etat"), accord: call("ligne:accord"), plafond: call("ligne:plafond"), pose: call("ligne:pose"), connecte: call("ligne:connecte"), annule: call("ligne:annule"), oublie: call("ligne:oublie"), demande: call("ligne:demande"), onChange: on("ligne:change"), onEssai: on("ligne:essai") },
  prix: { status: call("prix:status"), pretes: call("prix:pretes"), cherche: call("prix:cherche"), partout: call("prix:partout"), noms: call("prix:noms"), ressources: call("prix:ressources"), vaisseau: call("prix:vaisseau"), trajet: call("prix:trajet"), places: call("prix:places"), distances: call("prix:distances"), routes: call("prix:routes") },
  potes: { all: call("potes:all"), set: call("potes:set"), del: call("potes:del"), faitAdd: call("potes:faitAdd"), faitDel: call("potes:faitDel") },
  externe: { start: call("ext:start"), stop: call("ext:stop"), musique: call("ext:musique"), site: call("ext:site"), onPcm: on("ext:pcm"), onEtat: on("ext:etat"), onNiv: on("ext:niv") },
  phrases: { all: call("phrases:all"), put: call("phrases:put"), del: call("phrases:del") },
  stt: { status: call("stt:status"), install: call("stt:install"), installFast: call("stt:installFast"), onStatus: on("stt:status"), hear: call("stt:hear") },
  histoire: { lit: call("histoire:lit"), garde: call("histoire:garde") },
  moi: { status: call("moi:status"), debut: call("moi:debut"), annule: call("moi:annule"), ajoute: call("moi:ajoute"), finir: call("moi:finir"), oublie: call("moi:oublie") },
  as: { prepare: call("as:prepare"), go: call("as:go"), result: call("as:result"), cancel: call("as:cancel"), brain: call("as:brain"), chat: call("as:chat"),
    chatStop: (id) => ipcRenderer.send("as:chatStop", id ?? null), prechauffe: (voix = false) => ipcRenderer.send("as:prechauffe", !!voix),
    onWake: on("as:wake"), onWakeState: on("as:wakeState") },
  enreg: { status: call("enreg:status"), verifier: call("enreg:verifier"), installer: call("enreg:installer"), retirer: call("enreg:retirer"), onStatus: on("enreg:status") },
  nv: { status: call("nv:status"), install: call("nv:install"), say: call("nv:say"), prepare: call("nv:prepare"), has: call("nv:has"), fabrique: call("nv:fabrique"), voices: call("nv:voices"), onStatus: on("nv:status") },
  stock: {
    info: call("stock:info"), all: call("stock:all"), historique: call("stock:historique"), lot: call("stock:lot"), update: call("stock:update"),
    remove: call("stock:remove"), inventaire: call("stock:inventaire"), transfert: call("stock:transfert"), reserve: call("stock:reserve"),
    unreserve: call("stock:unreserve"), validate: call("stock:validate"), images: call("stock:images"), exportCsv: call("stock:export"),
    pickCsv: call("stock:pickCsv"), importCsv: call("stock:import"), onChanged: on("stock:changed"),
  },
  fleet: { model: call("fy:model") },
  veille: { infos: call("veille:infos"), choisir: call("veille:choisir") },
  hangar: { etat: call("hangar:etat"), tout: call("hangar:tout"), joindre: call("hangar:joindre"), prendre: call("hangar:prendre"), oublier: call("hangar:oublier"), modeles: call("hangar:modeles"), bilan: call("hangar:bilan"), acheter: call("hangar:acheter"), payer: call("hangar:payer"), retirer: call("hangar:retirer"), refuser: call("hangar:refuser"), modele: call("hangar:modele"), soute: call("hangar:soute"), grilles: call("hangar:grilles"), pilote: call("hangar:pilote"), energie: call("hangar:energie"), emplacements: call("hangar:emplacements"), pieces: call("hangar:pieces"), chiffres: call("hangar:chiffres"), boutiques: call("hangar:boutiques"), site: call("hangar:site") },
  tablette: { etat: call("tab:etat"), code: call("tab:code"), annule: call("tab:annule"), retire: call("tab:retire"), onEtat: on("tab:etat"), onAjoute: on("tab:ajoute") },
  hud: { montre: (m) => ipcRenderer.send("hud:montre", m), retire: (t) => ipcRenderer.send("hud:retire", t), suit: (p) => ipcRenderer.send("hud:suit", p), etat: call("hud:etat"),
    vol: (e) => ipcRenderer.send("hud:vol", e), volSuit: (p) => ipcRenderer.send("hud:vol:suit", p), volEtat: call("hud:vol:etat"),
    cap: (e) => ipcRenderer.send("hud:cap", e), capSuit: (p) => ipcRenderer.send("hud:cap:suit", p), capEtat: call("hud:cap:etat"),
    oeil: (e) => ipcRenderer.send("hud:oeil", e), oeilSuit: (p) => ipcRenderer.send("hud:oeil:suit", p), oeilEtat: call("hud:oeil:etat") }, // par-dessus le jeu
  clips: { source: call("clips:source"), filme: call("clips:filme"), lot: (b) => ipcRenderer.send("clips:lot", b), garde: call("clips:garde"), demarre: call("clips:demarre"), arrete: call("clips:arrete"), etat: call("clips:etat"), ouvre: call("clips:ouvre"), montre: call("clips:montre"),
    dossier: call("clips:dossier"), dossierOuvre: call("clips:dossierOuvre"), onJeu: on("clips:jeu"), onSouci: on("clips:souci"), onTouche: on("clips:touche") },
  scan: { snapshot: call("scan:snapshot"), setZone: call("scan:setZone"), souris: call("scan:souris"), test: call("scan:test"), readText: call("scan:readText"), active: call("scan:active"), onReading: on("scan:reading"), onRock: on("scan:rock") },
});
