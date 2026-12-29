// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Pont de la fenêtre où se trace la zone de lecture (services/zonesouris.js) : elle reçoit l'image figée, et rend un rectangle.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("zone", { surImage: (f) => ipcRenderer.on("zone:image", (_e, d) => f(d)), rend: (z) => ipcRenderer.send("zone:trace", z) });
