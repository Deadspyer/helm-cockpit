// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Oreille de l'assistante : reconnaissance vocale de Windows (SAPI, français), 100 % locale.
// Écoute ponctuelle (classe Listener), à ta demande ou après une question de l'assistante :
//  · « choix » : elle attend une réponse parmi quelques mots (oui, non, minage…) ;
//  · « libre » : tu lui parles (bouton de la barre), pour la conversation avec l'IA locale.
// Plus bas, l'écoute permanente (WakeListener) n'attend que son nom. Ce qui est entendu ne sert
// qu'à la conversation : jamais à envoyer une touche ou une action au jeu.
const { spawn } = require("child_process");
const { EN } = require("../langue");
// Helm en anglais : la reconnaissance anglaise de Windows, quelle que soit sa région, à la place de la française
const parLangue = (s) => (!EN ? s : s.replace("$ci = [Globalization.CultureInfo]::new('fr-FR')", () => "").replace(/^(\s*\$info = .*)\$_\.Culture\.Name -eq 'fr-FR'(.*)$/m, (_m, a, b) => a + "$_.Culture.Name -like 'en-*'" + b + "\n  $ci = if ($info) { $info.Culture } else { $null }").replace("'dis '", "'hey '").replace("'hé '", "'hi '"));
const { EventEmitter } = require("events");
const path = require("path");
const { lignes } = require("./outils");

