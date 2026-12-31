// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
import fs from "node:fs";
// La forme de chaque marque : touches, cadres, voyants et jauges → src/ui/styles/marques.css. Rien ne bouge de place, aucune taille ne change.
// node build/marques.mjs, après chaque modification de ce fichier. Les couleurs, elles, viennent de data/themes.js.
// Aucun logo, aucune forme reprise du jeu : des idées de matière et de découpe, dessinées en CSS (corner-shape, dégradés).
const K = `:is(.key, .bd-tabs.seg button, #side .s-btn, .btn, #side .b-chip, .rail-quit, .rq-b, .ct-tab, .bd-acts, .xb, .rail-item.active)`; // tout ce qui se touche
const P = `:is(.card, .vo-c, #side .s-card, .s-pc, .s-vit, .b-spot)`; // tout ce qui encadre
const MM = `.key.mmsw.is-nav .mm-nav, .key.mmsw.is-scm .mm-scm`; // la moitié active de SCM / NAV
const ON = `:is(.key.on:not(.brk, .mmsw), ${MM}, .bd-tabs.seg button.on, .btn.primary, .btn.on, #z.z.z)`; // allumé
const TX = `:is(.key.on:not(.brk, .mmsw), .bd-tabs.seg button.on, #z.z.z) :is(.k-ico, .k-lbl, .k-et, #z)`;
const L = `.key .k-lamp`, LON = `.key.on .k-lamp`;
const J = `:is(.bar, .sgb, .vsg)`, H = `:is(.bar, .sgb)`, V = `.vsg`;
const lis = (a = 1) => `rgba(var(--lis-rgb), ${a})`, acc = (a = 1) => `rgba(var(--acc-rgb), ${a})`;
const bande = (a, b, p = ".45rem", g = -45) => `repeating-linear-gradient(${g}deg, ${a} 0 ${p}, ${b} ${p} calc(${p} * 2))`;
const blocs = (plein, vide, g = 90) => `repeating-linear-gradient(${g}deg, #000 0 ${plein}, transparent ${plein} calc(${plein} + ${vide}))`;
const coins = (c, l = ".9rem", e = "2px") => ["left top", "right top", "left bottom", "right bottom"].flatMap((p) => [`linear-gradient(${c}, ${c}) ${p} / ${l} ${e} no-repeat`, `linear-gradient(${c}, ${c}) ${p} / ${e} ${l} no-repeat`]).join(", ");
const rivets = (c) => ["0.45rem 0.45rem", "calc(100% - 0.45rem) 0.45rem", "0.45rem calc(100% - 0.45rem)", "calc(100% - 0.45rem) calc(100% - 0.45rem)"].map((p) => `radial-gradient(circle at ${p}, ${c} 0 0.13rem, rgba(0,0,0,.55) 0.14rem 0.2rem, transparent 0.22rem)`).join(", ");
// Une jauge : la découpe, en long et en large
const jauge = (h, v = h) => `${H} { mask: ${h}; } ${V} { mask: ${v}; }`;

