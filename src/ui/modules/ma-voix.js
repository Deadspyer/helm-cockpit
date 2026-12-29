// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « N'obéir qu'à ma voix » : fenêtre d'apprentissage. Tu lis un texte pendant une minute, chaque phrase part
// au calcul de l'empreinte (services/mavoix.js) et est oubliée aussitôt. Rien n'est transcrit ni gardé.
import { sheet, toast } from "../core/ui.js";
import { setCapture, mesureForce, diag, state } from "../core/ear.js";
import { setSetting } from "../core/store.js";

const H = window.helm;
const TEXTE = [
  "Aujourd'hui, je lis ce texte pour qu'Iris reconnaisse ma voix, et rien que la mienne.",
  "Le hangar est calme, le café est tiède, et mon vaisseau attend derrière la grande porte.",
  "Quand je dis « sors le train », je veux des roues, pas une discussion.",
  "Mode navigation : on file vers Orison, Lorville ou New Babbage, sans passer par le soleil.",
  "Il y a trente caisses dans la soute, deux boucliers presque neufs, et un extincteur jamais essayé.",
  "Un jour, un pirate a voulu ma cargaison. Je lui ai offert un biscuit, il a préféré la fuite.",
  "Je parle normalement, ni trop fort ni trop vite, comme en plein vol.",
  "Les étoiles sont jolies, mais elles ne paient pas le carburant.",
  "Si l'ascenseur s'ouvre sur le vide, je prends l'escalier. Si l'escalier me regarde de travers, je reste au bar.",
  "C'est presque fini : demande d'atterrissage, énergie aux boucliers, ouvre les portes, on rentre à la maison.",
];

// « Ignorer les voix au loin » : cinq secondes de silence pour le reste de la pièce, puis quelques phrases. Deux nombres sont
// gardés, la force de ta voix et de combien elle dépasse le reste. Aucun son
const LECTURE = [
  "Je parle comme en plein vol, ni plus fort ni plus près du micro.",
  "Montre-moi Daymar, puis demande l'atterrissage à la station.",
  "Sors le train, mets les boucliers à l'avant, et passe en mode navigation.",
  "Il me reste trente caisses à livrer avant d'aller boire un verre.",
];
const SILENCE = 78, PAROLE = 125; // en blocs de 64 ms
const rang = (l, part) => [...l].sort((a, b) => b - a)[Math.floor(l.length * part)] || 0;
export async function forceVoix() {
  if (!state().on) { toast("Active d'abord l'écoute permanente, plus bas dans « Elle t'écoute »", "warn"); return false; }
  if (state().repli) { toast("Ton micro n'est pas branché : rebranche-le, puis recommence", "warn"); return false; }
  const fond = [], voix = []; let passe = 10, fini = false, timer = 0, calme = 0;
  return new Promise((resolve) => {
    sheet({
      title: "Force de ma voix", ico: "mic", size: "lg", cls: "moi-sheet",
      onClose: () => { clearInterval(timer); mesureForce(null); resolve(fini); },
      body: (el, close) => {
        el.innerHTML = `<p class="moi-aide">Ne dis rien pendant cinq secondes. Laisse le reste comme d'habitude : la télé, un téléphone, le ventilateur.</p>
          <div class="moi-texte" hidden>${LECTURE.map((t) => `<p>${t}</p>`).join("")}</div>
          <div class="moi-bas"><i class="moi-niv"><i></i></i><div class="moi-barre"><i></i></div><b class="moi-etat">Silence…</b></div>`;
        const $ = (s) => el.querySelector(s), barre = $(".moi-barre > i"), niv = $(".moi-niv > i"), etat = $(".moi-etat");
        timer = setInterval(() => { niv.style.height = Math.min(100, Math.round(Math.sqrt(diag.level / 0.15) * 100)) + "%"; }, 80);
        const fin = async () => {
          fini = true; const f = rang(voix, 0.2), k = f / Math.max(calme, 1e-5);
          if (k < 3) { fini = false; toast("Le reste est presque aussi fort que ta voix : rapproche ton micro, ou baisse l'autre son", "warn"); return close(); }
          await setSetting("assistant.force", f); await setSetting("assistant.ecart", Math.min(200, Math.round(k)));
          await setSetting("assistant.procheNiveau", k < 8 ? "strict" : "normal"); await setSetting("assistant.proche", true);
          toast(k < 8 ? "C'est noté, mais le reste est assez fort : j'ai mis le tri sur Strict" : `C'est noté : ta voix est ${k >= 200 ? "plus de 200" : Math.round(k)} fois plus forte que le reste`, "ok"); close();
        };
        mesureForce((v) => {
          if (fini || passe-- > 0) return; // le micro vient de repartir
          if (!calme) {
            fond.push(v); barre.style.width = Math.round((fond.length / SILENCE) * 100) + "%";
            if (fond.length < SILENCE) return;
            calme = Math.max(rang(fond, 0.1), 1e-5); $(".moi-texte").hidden = false; barre.style.width = "0";
            $(".moi-aide").textContent = "Maintenant, lis ces phrases avec ta voix de tous les jours."; etat.textContent = "À toi";
            return;
          }
          if (v < Math.max(0.0012, calme * 1.6)) return;
          voix.push(v); barre.style.width = Math.min(100, Math.round((voix.length / PAROLE) * 100)) + "%"; etat.textContent = `Continue : ${Math.max(1, Math.ceil((PAROLE - voix.length) * 0.064))} s`;
          if (voix.length >= PAROLE) fin();
        });
      },
    });
  });
}

