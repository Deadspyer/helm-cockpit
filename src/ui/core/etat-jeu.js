// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le titre de la liaison avec le jeu, le même partout (barre du haut, téléphone, Réglages) → [couleur, titre].
// s vient de services/telemetry.js. s.jeu : Star Citizen tourne (vrai, faux, null tant qu'on ne le sait pas) ;
// s.reglage : sa télémétrie dans ses options (« oui », « non », « absent ») ; s.perdue : on était relié à ce jeu-là
export function titreJeu(s) {
  if (s.state === "connected") return ["ok", "JEU CONNECTÉ"];
  if (s.state === "idle") return ["", s.detail ? "TÉLÉMÉTRIE COUPÉE" : "EN ATTENTE"];
  if (s.jeu === false) return ["bad", "JEU FERMÉ"];
  if (s.jeu && s.perdue) return ["warn", "LIAISON PERDUE"];
  if (s.jeu && s.reglage === "non") return ["warn", "TÉLÉMÉTRIE COUPÉE"];
  if (s.state === "auth") return ["bad", "PASSPHRASE"];
  if (s.jeu) return ["warn", "LE JEU CHARGE"];
  return s.state === "connecting" ? ["warn", "CONNEXION…"] : ["bad", "JEU HORS LIGNE"];
}
