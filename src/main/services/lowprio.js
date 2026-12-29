// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Priorité basse pour les programmes d'appoint de Helm qui tournent en continu (capteurs PC, lecture
// d'écran OCR, table de mixage) :
// quand le processeur est chargé, Windows sert le jeu d'abord. Leurs propres sous-programmes héritent
// de cette priorité. Gardent la priorité normale : tout ce qui fait parler Iris (Whisper, IA locale, voix),
// les touches envoyées au jeu et le suivi de tête.
const os = require("os");

function lowPriority(p) {
  try { if (p && p.pid) os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
  return p;
}

module.exports = { lowPriority };
