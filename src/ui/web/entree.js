// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Page d'entrée d'une tablette ou d'un téléphone. Le QR code porte le code après le « # » : il ne part jamais dans l'adresse demandée.
(async () => {
  const $ = (id) => document.getElementById(id), champ = $("code"), bouton = document.querySelector("button");
  const dedans = () => location.replace("/src/ui/index.html");
  const u = navigator.userAgent;
  const [genre, nom] = /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? ["ipad", "iPad"] // un iPad se présente comme un Mac
    : /iPhone/.test(u) ? ["iphone", "iPhone"] : /Android/.test(u) ? (/Mobile/.test(u) ? ["telephone", "Téléphone Android"] : ["tablette", "Tablette Android"])
    : /Windows/.test(u) ? ["pc", "PC Windows"] : /Macintosh/.test(u) ? ["mac", "Mac"] : ["autre", "Appareil"];
  // Le sens dans lequel le tenir
  const sens = $("sens"), apple = genre === "ipad" || genre === "iphone", tel = genre === "iphone" || genre === "telephone";
  sens.hidden = genre === "pc" || genre === "mac";
  sens.classList.toggle("tel", tel);
  sens.querySelector("figcaption").textContent = `${nom} : ${tel ? "debout ou couché, au choix" : `à tenir ${genre === "ipad" ? "couché" : "couchée"}`}`;
  // Navigateur trop ancien : Helm resterait une page vide. On le dit avant de dépenser le code
  // (Chrome 94 : la bibliothèque 3D ne se lit pas avant. Android 5 va jusqu'à Chrome 95, Android 4 s'arrête à 81)
  const chrome = Number((/Chrome\/(\d+)/.exec(u) || [])[1]) || 0, android = /Android (\d+)(\.\d+)?/.exec(u);
  if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("importmap")) || (chrome && chrome < 94)) {
    const v = / OS (\d+)[_.](\d+)/.exec(u) || /Version\/(\d+)\.(\d+)/.exec(u);
    $("dit").textContent = apple ? `Cet appareil est trop ancien pour Helm : il faut iOS ou iPadOS 16.4 au moins${v ? `, il est en ${v[1]}.${v[2]}` : ""}. Regarde dans Réglages, Général, Mise à jour logicielle.` 
      : android && Number(android[1]) < 5 ? `Cet appareil est trop ancien pour Helm : il faut Android 5 au moins, il est en Android ${android[1]}${android[2] || ""}. Mettre Chrome à jour n'y changera rien.`
      : `Ce navigateur est trop ancien pour Helm${chrome ? ` : il faut Chrome 94 au moins, il est en ${chrome}` : ""}. Mets Chrome à jour dans le Play Store, puis reviens ici.`;
    sens.hidden = true;
    return;
  }
  $("dit").textContent = "Sur le PC : Réglages, Tablette et téléphone, « Ajouter un appareil ». Scanne le QR code, ou tape le code ici.";
  $("f").hidden = false;
  async function entre(code) {
    bouton.disabled = true; $("non").textContent = "";
    try {
      const r = await fetch("/entree", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, nom, genre }), credentials: "same-origin", cache: "no-store" });
      const j = await r.json();
      if (j.ok) return dedans();
      $("non").textContent = j.msg || "Refusé";
    } catch { $("non").textContent = "Le PC ne répond pas. Helm est-il ouvert ?"; }
    bouton.disabled = false;
  }
  $("f").addEventListener("submit", (e) => { e.preventDefault(); if (champ.value.trim()) entre(champ.value); });
  champ.addEventListener("input", () => { const t = champ.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 8); champ.value = t.length > 4 ? `${t.slice(0, 4)}-${t.slice(4)}` : t; });
  const scanne = location.hash.slice(1);
  if (scanne) history.replaceState(null, "", "/"); // le code ne reste ni dans l'adresse ni dans l'historique
  // Appareil déjà autorisé : rien à taper, et le code n'est pas dépensé
  try { if ((await fetch("/qui", { cache: "no-store" })).ok) return dedans(); } catch {}
  if (scanne) entre(scanne); else champ.focus();
})();
