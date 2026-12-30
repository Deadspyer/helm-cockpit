// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « N'obéir qu'à ma voix » : fenêtre d'apprentissage. Tu lis un texte pendant une minute, chaque phrase part
// au calcul de l'empreinte (services/mavoix.js) et est oubliée aussitôt. Rien n'est transcrit ni gardé.
import { sheet, toast } from "../core/ui.js";
import { setCapture, mesureForce, diag, state } from "../core/ear.js";
import { setSetting } from "../core/store.js";

const H = window.helm;
const TEXTE = [
  "Today, I'm reading this text so that Iris recognizes my voice, and no one else's.",
  "The hangar is quiet, the coffee is lukewarm, and my ship is waiting behind the big door.",
  "When I say “gear down”, I want wheels, not a debate.",
  "Navigation mode: we're heading for Orison, Lorville or New Babbage, without going through the sun.",
  "There are thirty boxes in the cargo hold, two almost new shields, and a fire extinguisher no one has ever tried.",
  "One day, a pirate wanted my cargo. I offered a cookie, but the pirate chose to run instead.",
  "I'm speaking normally, not too loud and not too fast, just like in flight.",
  "The stars are pretty, but they don't pay for the fuel.",
  "If the elevator opens onto the void, I take the stairs. If the stairs give me a funny look, I stay at the bar.",
  "Almost done: request landing, power to shields, open the doors, we're going home.",
];

// « Ignorer les voix au loin » : cinq secondes de silence pour le reste de la pièce, puis quelques phrases. Deux nombres sont
// gardés, la force de ta voix et de combien elle dépasse le reste. Aucun son
const LECTURE = [
  "I'm speaking just like in flight, no louder and no closer to the microphone.",
  "Show me Daymar, then request landing at the station.",
  "Gear down, shields to the front, and switch to navigation mode.",
  "I still have thirty boxes to deliver before I go for a drink.",
];
const SILENCE = 78, PAROLE = 125; // en blocs de 64 ms
const rang = (l, part) => [...l].sort((a, b) => b - a)[Math.floor(l.length * part)] || 0;
export async function forceVoix() {
  if (!state().on) { toast("First turn on “Always listening”, further down under “She listens to you”", "warn"); return false; }
  if (state().repli) { toast("Your microphone isn't plugged in: plug it back in, then try again", "warn"); return false; }
  const fond = [], voix = []; let passe = 10, fini = false, timer = 0, calme = 0;
  return new Promise((resolve) => {
    sheet({
      title: "My voice level", ico: "mic", size: "lg", cls: "moi-sheet",
      onClose: () => { clearInterval(timer); mesureForce(null); resolve(fini); },
      body: (el, close) => {
        el.innerHTML = `<p class="moi-aide">Say nothing for five seconds. Leave everything else as usual: the TV, a phone, the fan.</p>
          <div class="moi-texte" hidden>${LECTURE.map((t) => `<p>${t}</p>`).join("")}</div>
          <div class="moi-bas"><i class="moi-niv"><i></i></i><div class="moi-barre"><i></i></div><b class="moi-etat">Silence…</b></div>`;
        const $ = (s) => el.querySelector(s), barre = $(".moi-barre > i"), niv = $(".moi-niv > i"), etat = $(".moi-etat");
        timer = setInterval(() => { niv.style.height = Math.min(100, Math.round(Math.sqrt(diag.level / 0.15) * 100)) + "%"; }, 80);
        const fin = async () => {
          fini = true; const f = rang(voix, 0.2), k = f / Math.max(calme, 1e-5);
          if (k < 3) { fini = false; toast("The background is almost as loud as your voice: move your microphone closer, or turn the other sound down", "warn"); return close(); }
          await setSetting("assistant.force", f); await setSetting("assistant.ecart", Math.min(200, Math.round(k)));
          await setSetting("assistant.procheNiveau", k < 8 ? "strict" : "normal"); await setSetting("assistant.proche", true);
          toast(k < 8 ? "Noted, but the background is quite loud: I've set the voice filter to Strict" : `Noted: your voice is ${k >= 200 ? "over 200" : Math.round(k)} times louder than the background`, "ok"); close();
        };
        mesureForce((v) => {
          if (fini || passe-- > 0) return; // le micro vient de repartir
          if (!calme) {
            fond.push(v); barre.style.width = Math.round((fond.length / SILENCE) * 100) + "%";
            if (fond.length < SILENCE) return;
            calme = Math.max(rang(fond, 0.1), 1e-5); $(".moi-texte").hidden = false; barre.style.width = "0";
            $(".moi-aide").textContent = "Now read these sentences in your everyday voice."; etat.textContent = "Your turn";
            return;
          }
          if (v < Math.max(0.0012, calme * 1.6)) return;
          voix.push(v); barre.style.width = Math.min(100, Math.round((voix.length / PAROLE) * 100)) + "%"; etat.textContent = `Keep going: ${Math.max(1, Math.ceil((PAROLE - voix.length) * 0.064))} s`;
          if (voix.length >= PAROLE) fin();
        });
      },
    });
  });
}

// Renvoie true si ta voix est apprise
export async function apprendre() {
  if (!state().on) { toast("First turn on “Always listening”, further down under “She listens to you”", "warn"); return false; }
  const st = await H.moi.debut();
  const mini = (st && st.lecon && st.lecon.mini) || 35;
  let fini = false, sec = 0, enCours = false, timer = 0, ouverte = true;
  return new Promise((resolve) => {
    sheet({
      title: "Learn my voice", ico: "mic", size: "lg", cls: "moi-sheet",
      onClose: () => { ouverte = false; clearInterval(timer); setCapture(null); if (!fini) H.moi.annule(); resolve(fini); },
      body: (el, close) => {
        el.innerHTML = `<p class="moi-aide">Read this text out loud, with your usual microphone, alone in the room if possible.</p>
          <div class="moi-texte">${TEXTE.map((t) => `<p>${t}</p>`).join("")}</div>
          <div class="moi-bas"><i class="moi-niv"><i></i></i><div class="moi-barre"><i></i></div><b class="moi-etat">Start whenever you like</b></div>`;
        const barre = el.querySelector(".moi-barre > i"), niv = el.querySelector(".moi-niv > i"), etat = el.querySelector(".moi-etat");
        timer = setInterval(() => { niv.style.height = Math.min(100, Math.round(Math.sqrt(diag.level / 0.15) * 100)) + "%"; }, 80);
        const fin = async () => {
          enCours = true; setCapture(null); etat.textContent = "Memorizing your voice…";
          const r = await H.moi.finir();
          if (r && r.ok) { fini = true; toast("Voice learned: Iris now obeys only you", "ok"); return close(); }
          toast((r && r.msg) || "That didn't work: try again", "warn");
          // Il manque un peu de voix : la leçon est toujours ouverte, la lecture continue
          const s = await H.moi.status().catch(() => null);
          if (!s || !s.lecon) return close();
          enCours = false;
          if (ouverte) { avance(s); setCapture(ecoute); }
        };
        const avance = (s) => {
          sec = (s && s.lecon && s.lecon.sec) || sec;
          barre.style.width = Math.min(100, Math.round((sec / mini) * 100)) + "%";
          etat.textContent = sec >= mini ? "All good" : `Keep going: ${Math.max(1, Math.round(mini - sec))} s of speech`;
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