// Script constant (aucune donnée de la page dedans) : les mots arrivent par la variable
// d'environnement HELM_WORDS, en JSON. Il attend « go » sur l'entrée standard avant d'écouter,
// pour ne pas entendre la question que l'assistante est en train de poser.
const SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
try {
  Add-Type -AssemblyName System.Speech
  $ci = [Globalization.CultureInfo]::new('fr-FR')
  $info = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() | Where-Object { $_.Culture.Name -eq 'fr-FR' } | Select-Object -First 1
  if (-not $info) { Write-Output 'ERR|no-fr'; exit }
  $r = New-Object System.Speech.Recognition.SpeechRecognitionEngine($info)
  $words = @(ConvertFrom-Json $env:HELM_WORDS | ForEach-Object { $_ } | Where-Object { $_ })
  if ($words.Count -gt 0) {
    $ch = New-Object System.Speech.Recognition.Choices
    foreach ($w in $words) { $ch.Add([string]$w) }
    $gb = New-Object System.Speech.Recognition.GrammarBuilder
    $gb.Culture = $ci
    $gb.Append($ch)
    $r.LoadGrammar((New-Object System.Speech.Recognition.Grammar($gb)))
  } else {
    $r.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
  }
  $r.SetInputToDefaultAudioDevice()
  $r.InitialSilenceTimeout = [TimeSpan]::FromSeconds([double]$env:HELM_SEC)
  $r.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(700)
  Write-Output 'READY'
  [void][Console]::In.ReadLine()
  Write-Output 'LISTEN'
  $res = $r.Recognize([TimeSpan]::FromSeconds([double]$env:HELM_SEC + 8))
  if ($res) {
    # Dictée : le son de la phrase est gardé pour Whisper (fichier temporaire, effacé après lecture)
    if ($env:HELM_WAV -and $res.Audio) { $fs = [IO.File]::Create($env:HELM_WAV); $res.Audio.WriteToWaveStream($fs); $fs.Close(); Write-Output 'WAV' }
    Write-Output ('OK|' + [Math]::Round($res.Confidence, 3) + '|' + $res.Text)
  } else { Write-Output 'NONE' }
} catch { Write-Output ('ERR|' + $_.Exception.Message) }
`;
const ENCODED = Buffer.from(parLangue(SCRIPT), "utf16le").toString("base64");

class Listener {
  // wavDir : dossier temporaire où la dictée dépose le son de ta phrase (pour Whisper)
  constructor({ wavDir = "" } = {}) { this.proc = null; this.wavDir = wavDir; }

  // Prépare l'écoute (chargement du moteur pendant que l'assistante parle).
  // words : liste de mots ou d'expressions ([] = dictée libre). → { go(), result: Promise }
  prepare(words, sec = 7) {
    this.cancel();
    const list = Array.isArray(words) ? words.map((w) => String(w).slice(0, 60)).filter(Boolean).slice(0, 80) : [];
    const wavOut = !list.length && this.wavDir ? path.join(this.wavDir, `dictee-${Date.now()}.wav`) : "";
    const p = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", ENCODED], {
      windowsHide: true, stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, HELM_WORDS: JSON.stringify(list), HELM_SEC: String(Math.max(2, Math.min(20, Number(sec) || 7))), HELM_WAV: wavOut },
    });
    this.proc = p;
    let ready = false, wantGo = false, wav = null;
    const go = () => { if (ready) { try { p.stdin.write("go\n"); } catch {} } else wantGo = true; };
    const result = new Promise((resolve) => {
      const done = (r) => { clearTimeout(kill); resolve(r); if (this.proc === p) this.proc = null; try { p.kill(); } catch {} };
      const kill = setTimeout(() => done({ ok: false, reason: "timeout" }), 45000);
      lignes(p.stdout, (line) => {
        if (line === "READY") { ready = true; if (wantGo) go(); }
        else if (line === "NONE") done({ ok: false, reason: "silence" });
        else if (line === "WAV") wav = wavOut;
        else if (line.startsWith("OK|")) {
          const [, conf, ...rest] = line.split("|");
          done({ ok: true, text: rest.join("|"), confidence: Number(conf) || 0, wav });
        } else if (line.startsWith("ERR|")) done({ ok: false, reason: line.slice(4) });
      });
      p.on("exit", () => done({ ok: false, reason: "arrêt" }));
      p.on("error", (e) => done({ ok: false, reason: e.message }));
    });
    return { go, result };
  }

  cancel() {
    const p = this.proc;
    this.proc = null;
    if (p) { try { p.kill(); } catch {} }
  }

  stop() { this.cancel(); }
}

// ---------------------------------------------------------------------------
// Écoute permanente : un seul mot d'éveil, le nom de l'assistante (« Iris », « dis Iris »…),
// seul ou suivi d'une phrase (« Iris, on arrive quand ? »). Tout le reste est ignoré.
// Reconnaissance Windows sur ce PC : rien n'est enregistré ni envoyé. Mise en pause pendant
// qu'une autre écoute (réponse à une question) utilise le micro.
const WAKE_SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
try {
  Add-Type -AssemblyName System.Speech
  $ci = [Globalization.CultureInfo]::new('fr-FR')
  $info = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() | Where-Object { $_.Culture.Name -eq 'fr-FR' } | Select-Object -First 1
  if (-not $info) { Write-Output 'ERR|no-fr'; exit }
  $r = New-Object System.Speech.Recognition.SpeechRecognitionEngine($info)
  $name = [string]$env:HELM_NAME
  $calls = New-Object System.Speech.Recognition.Choices
  foreach ($w in @($name, ('dis ' + $name), ('hé ' + $name), ('ok ' + $name))) { $calls.Add($w) }
  $alone = New-Object System.Speech.Recognition.GrammarBuilder
  $alone.Culture = $ci
  $alone.Append($calls)
  $g1 = New-Object System.Speech.Recognition.Grammar($alone)
  $g1.Name = 'seul'
  $r.LoadGrammar($g1)
  $more = New-Object System.Speech.Recognition.GrammarBuilder
  $more.Culture = $ci
  $more.Append($calls)
  $more.AppendDictation()
  $g2 = New-Object System.Speech.Recognition.Grammar($more)
  $g2.Name = 'phrase'
  $r.LoadGrammar($g2)
  $r.SetInputToDefaultAudioDevice()
  $r.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(800)
  Write-Output 'READY'
  $n = 0
  while ($true) {
    $res = $r.Recognize([TimeSpan]::FromSeconds(30))
    if ($res) {
      $n++
      $wav = ''
      if ($res.Grammar.Name -eq 'phrase' -and $env:HELM_WAVDIR -and $res.Audio) {
        $wav = Join-Path $env:HELM_WAVDIR ('eveil-' + $n + '.wav')
        $fs = [IO.File]::Create($wav); $res.Audio.WriteToWaveStream($fs); $fs.Close()
      }
      Write-Output ('WAKE|' + [Math]::Round($res.Confidence, 3) + '|' + $res.Grammar.Name + '|' + $wav + '|' + $res.Text)
    }
  }
} catch { Write-Output ('ERR|' + $_.Exception.Message) }
`;
const WAKE_ENCODED = Buffer.from(parLangue(WAKE_SCRIPT), "utf16le").toString("base64");

