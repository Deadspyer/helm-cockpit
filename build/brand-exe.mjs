// Met l'icône de Helm et ses informations de version dans l'exécutable Electron renommé.
// Bibliothèque resedit (JavaScript pur, aucun exécutable tiers).
// Usage : node build/brand-exe.mjs <Helm.exe> <icon.ico> <version>
import fs from "node:fs";
import * as ResEdit from "resedit";

const [exePath, icoPath, version] = process.argv.slice(2);
if (!exePath || !icoPath || !version) { console.error("usage : brand-exe.mjs <exe> <ico> <version>"); process.exit(2); }

// La signature d'Electron ne vaut plus pour un exécutable modifié : on la retire.
const exe = ResEdit.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
const res = ResEdit.NtExecutableResource.from(exe);

const icons = ResEdit.Data.IconFile.from(fs.readFileSync(icoPath)).icons.map((i) => i.data);
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
const group = groups[0] || { id: 1, lang: 1033 };
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, icons);

const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0] || ResEdit.Resource.VersionInfo.createEmpty();
const [a, b = 0, c = 0, d = 0] = version.split(".").map((n) => Number(n) || 0);
const langs = vi.getAllLanguagesForStringValues();
if (!langs.length) langs.push({ lang: 1036, codepage: 1200 });
for (const l of langs) {
  vi.setFileVersion(a, b, c, d, l.lang);
  vi.setProductVersion(a, b, c, d, l.lang);
  vi.setStringValues(l, {
    FileDescription: "Helm",
    ProductName: "Helm",
    CompanyName: "Helm (usage perso)",
    InternalName: "Helm",
    OriginalFilename: "Helm.exe",
    LegalCopyright: "Usage personnel",
    FileVersion: version,
    ProductVersion: version,
  });
}
vi.outputToResourceEntries(res.entries);

res.outputResource(exe);
fs.writeFileSync(exePath, Buffer.from(exe.generate()));
console.log(`exécutable marqué : ${exePath} (v${version})`);
