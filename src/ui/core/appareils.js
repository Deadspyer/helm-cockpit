// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le dessin d'une tablette ou d'un téléphone, dans le sens où il faut le tenir. Dessins faits pour Helm : la marque
// est écrite en toutes lettres, aucun logo n'est repris.
const TRAITS = {
  tablette: { coque: '<rect x="4" y="11" width="56" height="42" rx="5"/>', ecran: '<rect class="ap-e" x="9" y="16" width="46" height="32" rx="1.5"/>',
    dedans: '<path class="ap-c" d="M13 20h20v13H13zM37 20h14v5H37zM37 28h14v5H37z"/><path class="ap-c" d="M13 41.5h7M24 41.5h7M35 41.5h7M46 41.5h5"/><path d="M9 37h46"/>', apple: '<path d="M27 45.8h10"/>', android: '<circle class="ap-p" cx="6.5" cy="32" r="0.9"/>' },
  telephone: { coque: '<rect x="3" y="18" width="58" height="28" rx="6"/>', ecran: '<rect class="ap-e" x="6" y="21" width="52" height="22" rx="3.5"/>',
    dedans: '<path class="ap-c" d="M15 25h16v8H15zM35 25h18v3H35zM35 30h18v3H35z"/><path class="ap-c" d="M15 39.5h8M27 39.5h8M39 39.5h8"/><path d="M13 36.5h42"/>', apple: '<path d="M9.5 28.5v7"/>', android: '<circle class="ap-p" cx="9.5" cy="32" r="1.3"/>' },
};
const TELEPHONES = new Set(["iphone", "telephone"]), APPLE = new Set(["ipad", "iphone"]);
export const estTelephone = (g) => TELEPHONES.has(g);
export const estApple = (g) => APPLE.has(g);
export const seTourne = (g) => g !== "pc" && g !== "mac";

// sens : « couche » ou « debout ». anime : il se couche, en boucle
export function dessin(genre, { sens = "couche", anime = false } = {}) {
  const t = TRAITS[estTelephone(genre) ? "telephone" : "tablette"];
  return `<svg class="app-dessin ${sens}${anime ? " anime" : ""}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g>${t.coque}${t.ecran}${t.dedans}${genre ? (estApple(genre) ? t.apple : t.android) : ""}</g></svg>`;
}