class WakeListener extends EventEmitter {
  constructor({ wavDir = "" } = {}) { super(); this.wavDir = wavDir; this.proc = null; this.name = ""; this.wanted = false; this.paused = 0; this.retry = null; this.ready = false; this.rates = 0; this.sansFr = false; }

  // Démarre (ou redémarre avec un autre nom)
  start(name) {
    this.name = String(name || "Iris").replace(/[^\p{L}\p{N} '-]/gu, "").slice(0, 24) || "Iris";
    this.wanted = true; this.rates = 0; this.sansFr = false;
    this.kill();
    this.spawn();
  }

  spawn() {
    clearTimeout(this.retry);
    if (!this.wanted || this.paused > 0 || this.proc || this.sansFr) return;
    const p = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", WAKE_ENCODED], {
      windowsHide: true, stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, HELM_NAME: this.name, HELM_WAVDIR: this.wavDir || "" },
    });
    this.proc = p;
    lignes(p.stdout, (line) => {
      if (line === "READY") { this.ready = true; this.rates = 0; this.emit("state", this.state()); }
      else if (line.startsWith("WAKE|")) {
        const [, conf, grammar, wav, ...rest] = line.split("|");
        const text = rest.join("|");
        // Ce qui suit le nom : la phrase qu'on lui adresse
        const after = text.replace(new RegExp(`^.*?${this.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s,]*`, "i"), "").trim();
        this.emit("wake", { confidence: Number(conf) || 0, alone: grammar === "seul" || !after, text: after, wav: wav || null });
      } else if (line.startsWith("ERR|")) {
        if (line === "ERR|no-fr" && this.proc === p) this.sansFr = true; // pas de reconnaissance en français sur ce PC : inutile d'insister
        this.emit("error", line.slice(4));
      }
    });
    p.on("exit", () => {
      if (this.proc !== p) return;
      this.proc = null; this.ready = false;
      this.emit("state", this.state());
      // Arrêt imprévu (pas de micro…) : nouvel essai dans 10 s, puis de plus en plus tard, jusqu'à 5 min
      if (this.wanted && this.paused <= 0 && !this.sansFr) this.retry = setTimeout(() => this.spawn(), Math.min(300e3, 10e3 * 2 ** this.rates++));
    });
    p.on("error", () => {});
  }

  // Une autre écoute prend le micro : pause, puis reprise
  pause() { this.paused++; this.kill(); }
  resume() { this.paused = Math.max(0, this.paused - 1); if (this.paused === 0) this.retry = setTimeout(() => this.spawn(), 400); }

  state() { return { on: this.wanted, listening: !!this.proc && this.ready && this.paused === 0, name: this.name }; }

  kill() {
    clearTimeout(this.retry);
    const p = this.proc;
    this.proc = null; this.ready = false;
    if (p) { try { p.kill(); } catch {} }
    this.emit("state", this.state());
  }

  stop() { this.wanted = false; this.paused = 0; this.kill(); }
}

module.exports = { Listener, WakeListener };
