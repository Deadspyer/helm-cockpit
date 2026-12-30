// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Premier fichier lancé : il trouve la langue, puis charge Helm (index.js). En démo, --langue=en ou --langue=fr l'impose.
const path = require("path");
const { app } = require("electron");

// Le même dossier de données que index.js, qui le règle à son tour : la langue doit être connue avant lui
const demo = !app.isPackaged && process.argv.includes("--demo"), arg = (k) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : ""; };
app.setName("Helm");
app.setPath("userData", (demo && arg("profil")) || path.join(app.getPath("appData"), "helm-panel"));
require("./langue").installe({ choix: demo ? arg("langue") : null });
require("./index");