const SERRE = (g) => `.v-rang .key { padding-left: ${g} !important; padding-right: 0 !important; gap: .3rem !important; } .v-rang .key:not(.w2) .k-lbl { font-size: 1.1rem; letter-spacing: -.01em; } .v-rang .key .k-ico .ico { width: 1.35rem; height: 1.35rem; }`;
const OR = "linear-gradient(135deg, #6f5719, #f4e0a0 20%, #a88431 42%, #fff2c6 58%, #8a6c1f 78%, #e6cb78)";
const MAT = (n) => `url("../images/${n}.webp")`;
const FORMES = {
  helm: ["Du verre sombre", "Des courbes tendues, une arête de lumière en haut. Allumé : un trait de lumière en bas qui éclaire la touche.", `
    ${K} { corner-shape: squircle; border-radius: 1.15rem; border: 1px solid rgba(var(--line-rgb), .2); background: linear-gradient(180deg, rgba(255,255,255,.075), rgba(255,255,255,.015) 45%), var(--panel2); box-shadow: inset 0 1px 0 rgba(255,255,255,.12); }
    ${P} { corner-shape: squircle; border-radius: 1.5rem; border: 1px solid rgba(var(--line-rgb), .18); background: linear-gradient(90deg, transparent, ${acc(.8)}, transparent) 1.6rem 0 / 7rem 2px no-repeat, var(--panel); }
    ${ON} { background: radial-gradient(85% 90% at 50% 112%, ${acc(.55)}, ${acc(.12)} 70%, transparent), var(--panel2); border-color: ${acc(.75)}; box-shadow: inset 0 1px 0 rgba(255,255,255,.18); }
    ${L} { left: 24%; right: 24%; height: 3px; bottom: .3rem; border-radius: 99rem; } ${LON} { background: linear-gradient(90deg, transparent, var(--acc) 25% 75%, transparent); box-shadow: 0 0 .7rem ${acc(.9)}; }
    ${jauge(blocs(".42rem", ".14rem", 105), blocs(".42rem", ".14rem", 15))} ${J} { border-radius: .2rem; }`],
  aegis: ["Des plaques de blindage", "Deux coins coupés, un bord rouge épais du côté de l'impact. Allumé : la plaque passe en acier clair, avec un voyant le long du bord.", `
    ${K} { corner-shape: bevel; border-radius: 0 .8rem 0 .8rem; border: 1px solid rgba(var(--line-rgb), .28); background: linear-gradient(100deg, var(--panel3), var(--panel) 70%); }
    ${P} { corner-shape: bevel; border-radius: 0 1.1rem 0 1.1rem; border: 1px solid rgba(var(--line-rgb), .22); border-left: .28rem solid ${lis(.85)}; }
    ${ON} { background: linear-gradient(100deg, ${acc(.42)}, ${acc(.12)} 65%, var(--panel)); border-color: ${acc(.8)}; box-shadow: none; }
    ${L} { left: .1rem; right: auto; top: 22%; bottom: 22%; width: .2rem; height: auto; border-radius: 0; } ${LON} { background: var(--text); }
    ${jauge(blocs(".8rem", ".16rem"), blocs(".8rem", ".16rem", 0))} ${J} { border-radius: 0; }`],
  anvil: ["Des tôles rivetées", "Quatre rivets par cadre, un bandeau doré plein au-dessus de ce qui est allumé.", `
    ${K} { border-radius: .2rem; border: 1px solid rgba(0,0,0,.6); background: linear-gradient(180deg, var(--panel3), var(--panel)); box-shadow: inset 0 1px 0 rgba(255,255,255,.1); }
    ${P} { border-radius: .2rem; border: 2px solid rgba(var(--line-rgb), .22); background: ${rivets("rgba(var(--line-rgb), .75)")}, var(--panel); }
    ${ON} { background: linear-gradient(180deg, ${lis(1)} 0 .42rem, ${lis(.28)} .42rem, ${lis(.06)}); border-color: ${lis(.8)}; box-shadow: none; }
    ${L} { display: none; }
    ${jauge(blocs("1.3rem", ".22rem"), blocs("1.3rem", ".22rem", 0))} ${J} { border-radius: .1rem; }`],
  aopoa: ["Des feuilles", "Une courbe ample d'un côté, une pointe de l'autre. Allumé : la lumière vient de l'intérieur.", `
    ${K} { border-radius: 1.9rem .25rem 1.9rem .25rem; border: 1px solid ${lis(.28)}; background: radial-gradient(120% 90% at 50% 120%, ${lis(.14)}, transparent 70%), var(--panel2); }
    ${P} { border-radius: 2.2rem .3rem 2.2rem .3rem; border: 1px solid ${lis(.3)}; background: radial-gradient(90% 60% at 0 0, ${lis(.1)}, transparent 70%), var(--panel); }
    ${ON} { background: radial-gradient(110% 120% at 50% 115%, ${lis(.95)}, ${lis(.32)} 45%, ${lis(.08)} 80%); border-color: ${lis(.9)}; box-shadow: none; }
    ${L} { left: 38%; right: 38%; bottom: .28rem; height: .3rem; border-radius: 50%; } ${LON} { background: #fff; box-shadow: 0 0 .8rem .2rem ${lis(.9)}; }
    ${J} { border-radius: 99rem .2rem 99rem .2rem; }`],
  argo: ["Du matériel de chantier", "Traits épais, coins en encoche, une barre orange pleine sous ce qui est allumé.", `
    ${K} { corner-shape: notch; border-radius: .42rem; border: 2px solid rgba(var(--line-rgb), .32); background: var(--panel2); }
    ${P} { corner-shape: notch; border-radius: .6rem; border: 2px solid rgba(var(--line-rgb), .3); background: linear-gradient(${lis(1)}, ${lis(1)}) 1.2rem 0 / 3.4rem .26rem no-repeat, var(--panel); }
    ${ON} { background: linear-gradient(0deg, ${lis(1)} 0 .46rem, ${acc(.2)} .46rem); border-color: ${acc(.8)}; box-shadow: none; }
    ${L} { display: none; }
    ${jauge(blocs("1.05rem", ".3rem", 115), blocs(".9rem", ".28rem", 0))} ${J} { border-radius: 0; }`],
  banu: ["Une façade d'orfèvre", "Coins creusés, double filet de cuivre. Allumé : le cuivre remplit la touche.", `
    ${K} { corner-shape: scoop; border-radius: .7rem; border: 1px solid ${lis(.6)}; background: linear-gradient(180deg, var(--panel3), var(--panel)); box-shadow: inset 0 0 0 .22rem var(--panel), inset 0 0 0 calc(.22rem + 1px) ${lis(.28)}; }
    ${P} { corner-shape: scoop; border-radius: 1.1rem; border: 1px solid ${lis(.65)}; box-shadow: inset 0 0 0 .3rem var(--panel), inset 0 0 0 calc(.3rem + 1px) ${lis(.3)}; }
    ${ON} { background: linear-gradient(180deg, ${lis(.95)}, ${lis(.5)}); border-color: #ffd9b8; } ${TX} { color: #1c0d05; }
    ${L} { left: calc(50% - .9rem); right: auto; width: 1.8rem; bottom: .3rem; height: .5rem; border-radius: 0; background: radial-gradient(circle at 50% 50%, ${lis(.5)} 0 .16rem, transparent .18rem) 0 0 / .6rem .5rem; box-shadow: none; } ${LON} { background: radial-gradient(circle at 50% 50%, #2a1206 0 .18rem, transparent .2rem) 0 0 / .6rem .5rem; box-shadow: none; }
    ${jauge("radial-gradient(circle, #000 0 .34rem, transparent .36rem) 0 50% / .8rem 100%", "radial-gradient(circle, #000 0 .42rem, transparent .44rem) 50% 0 / 100% .95rem")}`],
  outland: ["Rien que l'essentiel", "Plus de cadres : une ligne sous chaque chose. Allumé : la touche passe en blanc.", `
    ${K} { border-radius: 0; border: 0; border-bottom: 2px solid rgba(255,255,255,.28); background: transparent; }
    ${P} { border-radius: 0; border: 0; border-top: 1px solid rgba(255,255,255,.4); background: transparent; }
    ${ON} { background: #f2f2f2; border-color: #fff; box-shadow: none; color: #0a0a0a; } ${TX} { color: #0a0a0a; }
    ${L} { display: none; }
    ${H} { border-radius: 0; height: .3rem !important; }`],
  crusader: ["Des ailes et du verre", "Tout est rond et sans bord, avec un reflet en haut comme une verrière.", `
    ${K} { border-radius: 1.5rem; border: 0; background: linear-gradient(180deg, rgba(255,255,255,.2), rgba(255,255,255,.05) 46%, rgba(255,255,255,.02) 47%), var(--panel3); box-shadow: 0 .15rem .5rem rgba(0,0,0,.35); }
    ${P} { border-radius: 1.7rem; border: 0; background: linear-gradient(180deg, rgba(255,255,255,.09), transparent 30%), var(--panel); box-shadow: 0 .25rem .9rem rgba(0,0,0,.3); }
    ${ON} { background: linear-gradient(180deg, #ffffff, #cfe3ff 46%, #a9ccff 47%, #c4dcff); color: #0b2242; } ${TX} { color: #0b2242; }
    ${L} { left: 42%; right: 42%; bottom: .34rem; } ${LON} { background: #1f5fb8; box-shadow: none; }
    ${J} { border-radius: 99rem; } ${H} { height: 1rem !important; background-image: linear-gradient(180deg, rgba(255,255,255,.12), transparent); }`],
  drake: ["De la ferraille assumée", "Angles vifs, un coin scié, des bandes de danger sur ce qui est allumé.", `
    ${K} { corner-shape: bevel; border-radius: 0 0 .75rem 0; border: 2px solid rgba(var(--line-rgb), .26); background: var(--panel2); }
    ${P} { corner-shape: bevel; border-radius: 0 0 1.2rem 0; border: 2px solid rgba(var(--line-rgb), .24); border-top: .24rem solid ${lis(.9)}; }
    ${ON} { background: ${bande(lis(1), "#120d04", ".34rem")} left bottom / 100% .42rem no-repeat, linear-gradient(180deg, ${acc(.12)}, ${acc(.3)}); border-color: ${acc(.85)}; box-shadow: none; }
    ${L} { display: none; }
    ${jauge(blocs(".62rem", ".22rem", 120), blocs(".62rem", ".22rem", 30))} ${J} { border-radius: 0; }`],
  esperia: ["Une vitrine de musée", "Pas de cadre plein : quatre équerres de bronze qui tiennent chaque pièce.", `
    ${K} { border-radius: 0; border: 0; background: ${coins(lis(.75), ".7rem")}, linear-gradient(180deg, rgba(var(--line-rgb), .08), rgba(var(--line-rgb), .03)); }
    ${P} { border-radius: 0; border: 0; background: ${coins(lis(.9), "1.5rem", "3px")}, var(--panel); }
    ${ON} { background: ${coins("#f3d6b0", "1.1rem", "3px")}, radial-gradient(ellipse at 50% 100%, ${lis(.7)}, ${lis(.12)} 75%); box-shadow: none; }
    ${L} { left: calc(50% - .26rem); right: auto; width: .52rem; height: .52rem; bottom: .26rem; border-radius: 0; rotate: 45deg; background: rgba(var(--line-rgb), .2); } ${LON} { background: #f3d6b0; }
    ${jauge(blocs("3px", "4px"), blocs("3px", "4px", 0))} ${J} { border-radius: 0; }`],
  gatac: ["Des alvéoles", "Chaque touche est un hexagone étiré. Allumé : le violet s'éclaire du centre.", `
    ${K} { corner-shape: bevel; border-radius: .75rem / 50%; border: 1px solid ${lis(.65)}; background: linear-gradient(180deg, var(--panel3), var(--panel2)); }
    ${SERRE(".7rem")}
    ${P} { corner-shape: bevel; border-radius: 1.5rem; border: 1px solid ${lis(.6)}; }
    ${ON} { background: radial-gradient(ellipse at 50% 50%, ${lis(.95)}, ${lis(.35)}); border-color: #e2b8ff; box-shadow: none; }
    ${L} { left: 43%; right: 43%; bottom: .28rem; border-radius: 0; } ${LON} { background: #f3e2ff; box-shadow: 0 0 .5rem #e2b8ff; }
    ${jauge("linear-gradient(#000, #000)")} ${J} { corner-shape: bevel; border-radius: .4rem / 50%; } ${V} { corner-shape: bevel; border-radius: 50% / .5rem; }`],
  greycat: ["Des gros poussoirs", "Des boutons en relief qu'on enfonce : allumé, il reste enfoncé et son voyant rond s'allume.", `
    ${K} { border-radius: .7rem; border: 1px solid rgba(0,0,0,.5); background: linear-gradient(180deg, #4b4e53, #35383c); box-shadow: inset 0 1px 0 rgba(255,255,255,.22), inset 0 -.36rem 0 rgba(0,0,0,.4); color: #e6e8eb; }
    ${P} { border-radius: .7rem; border: 2px solid rgba(0,0,0,.45); background: linear-gradient(180deg, ${lis(.95)} 0 .24rem, transparent .24rem), var(--panel); box-shadow: inset 0 0 1rem rgba(0,0,0,.35); }
    ${ON} { background: linear-gradient(180deg, #232528, #2d3033); box-shadow: inset 0 .28rem .4rem rgba(0,0,0,.65), inset 0 0 0 2px ${acc(.8)}; }
    ${L} { left: auto; right: .5rem; top: .5rem; bottom: auto; width: .62rem; height: .62rem; border-radius: 50%; background: #15171a; box-shadow: inset 0 0 0 1px rgba(255,255,255,.15); } ${LON} { background: #fff; box-shadow: 0 0 .7rem .1rem ${acc(.95)}; }
    ${J} { border-radius: .25rem; box-shadow: inset 0 0 0 2px rgba(0,0,0,.55); } ${jauge(blocs("1.6rem", ".12rem"), blocs("1.6rem", ".12rem", 0))}`],
  kruger: ["De la précision suisse", "Deux filets d'or très fins, un petit coin coupé. Allumé : la laque devient crème, comme un cadran éclairé.", `
    ${K} { corner-shape: bevel; border-radius: .32rem; border: 1px solid ${lis(.45)}; background: linear-gradient(180deg, var(--panel3), var(--panel)); box-shadow: inset 0 0 0 3px var(--panel), inset 0 0 0 4px ${lis(.16)}; }
    ${P} { corner-shape: bevel; border-radius: .5rem; border: 1px solid ${lis(.55)}; box-shadow: inset 0 0 0 4px var(--panel), inset 0 0 0 5px ${lis(.22)}; }
    ${ON} { background: linear-gradient(180deg, ${acc(.5)}, ${acc(.18)}); border-color: ${lis(1)}; box-shadow: inset 0 0 0 3px var(--panel), inset 0 0 0 4px ${acc(.75)}; }
    ${L} { left: 1rem; right: 1rem; height: 2px; bottom: .5rem; border-radius: 0; } ${LON} { background: ${lis(1)}; box-shadow: none; }
    ${jauge(blocs("2px", "2px"), blocs("2px", "2px", 0))} ${J} { border-radius: 0; }`],
  misc: ["Du modulaire", "Des trapèzes qui s'emboîtent, un onglet bleu en tête de cadre.", `
    ${K} { corner-shape: bevel; border-radius: .55rem .55rem 0 0 / 1.5rem 1.5rem 0 0; border: 1px solid rgba(var(--line-rgb), .3); background: linear-gradient(180deg, var(--panel3), var(--panel2)); }
    ${P} { corner-shape: bevel; border-radius: .9rem .9rem 0 0; border: 1px solid rgba(var(--line-rgb), .28); background: linear-gradient(${lis(.9)}, ${lis(.9)}) 50% 0 / 34% .28rem no-repeat, var(--panel); }
    ${ON} { background: linear-gradient(0deg, ${lis(.75)}, ${lis(.12)} 75%); border-color: ${lis(1)}; box-shadow: none; }
    ${L} { left: 18%; right: 18%; border-radius: 0; mask: ${blocs(".42rem", ".16rem")}; } ${LON} { background: #fff; box-shadow: none; }
    ${jauge("linear-gradient(90deg, #000 calc(100% - .2rem), transparent 0) 0 0 / 10% 100%", "linear-gradient(0deg, #000 calc(100% - .2rem), transparent 0) 0 0 / 100% 10%")} ${J} { border-radius: 0; }`],
  mirai: ["Taillé pour la course", "Tout penche dans le sens de la marche, un trait néon rose sous ce qui est allumé.", `
    ${K} { corner-shape: bevel; border-radius: .7rem 0 .7rem 0 / 100% 0 100% 0; border: 1px solid rgba(255,255,255,.2); background: linear-gradient(100deg, var(--panel3), var(--panel)); }
    ${SERRE(".75rem")}
    ${P} { corner-shape: bevel; border-radius: 1.7rem 0 1.7rem 0; border: 1px solid rgba(255,255,255,.22); }
    ${ON} { background: linear-gradient(0deg, ${lis(1)} 0 .24rem, transparent .24rem), linear-gradient(100deg, ${lis(.5)}, ${lis(.08)}); border-color: ${lis(.9)}; box-shadow: none; }
    ${L} { display: none; }
    ${jauge(blocs(".3rem", ".16rem", 112), blocs(".3rem", ".16rem", 22))} ${J} { border-radius: 0; }`],
  origin: ["Marbre noir, or et nacre", "Les cadres sont taillés dans un marbre noir veiné d'or, les touches dans une laque ébène, et tout est serti d'un liseré d'or. Allumé : du blanc nacré.", `
    --marbre: ${MAT("marbre-noir")}; --nacre: ${MAT("nacre")};
    ${K} { corner-shape: squircle; border-radius: 1.15rem; border: 1.5px solid transparent; background: linear-gradient(170deg, rgba(255,250,238,.2), rgba(255,250,238,.05) 42%, transparent 43%) padding-box, linear-gradient(180deg, #12100d, #040403) padding-box, ${OR} border-box; box-shadow: 0 .2rem .6rem rgba(0,0,0,.6); }
    ${P} { corner-shape: squircle; border-radius: 1.6rem; border: 2px solid transparent; background: linear-gradient(170deg, rgba(255,250,238,.07), transparent 30%) padding-box, linear-gradient(rgba(6,5,4,var(--voile, .46)), rgba(6,5,4,var(--voile, .46))) padding-box, var(--marbre) 0 0 / 1150px auto padding-box, ${OR} border-box; box-shadow: inset 0 0 0 .22rem rgba(4,4,3,.55), inset 0 0 0 calc(.22rem + 1px) rgba(230,203,120,.32), 0 .3rem 1rem rgba(0,0,0,.5); }
    ${P}:nth-child(2n) { background-position: 0 0, 0 0, -430px -180px, 0 0; } ${P}:nth-child(3n) { background-position: 0 0, 0 0, -760px -390px, 0 0; } ${P}:nth-child(4n) { background-position: 0 0, 0 0, -180px -520px, 0 0; }
    .space:not(#space-bord) { --voile: .7; }
    #rail, #bar, #side { background: var(--marbre) -300px -200px / 1500px auto; }
    ${ON} { background: linear-gradient(170deg, rgba(255,255,255,.85), rgba(255,255,255,.1) 42%, transparent 43%) padding-box, var(--nacre) 0 0 / 420px auto padding-box, ${OR} border-box; color: #1d1708; box-shadow: 0 0 1rem rgba(255,244,214,.28); } ${TX} { color: #1d1708; }
    :is(.key.on, .bd-tabs button.on):nth-child(2n) { background-position: 0 0, -150px -90px, 0 0; } :is(.key.on, .bd-tabs button.on):nth-child(3n) { background-position: 0 0, -260px -140px, 0 0; }
    .label, .bd-tabs.seg button:not(.on), .rail-item:not(.active, .rail-quit) { color: #dcc583; } .rail-item:not(.active) .ico.lo:not(#z) { color: #dcc583; }
    ${L} { left: 38%; right: 38%; height: 2px; bottom: .3rem; border-radius: 99rem; } ${LON} { background: linear-gradient(90deg, transparent, #a07d22 30% 70%, transparent); box-shadow: none; }
    ${H} { height: .46rem !important; } ${J} { border-radius: 99rem; box-shadow: 0 0 0 1px rgba(230,203,120,.3); }`],
  rsi: ["Le grand classique", "Un seul coin coupé, marqué d'ambre, comme sur un dossier officiel.", `
    ${K} { corner-shape: bevel; border-radius: 0 .75rem 0 0; border: 1px solid rgba(var(--line-rgb), .3); background: linear-gradient(225deg, ${lis(.85)} 0 .78rem, transparent .8rem), linear-gradient(180deg, var(--panel3), var(--panel2)); }
    ${P} { corner-shape: bevel; border-radius: 0 1.3rem 0 0; border: 1px solid rgba(var(--line-rgb), .28); border-left: 3px solid ${acc(.55)}; background: linear-gradient(225deg, ${lis(.95)} 0 1.18rem, transparent 1.2rem), var(--panel); }
    ${ON} { background: linear-gradient(225deg, ${lis(1)} 0 .92rem, transparent .94rem), linear-gradient(180deg, #2f6ea8, #184067); border-color: #7fb6ea; box-shadow: none; }
    ${L} { left: .6rem; right: auto; width: 2.4rem; border-radius: 0; } ${LON} { background: ${lis(1)}; box-shadow: none; }
    ${jauge(blocs("1.9rem", ".14rem"), blocs("1.9rem", ".14rem", 0))} ${J} { border-radius: 0; }`],
  tumbril: ["De la toile et des sangles", "Une couture en pointillé fait le tour. Allumé : la toile couleur sable, le texte au pochoir.", `
    ${K} { border-radius: .35rem; border: 1px solid rgba(0,0,0,.5); outline: 1px dashed ${lis(.45)}; outline-offset: -.32rem; background: linear-gradient(180deg, var(--panel3), var(--panel2)); }
    ${P} { border-radius: .4rem; border: 1px solid rgba(0,0,0,.5); outline: 1px dashed ${lis(.5)}; outline-offset: -.38rem; background: repeating-linear-gradient(45deg, rgba(255,255,255,.018) 0 2px, transparent 2px 4px), var(--panel); }
    ${ON} { background: linear-gradient(180deg, #d9c696, #b39c66); outline-color: rgba(40,30,8,.6); color: #211a08; box-shadow: none; } ${TX} { color: #211a08; }
    ${L} { display: none; }
    ${jauge(blocs(".9rem", ".5rem"), blocs(".9rem", ".5rem", 0))} ${J} { border-radius: .12rem; }`],
  vanduul: ["Des lames", "Deux pointes opposées, rien de droit. Allumé : la lumière remonte du tranchant.", `
    ${K} { corner-shape: bevel; border-radius: 0 1.1rem 0 1.1rem / 0 62% 0 62%; border: 1px solid ${lis(.55)}; background: linear-gradient(120deg, var(--panel3), var(--bg) 85%); }
    ${SERRE(".6rem")}
    ${P} { corner-shape: bevel; border-radius: 0 2.4rem 0 1.4rem / 0 1.1rem 0 2.8rem; border: 1px solid ${lis(.6)}; background: linear-gradient(120deg, ${lis(.12)}, transparent 40%), var(--panel); }
    ${ON} { background: linear-gradient(60deg, ${acc(.95)}, ${acc(.5)} 18%, ${acc(.16)} 65%, transparent); border-color: ${acc(.8)}; box-shadow: none; }
    ${L} { left: 34%; right: 34%; height: 2px; rotate: -8deg; bottom: .45rem; } ${LON} { background: #fff; box-shadow: 0 0 .5rem ${acc(.9)}; }
    ${H} { border-radius: 0; clip-path: polygon(0 42%, 100% 0, 100% 100%, 0 58%); height: 1rem !important; } ${V} { border-radius: 0; mask: ${blocs(".5rem", ".2rem", 28)}; }`],
};
// Quand la touche allumée est claire, SCM / NAV passe en sombre lui aussi
const CLAIRES = { banu: "#1c0d05", outland: "#0a0a0a", crusader: "#0b2242", origin: "#241d0c", tumbril: "#211a08" };
const clairs = Object.entries(CLAIRES).map(([id, c]) => `:root[data-theme="${id}"] :is(${MM}) { color: ${c}; }`).join("\n");
// SCM / NAV : deux moitiés qui remplissent la touche, plus de carré posé dedans
const deux = `:root[data-theme] .key.mmsw { padding: 0; overflow: hidden; } :root[data-theme] .key.mmsw .mm-o { border-radius: 0; corner-shape: round; border: 0; align-self: stretch; } :root[data-theme] .key.mmsw .mm-nav { border-left: 1px solid rgba(var(--line-rgb), .3); } .key.mmsw .k-lamp { display: none; } :root[data-theme] :is(${MM}) { text-shadow: none; }`;
// Les états passent devant la forme, quelle que soit la marque : danger, réglé, en transition, refusé, coupé
const teinte = (c, f = .2, b = .55) => `background: linear-gradient(rgba(${c}, ${f}), rgba(${c}, ${f})), var(--panel2); border-color: rgba(${c}, ${b});`, ROUGE = "248, 113, 113", VERT = "52, 211, 153", JAUNE = "251, 191, 36";
const SANS = ["anvil", "argo", "outland", "drake", "mirai", "tumbril"].map((x) => `[data-theme="${x}"]`).join(", "); // marques sans voyant : le bas de la touche le remplace
const etats = `:root[data-theme] {
  ${K}.pressing, ${P}.pressing { filter: brightness(1.35); }
  :is(.btn.danger, .key.brk.on, .key.k-coupe, #side .s-btn.muted, .rq-b.no, .xb.cut:not(.off), #z) { ${teinte(ROUGE)} color: var(--bad); }
  :is(.btn.ok, .btn.listening, #side .s-ext .s-btn.on, .rq-b.yes, .xb.cut.off, #z) { ${teinte(VERT)} color: var(--ok); }
  :is(.key[data-nv]:not(.na), #z) { border-color: rgba(${VERT}, .55); } :is(.key[data-nv].on, #z) { ${teinte(VERT, .3, .9)} color: var(--text); }
  :is(.key.brk.on, #z) :is(.k-ico, .k-lbl, #z) { color: var(--bad); }
  :is(.ct-tab.has, .btn.pwc-vide, #z) { border-color: rgba(${JAUNE}, .7); } :is(.ct-tab.has, #z) { color: var(--warn); }
  :is(.key.transit, .key[data-lf="1"], #z) { border-color: rgba(${JAUNE}, .8); box-shadow: inset 0 0 0 1px rgba(${JAUNE}, .6); }
  :is(.key.refused, .bd-tabs.seg button.refused, #z) { border-color: var(--bad); box-shadow: inset 0 0 0 2px var(--bad); }
  :is(.key.sent, .xb.sent, #z) { box-shadow: inset 0 0 0 2px var(--acc); }
  #rail .rail-quit { background: #2a1519; border: 1px solid #7c2f36; box-shadow: none; }
}
:root:is(${SANS}) { .key:is(.veille, .transit)::before { content: ""; position: absolute; inset: auto 22% .3rem; height: .22rem; background: rgba(var(--acc-rgb), .7); } .key.transit::before { background: var(--warn); animation: blink .6s steps(2) infinite; } }`;
const css = ":root[data-theme] .btn.primary { color: var(--text); }\n" + Object.entries(FORMES).map(([id, [nom, , c]]) => `/* ${id} : ${nom.toLowerCase()} */\n:root[data-theme="${id}"] {${c.replace(/\n {4}/g, "\n  ")}\n}`).join("\n") + "\n" + clairs + "\n" + deux + "\n" + etats + "\n";
// « #z » ne désigne rien : il donne son poids aux règles, qui passent ainsi devant celles des écrans
const sortie = new URL("../src/ui/styles/marques.css", import.meta.url);
fs.writeFileSync(sortie, "/* Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt */\n/* Écrit par build/marques.mjs : ne pas modifier ici */\n" + css);
console.log("marques.css : " + Object.keys(FORMES).length + " marques, " + Math.round(css.length / 1024) + " Ko");
