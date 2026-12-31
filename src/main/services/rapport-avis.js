// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que le rapport de diagnostic conclut : combien Helm pèse, ce qui chauffe, et quoi faire. Que des constats tirés des mesures :
// si c'est Helm qui pèse, il le dit aussi. Les seuils sont les nôtres ; la limite de chaque puce est celle de son fabricant.
const langue = require("../langue");

const CHAUD = { carte: 84, cpu: 95 }; // °C, au plus haut
const PEU = { cpu: 5, carte: 8 }, LOURD = { cpu: 12, carte: 20 }; // % du PC, en moyenne

// m : cpu, carte (null : pas lue), carteJeu, ram, v (Mo) · pc : { gj, vh, vTot, rh, rTot } · g et c : { avant, jeu, moy, haut } en °C
//     jeu : le jeu tournait · ecrans : [[nom, % de carte, minutes]] · actifs : réglages allumés (voix, libre, clips, tete, detail)
function avis({ cpu, carte, carteJeu, ram, v, pc, g, c, jeu, ecrans = [], actifs = [] }) {
  const n1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(".", langue.EN ? "." : ","), n0 = (x) => String(Math.round(x)), go = (mb) => n1(mb / 1024) + " Go", a = (k) => actifs.includes(k);
  const pleine = pc.gj != null && pc.gj > 93, vPleine = !!pc.vTot && pc.vh != null && pc.vh / pc.vTot > 0.94, rPleine = !!pc.rTot && pc.rh / pc.rTot > 0.92;
  // Une mémoire vidéo pleine dont Helm tient une bonne part : ce n'est pas « peu », même si la carte ne travaille guère pour lui
  const niveau = cpu >= LOURD.cpu || carte >= LOURD.carte ? 2 : cpu >= PEU.cpu || carte >= PEU.carte || (vPleine && carte != null && v / pc.vTot > 0.15) ? 1 : 0;
  const verdict = niveau === 2 ? "Helm pèse lourd sur ce PC. Suis les conseils plus bas, et envoie ce rapport si ça continue."
    : niveau === 1 ? "Helm pèse un peu sur ce PC. Les conseils plus bas peuvent l'alléger."
    : carte == null ? "Helm pèse peu sur le processeur. Ce qu'il prend à la carte graphique n'a pas pu être lu." : "Helm pèse peu sur ce PC.";

  // ---- les constats, dans l'ordre où ils comptent
  const dits = [`Helm et ses programmes ont pris en moyenne ${n1(cpu)} % du processeur${carte != null ? ` et ${n1(carte)} % de la carte graphique` : ""}, avec ${go(ram)} de mémoire.`];
  if (!jeu) dits.push("Star Citizen ne tournait pas pendant la mesure.");
  if (pleine) dits.push(`Pendant le jeu, la carte graphique était à ${n0(pc.gj)} % : c'est elle qui limite tes images par seconde.${carteJeu != null ? ` Helm en prenait ${n1(carteJeu)} %.` : ""}`);
  if (vPleine) dits.push(`La mémoire vidéo était presque pleine (${go(pc.vh)} sur ${go(pc.vTot)}). Les programmes de Helm en prennent ${go(v)}.`);
  if (rPleine) dits.push(`La mémoire du PC était presque pleine (${go(pc.rh)} sur ${go(pc.rTot)}).`);
  if (g.avant != null && g.jeu != null) dits.push(`Avant le jeu, avec Helm ouvert, la carte graphique était à ${n0(g.avant)} °C. Pendant le jeu, elle était à ${n0(g.jeu)} °C.`);
  else if (g.moy != null) dits.push(`La carte graphique était à ${n0(g.moy)} °C en moyenne, ${n0(g.haut)} °C au plus haut.`);
  if (c.avant != null && c.jeu != null) dits.push(`Le processeur est passé de ${n0(c.avant)} °C avant le jeu à ${n0(c.jeu)} °C pendant.`);

  // ---- les conseils
  const faire = [], chaudG = g.haut != null && g.haut >= CHAUD.carte, chaudC = c.haut != null && c.haut >= CHAUD.cpu;
  if (chaudG) faire.push(`Ta carte graphique est montée à ${n0(g.haut)} °C. Regarde la poussière, les ventilateurs et l'air du boîtier. Sa limite dépend du modèle : NVIDIA donne 90 °C pour une RTX 4090.`);
  if (chaudC) faire.push(`Ton processeur est monté à ${n0(c.haut)} °C. Regarde son refroidissement. À sa limite, il ralentit tout seul, et le jeu rame.`);
  if (pleine || chaudG) faire.push("Limite les images par seconde de Star Citizen, un peu sous ce que ton PC tient d'habitude : la carte graphique travaille moins et chauffe moins. La marche à suivre est dans l'aide de Helm, « Si le jeu rame avec Helm ».");
  if ((vPleine || niveau) && a("voix") && !a("libre")) faire.push("Allume « Laisser la carte graphique au jeu » dans Helm : RÉGLAGES, Iris, VOIX. Iris garde ses phrases enregistrées, et le jeu récupère de la mémoire vidéo.");
  else if (vPleine) faire.push("Ferme les programmes qui se servent de la carte graphique pendant le jeu, comme une vidéo dans le navigateur.");
  if (rPleine) faire.push("Ferme ce qui ne sert pas pendant le jeu : navigateur, autres lanceurs.");
  if (niveau && a("clips")) faire.push("Éteins les clips vidéo de Helm, ou baisse leur qualité : RÉGLAGES, Star Citizen, CLIPS.");
  if (cpu >= PEU.cpu && a("tete")) faire.push("Coupe le suivi de la tête de Helm, le temps de voir la différence.");
  if (carte >= PEU.carte && a("detail")) faire.push("Mets les vaisseaux en 3D de Helm sur « Léger » : RÉGLAGES, Star Citizen, JEU, « Qualité des modèles ».");
  const vus = ecrans.filter((x) => x[2] >= 1 && x[1] != null).sort((x, y) => y[1] - x[1]), [lourd] = vus, leger = vus[vus.length - 1];
  if (carte >= PEU.carte && vus.length > 1 && lourd[1] >= 5 && lourd[1] > leger[1] * 1.6) faire.push(`L'écran « ${lourd[0]} » est le plus gourmand : ${n1(lourd[1])} % de la carte graphique, contre ${n1(leger[1])} % pour « ${leger[0]} ». Laisse plutôt l'autre affiché pendant le jeu.`);
  if (!faire.length) faire.push("Rien à changer du côté de Helm.");
  faire.push("Pour en avoir le cœur net, ferme Helm et rejoue au même endroit : si ça rame ou chauffe autant, la cause est ailleurs.");
  return { niveau, verdict, dits, faire };
}

module.exports = { avis };
