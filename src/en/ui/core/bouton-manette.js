// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Choisir un bouton de manette : une fenêtre avec le temps qui reste. → { id, button, name } ou null
import { sheet, toast } from "./ui.js";
import { capturePad } from "./headtrack.js";

const SECONDES = 12;
export async function choisirBouton(titre) {
  let ferme = false;
  const fen = sheet({ title: titre, ico: "target", size: "sm", cls: "attente-sheet", onClose: () => { ferme = true; },
    body: (el) => { el.innerHTML = `<p>Press the button on your joystick once, then let go. No need to keep holding SET.</p><b class="num pad-dec">${SECONDES}</b><div class="moi-barre"><i style="width:100%"></i></div>`; } });
  const r = await capturePad(SECONDES * 1000, (s) => { if (ferme) return; fen.body.querySelector(".pad-dec").textContent = s; fen.body.querySelector("i").style.width = (s / SECONDES) * 100 + "%"; });
  if (ferme) return null;
  fen.close();
  if (!r) toast("No button received. If nothing comes through, move your joystick first, then try again", "warn");
  return r;
}
