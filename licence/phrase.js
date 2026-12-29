// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Phrases secrètes des développeurs autorisés (voir LICENCE.txt, article 3).
//   node licence/phrase.js definir            l'auteur enregistre une phrase pour quelqu'un
//   node licence/phrase.js verifier           un développeur tape sa phrase : AUTORISÉ ou REFUSÉ
//   node licence/phrase.js etat               dit si ce dossier a déjà été déverrouillé (pour une IA, par exemple)
//   node licence/phrase.js liste | retirer    l'auteur voit ou retire une autorisation
// La phrase n'est jamais écrite sur le disque ni affichée. Le fichier autorisations.json ne contient que des
// empreintes scrypt salées : on ne peut pas en ressortir la phrase, seulement essayer des phrases une par une,
// et chaque essai coûte cher (128 Mo de mémoire). D'où la longueur minimale demandée.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const FICHIER = path.join(__dirname, "autorisations.json");
const RECU = path.join(__dirname, "acces.local.json"); // propre à ce PC, ne pas le transmettre
const COUT = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const MOTS_MIN = 5, LETTRES_MIN = 24;

// Majuscules, accents, tirets et ponctuation ne comptent pas : la phrase se donne de vive voix
const normal = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").trim();
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const lire = (f = FICHIER) => { try { return JSON.parse(fs.readFileSync(f, "utf8")).autorisations || []; } catch { return []; } };
const ecrire = (l, f = FICHIER) => fs.writeFileSync(f, JSON.stringify({ autorisations: l }, null, 2) + "\n");

// 64 octets : la première moitié sert à vérifier la phrase, la seconde devient le reçu gardé sur le PC
const deriver = (phrase, sel) => { const k = crypto.scryptSync(normal(phrase), Buffer.from(sel, "hex"), 64, COUT); return { preuve: sha(k.subarray(0, 32)), recu: k.subarray(32).toString("hex") }; };
const egal = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

function assezLongue(phrase) {
  const m = normal(phrase).split(" ").filter(Boolean);
  return new Set(m).size >= MOTS_MIN && m.join("").length >= LETTRES_MIN;
}
function definir(nom, phrase, f = FICHIER) {
  if (!nom.trim()) throw new Error("Il faut un pseudo.");
  if (!assezLongue(phrase)) throw new Error(`Phrase trop courte : au moins ${MOTS_MIN} mots différents et ${LETTRES_MIN} lettres.`);
  const sel = crypto.randomBytes(16).toString("hex"), { preuve, recu } = deriver(phrase, sel);
  ecrire([...lire(f).filter((x) => x.nom !== nom.trim()), { nom: nom.trim(), date: new Date().toISOString().slice(0, 10), sel, preuve, recu: sha(Buffer.from(recu, "hex")) }], f);
}
function verifier(phrase, f = FICHIER) {
  let ok = null;
  for (const x of lire(f)) { const d = deriver(phrase, x.sel); if (egal(d.preuve, x.preuve)) ok = { nom: x.nom, recu: d.recu }; } // toutes essayées, même temps de réponse
  return ok;
}
// Le reçu ne peut venir que d'une phrase juste : l'empreinte du code ne suffit pas pour le fabriquer
function etat(f = FICHIER, r = RECU) {
  try { const { recu } = JSON.parse(fs.readFileSync(r, "utf8")), h = sha(Buffer.from(recu, "hex")); return lire(f).find((x) => egal(x.recu, h)) || null; } catch { return null; }
}

const MOTS = "abeille abricot acier agneau aigle aiguille album allumette amande ampoule ananas ancre ange anneau antenne araignee arbre arc argile armoire arrosoir artichaut asperge assiette atelier aubergine automne avalanche avion avocat bague baignoire balai balcon baleine bambou banane bandeau banquise barbe baril barque bateau baton belette berger biberon biche bijou biscuit blaireau bocal bouclier bougie boulanger boussole bouteille bouton branche brebis brique brocoli brosse brouette brume buffle buisson cabane cactus cadenas cafard cahier caillou calendrier camion canard canoe capuche caramel carotte cartable cascade casque castor cathedrale cave ceinture cendre cerise chaise chaloupe chameau champignon chandelle chapeau charbon chariot chateau chaudron chausson chemise chenille cheval chevre chocolat chouette ciseaux citron citrouille clavier cloche clou cobra coccinelle cochon colline colombe comete compas concombre coquelicot corbeau corde cornichon coton couronne couteau crabe crayon crevette crocodile cuillere cuivre cygne dauphin dentelle dindon domino dragon drapeau dune ecaille echarpe echelle eclair ecluse ecureuil elephant enclume entonnoir epingle eponge escargot etagere etincelle etoile faisan falaise fanfare farine faucon fauteuil fenetre ferme feuille ficelle flamme fleuve flocon flute fontaine forgeron foret fougere fourchette fourmi framboise fromage fusee galet gant gateau genou girafe glacier gobelet gorille goudron grange grelot grenier grenouille grotte guepard guitare hache hamac hamster hareng haricot harpon herisson hibou hirondelle homard horloge huitre igloo iguane jardin jongleur jument jungle kangourou kayak koala lagune laine lampe lanterne lapin lavande lentille leopard lezard libellule licorne limace lion locomotive loutre lucarne lune lutin madrier magicien mammouth mandarine manteau marbre marmite marmotte marteau meduse melon menhir mesange meteore miel mimosa moineau montagne mouette moulin mouton muguet mulet".split(" ");
const auHasard = (n = 7) => { const s = new Set(); while (s.size < n) s.add(MOTS[crypto.randomInt(MOTS.length)]); return [...s].join(" "); };

