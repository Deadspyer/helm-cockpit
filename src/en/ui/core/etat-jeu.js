// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le titre de la liaison avec le jeu, le même partout (barre du haut, téléphone, Réglages) → [couleur, titre].
// s vient de services/telemetry.js. s.jeu : Star Citizen tourne (vrai, faux, null tant qu'on ne le sait pas) ;
// s.reglage : sa télémétrie dans ses options (« oui », « non », « absent ») ; s.perdue : on était relié à ce jeu-là
export function titreJeu(s) {
  if (s.state === "connected") return ["ok", "GAME CONNECTED"];
  if (s.state === "idle") return ["", s.detail ? "TELEMETRY OFF" : "WAITING"];
  if (s.jeu === false) return ["bad", "GAME CLOSED"];
  if (s.jeu && s.perdue) return ["warn", "CONNECTION LOST"];
  if (s.jeu && s.reglage === "non") return ["warn", "TELEMETRY OFF"];
  if (s.state === "auth") return ["bad", "PASSPHRASE"];
  if (s.jeu) return ["warn", "GAME LOADING"];
  return s.state === "connecting" ? ["warn", "CONNECTING…"] : ["bad", "GAME OFFLINE"];
}
