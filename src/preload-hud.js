// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Pont des fenêtres par-dessus le jeu (services/hud.js et services/hudvol.js) : elle reçoit des messages à montrer, et dit quand il n'y en a
// plus. Rien d'autre : ni réglages, ni commandes, ni données du jeu.
const { contextBridge, ipcRenderer } = require("electron");

const recois = (canal) => (f) => ipcRenderer.on(canal, (_e, d) => f(d));
contextBridge.exposeInMainWorld("hud", { surMontre: recois("hud:montre"), surRetire: recois("hud:retire"), surAllure: recois("hud:allure"), surApproche: recois("hud:approche"), surCap: recois("hud:cap"), surOeil: recois("hud:oeil"), vide: (n) => ipcRenderer.send("hud:vide", n) });