// Renvoie true si ta voix est apprise
export async function apprendre() {
  if (!state().on) { toast("Active d'abord l'écoute permanente, plus bas dans « Elle t'écoute »", "warn"); return false; }
  const st = await H.moi.debut();
  const mini = (st && st.lecon && st.lecon.mini) || 35;
  let fini = false, sec = 0, enCours = false, timer = 0, ouverte = true;
  return new Promise((resolve) => {
    sheet({
      title: "Apprendre ma voix", ico: "mic", size: "lg", cls: "moi-sheet",
      onClose: () => { ouverte = false; clearInterval(timer); setCapture(null); if (!fini) H.moi.annule(); resolve(fini); },
      body: (el, close) => {
        el.innerHTML = `<p class="moi-aide">Lis ce texte à voix haute, avec ton micro habituel, seul dans la pièce si possible.</p>
          <div class="moi-texte">${TEXTE.map((t) => `<p>${t}</p>`).join("")}</div>
          <div class="moi-bas"><i class="moi-niv"><i></i></i><div class="moi-barre"><i></i></div><b class="moi-etat">Commence quand tu veux</b></div>`;
        const barre = el.querySelector(".moi-barre > i"), niv = el.querySelector(".moi-niv > i"), etat = el.querySelector(".moi-etat");
        timer = setInterval(() => { niv.style.height = Math.min(100, Math.round(Math.sqrt(diag.level / 0.15) * 100)) + "%"; }, 80);
        const fin = async () => {
          enCours = true; setCapture(null); etat.textContent = "Je retiens ta voix…";
          const r = await H.moi.finir();
          if (r && r.ok) { fini = true; toast("Voix apprise : Iris n'obéit plus qu'à toi", "ok"); return close(); }
          toast((r && r.msg) || "Ça n'a pas marché : recommence", "warn");
          // Il manque un peu de voix : la leçon est toujours ouverte, la lecture continue
          const s = await H.moi.status().catch(() => null);
          if (!s || !s.lecon) return close();
          enCours = false;
          if (ouverte) { avance(s); setCapture(ecoute); }
        };
        const avance = (s) => {
          sec = (s && s.lecon && s.lecon.sec) || sec;
          barre.style.width = Math.min(100, Math.round((sec / mini) * 100)) + "%";
          etat.textContent = sec >= mini ? "C'est bon" : `Continue : ${Math.max(1, Math.round(mini - sec))} s de voix`;
        };
        const ecoute = async (pcm) => {
          if (enCours) return;
          avance(await H.moi.ajoute(pcm));
          if (sec >= mini && !enCours) fin();
        };
        setCapture(ecoute);
      },
    });
  });
}
