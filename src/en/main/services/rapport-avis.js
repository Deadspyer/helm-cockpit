// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que le rapport de diagnostic conclut : combien Helm pèse, ce qui chauffe, et quoi faire. Que des constats tirés des mesures :
// si c'est Helm qui pèse, il le dit aussi. Les seuils sont les nôtres ; la limite de chaque puce est celle de son fabricant.
const langue = require("../langue");

const CHAUD = { carte: 84, cpu: 95 }; // °C, au plus haut
const PEU = { cpu: 5, carte: 8 }, LOURD = { cpu: 12, carte: 20 }; // % du PC, en moyenne

// m : cpu, carte (null : pas lue), carteJeu, ram, v (Mo) · pc : { gj, vh, vTot, rh, rTot } · g et c : { avant, jeu, moy, haut } en °C
//     jeu : le jeu tournait · ecrans : [[nom, % de carte, minutes]] · actifs : réglages allumés (voix, libre, clips, tete, detail)
function avis({ cpu, carte, carteJeu, ram, v, pc, g, c, jeu, ecrans = [], actifs = [] }) {
  const n1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(".", langue.EN ? "." : ","), n0 = (x) => String(Math.round(x)), go = (mb) => n1(mb / 1024) + " GB", a = (k) => actifs.includes(k);
  const pleine = pc.gj != null && pc.gj > 93, vPleine = !!pc.vTot && pc.vh != null && pc.vh / pc.vTot > 0.94, rPleine = !!pc.rTot && pc.rh / pc.rTot > 0.92;
  // Une mémoire vidéo pleine dont Helm tient une bonne part : ce n'est pas « peu », même si la carte ne travaille guère pour lui
  const niveau = cpu >= LOURD.cpu || carte >= LOURD.carte ? 2 : cpu >= PEU.cpu || carte >= PEU.carte || (vPleine && carte != null && v / pc.vTot > 0.15) ? 1 : 0;
  const verdict = niveau === 2 ? "Helm is heavy on this PC. Follow the advice below, and send this report if it goes on."
    : niveau === 1 ? "Helm is a little heavy on this PC. The advice below can lighten it."
    : carte == null ? "Helm is light on the processor. What it takes from the graphics card couldn't be read." : "Helm is light on this PC.";

  // ---- les constats, dans l'ordre où ils comptent
  const dits = [`Helm and its programs used ${n1(cpu)}% of the processor on average${carte != null ? ` and ${n1(carte)}% of the graphics card` : ""}, with ${go(ram)} of memory.`];
  if (!jeu) dits.push("Star Citizen wasn't running during the recording.");
  if (pleine) dits.push(`In game, the graphics card was at ${n0(pc.gj)}%: that's what limits your frame rate.${carteJeu != null ? ` Helm was using ${n1(carteJeu)}% of it.` : ""}`);
  if (vPleine) dits.push(`Video memory was almost full (${go(pc.vh)} of ${go(pc.vTot)}). Helm's programs use ${go(v)} of it.`);
  if (rPleine) dits.push(`The PC's memory was almost full (${go(pc.rh)} of ${go(pc.rTot)}).`);
  if (g.avant != null && g.jeu != null) dits.push(`Before the game, with Helm open, the graphics card was at ${n0(g.avant)} °C. In game, it was at ${n0(g.jeu)} °C.`);
  else if (g.moy != null) dits.push(`The graphics card was at ${n0(g.moy)} °C on average, ${n0(g.haut)} °C at the highest.`);
  if (c.avant != null && c.jeu != null) dits.push(`The processor went from ${n0(c.avant)} °C before the game to ${n0(c.jeu)} °C in game.`);

  // ---- les conseils
  const faire = [], chaudG = g.haut != null && g.haut >= CHAUD.carte, chaudC = c.haut != null && c.haut >= CHAUD.cpu;
  if (chaudG) faire.push(`Your graphics card went up to ${n0(g.haut)} °C. Check the dust, the fans and the airflow in the case. Its limit depends on the model: NVIDIA gives 90 °C for an RTX 4090.`);
  if (chaudC) faire.push(`Your processor went up to ${n0(c.haut)} °C. Check its cooling. At its limit, it slows itself down, and the game stutters.`);
  if (pleine || chaudG) faire.push("Limit Star Citizen's frame rate, a little below what your PC usually holds: the graphics card works less and heats up less. The steps are in Helm's help, “If the game slows down with Helm”.");
  if ((vPleine || niveau) && a("voix") && !a("libre")) faire.push("Turn on “Leave the graphics card to the game” in Helm: SETTINGS, Iris, VOICE. Iris keeps her recorded lines, and the game gets some video memory back.");
  else if (vPleine) faire.push("Close the programs that use the graphics card while you play, such as a video in the browser.");
  if (rPleine) faire.push("Close what you don't need while you play: browser, other launchers.");
  if (niveau && a("clips")) faire.push("Turn off Helm's video clips, or lower their quality: SETTINGS, Star Citizen, CLIPS.");
  if (cpu >= PEU.cpu && a("tete")) faire.push("Turn off Helm's head tracking for a while, to see the difference.");
  if (carte >= PEU.carte && a("detail")) faire.push("Set Helm's 3D ships to “Light”: SETTINGS, Star Citizen, GAME, “Model quality”.");
  const vus = ecrans.filter((x) => x[2] >= 1 && x[1] != null).sort((x, y) => y[1] - x[1]), [lourd] = vus, leger = vus[vus.length - 1];
  if (carte >= PEU.carte && vus.length > 1 && lourd[1] >= 5 && lourd[1] > leger[1] * 1.6) faire.push(`The “${lourd[0]}” screen is the most demanding: ${n1(lourd[1])}% of the graphics card, against ${n1(leger[1])}% for “${leger[0]}”. Keep the other one on display while you play.`);
  if (!faire.length) faire.push("Nothing to change on Helm's side.");
  faire.push("To be sure, close Helm and play again in the same place: if it stutters or heats up just as much, the cause is elsewhere.");
  return { niveau, verdict, dits, faire };
}

module.exports = { avis };