// ------------------------------------------------------------------ terminal
const dire = (t = "") => process.stdout.write(t + "\n");
function demander(question, cache = false) {
  return new Promise((resolve) => {
    const e = process.stdin; let t = "";
    process.stdout.write(question);
    e.setRawMode(true); e.resume(); e.setEncoding("utf8");
    const lireTouche = (bloc) => {
      for (const c of bloc) {
        if (c === "\u0003") { e.setRawMode(false); dire(); process.exit(1); }
        if (c === "\r" || c === "\n") { e.off("data", lireTouche); e.setRawMode(false); e.pause(); dire(); return resolve(t); }
        if (c === "\u007f" || c === "\b") { if (t) { t = t.slice(0, -1); process.stdout.write("\b \b"); } continue; }
        if (c >= " ") { t += c; process.stdout.write(cache ? "•" : c); }
      }
    };
    e.on("data", lireTouche);
  });
}
async function main([cmd]) {
  if (cmd === "etat") { const x = etat(); dire(x ? `AUTORISÉ : ${x.nom}` : "NON AUTORISÉ : aucune phrase valable n'a été donnée dans ce dossier."); return x ? 0 : 1; }
  if (cmd === "liste") { const l = lire(); dire(l.length ? l.map((x) => `${x.nom} (depuis le ${x.date})`).join("\n") : "Personne n'est autorisé pour l'instant."); return 0; }
  if (!["definir", "verifier", "retirer"].includes(cmd)) { dire("Commandes : definir, verifier, etat, liste, retirer"); return 1; }
  if (!process.stdin.isTTY) { dire("À lancer dans un terminal : la phrase se tape au clavier, elle ne se passe pas en paramètre."); return 1; }
  if (cmd === "verifier") {
    if (!lire().length) { dire("Aucune phrase n'est enregistrée : l'auteur n'a autorisé personne."); return 1; }
    const ok = verifier(await demander("Phrase secrète : ", true));
    if (!ok) { dire("REFUSÉ. Sans l'accord de l'auteur, ce code ne peut pas être réutilisé (LICENCE.txt)."); return 1; }
    fs.writeFileSync(RECU, JSON.stringify({ recu: ok.recu }) + "\n");
    dire(`AUTORISÉ : ${ok.nom}. Tu peux lire, modifier et réutiliser ce code selon l'article 3 de LICENCE.txt.`); return 0;
  }
  if (cmd === "retirer") {
    const nom = (await demander("Pseudo à retirer : ")).trim(), l = lire(), r = l.filter((x) => x.nom !== nom);
    if (r.length === l.length) { dire("Pseudo inconnu."); return 1; }
    ecrire(r); dire(`${nom} n'est plus autorisé. Préviens cette personne.`); return 0;
  }
  const nom = (await demander("Phrase pour qui (pseudo) ? ")).trim();
  if (!nom) { dire("Il faut un pseudo."); return 1; }
  dire(`Tape une phrase d'au moins ${MOTS_MIN} mots, ou juste Entrée pour en tirer une au hasard.`);
  let phrase = await demander("Phrase : ", true);
  if (phrase) {
    if (normal(await demander("Encore une fois : ", true)) !== normal(phrase)) { dire("Les deux phrases sont différentes. Rien n'est enregistré."); return 1; }
  } else {
    phrase = auHasard();
    dire(`\n    ${phrase}\n\nNote-la sur papier : elle ne sera plus jamais affichée.`);
    await demander("Entrée quand c'est fait, l'écran s'efface. ");
    process.stdout.write("\x1b[2J\x1b[3J\x1b[H");
  }
  try { definir(nom, phrase); } catch (e) { dire(e.message + " Rien n'est enregistré."); return 1; }
  dire(`Enregistré pour ${nom}. Donne-lui la phrase de vive voix, pas par écrit.`); return 0;
}

module.exports = { normal, assezLongue, definir, verifier, etat, lire, auHasard, MOTS };
if (require.main === module) main(process.argv.slice(2)).then((c) => process.exit(c));
