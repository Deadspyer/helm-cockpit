# Capteurs du PC pour Helm, en lecture seule, une ligne JSON par seconde :
#  - carte NVIDIA via NVML (nvml.dll du pilote) : charge, température, VRAM, puissance, fréquences, ventilateur
#  - températures CPU / carte mère / disques via la mémoire partagée de HWiNFO64 (option
#    « Shared Memory Support ») ou, à défaut, celle de MSI Afterburner (MAHMSharedMemory)
#  - processus surveillés (Star Citizen, Discord, Spotify…) : présence et mémoire
#  - presse-papier : seulement qu'une copie vient d'être faite, avec le jeu au premier plan. Son contenu n'est pas lu ici
# Rien n'est écrit, rien n'est envoyé ailleurs que sur la sortie standard.
param([int]$IntervalMs = 1000, [int]$Moi = 0, [string]$Watch = 'StarCitizen', [string]$Jeu = 'StarCitizen') # Watch : noms de programmes séparés par « | »

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Core
Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Globalization;
using System.Diagnostics;
using System.IO.MemoryMappedFiles;
using System.Runtime.InteropServices;

public static class HelmSys {
  static CultureInfo Inv = CultureInfo.InvariantCulture;
  static Encoding Ansi = Encoding.GetEncoding(1252);

  static string Esc(string s) {
    var b = new StringBuilder(s.Length + 2);
    foreach (char c in s) {
      if (c == '"' || c == '\\') { b.Append('\\'); b.Append(c); }
      else if (c < 32) b.Append(' ');
      else b.Append(c);
    }
    return b.ToString();
  }
  static string Num(double v) {
    if (double.IsNaN(v) || double.IsInfinity(v) || Math.Abs(v) > 1e15) return "null";
    return v.ToString("0.###", Inv);
  }
  static string Str(MemoryMappedViewAccessor a, long off, int len) {
    var buf = new byte[len];
    a.ReadArray(off, buf, 0, len);
    int n = Array.IndexOf(buf, (byte)0);
    return Ansi.GetString(buf, 0, n < 0 ? len : n).Trim();
  }

  // ---------------------------------------------------------------- NVML
  [StructLayout(LayoutKind.Sequential)] struct Util { public uint gpu; public uint memory; }
  [StructLayout(LayoutKind.Sequential)] struct Mem { public ulong total; public ulong free; public ulong used; }
  [DllImport("nvml.dll")] static extern int nvmlInit_v2();
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetCount_v2(out uint n);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetHandleByIndex_v2(uint i, out IntPtr h);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetName(IntPtr h, StringBuilder name, uint len);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetTemperature(IntPtr h, int sensor, out uint t);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetUtilizationRates(IntPtr h, out Util u);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetMemoryInfo(IntPtr h, out Mem m);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetPowerUsage(IntPtr h, out uint mw);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetEnforcedPowerLimit(IntPtr h, out uint mw);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetClockInfo(IntPtr h, int type, out uint mhz);
  [DllImport("nvml.dll")] static extern int nvmlDeviceGetFanSpeed(IntPtr h, out uint pct);

  static int nvState = 0; // 0 à faire, 1 prêt, -1 absent
  static IntPtr[] gpus = new IntPtr[0];
  static string[] gpuNames = new string[0];

  public static string Gpu() {
    if (nvState == 0) {
      try {
        if (nvmlInit_v2() != 0) { nvState = -1; return "[]"; }
        uint n; nvmlDeviceGetCount_v2(out n);
        gpus = new IntPtr[n]; gpuNames = new string[n];
        for (uint i = 0; i < n; i++) {
          nvmlDeviceGetHandleByIndex_v2(i, out gpus[i]);
          var sb = new StringBuilder(96); nvmlDeviceGetName(gpus[i], sb, 96); gpuNames[i] = sb.ToString();
        }
        nvState = 1;
      } catch { nvState = -1; }
    }
    if (nvState != 1) return "[]";
    var o = new StringBuilder("[");
    for (int i = 0; i < gpus.Length; i++) {
      IntPtr h = gpus[i]; uint t = 0, p = 0, pl = 0, c = 0, mc = 0, f = 0; Util u; Mem m;
      bool okT = nvmlDeviceGetTemperature(h, 0, out t) == 0;
      bool okU = nvmlDeviceGetUtilizationRates(h, out u) == 0;
      bool okM = nvmlDeviceGetMemoryInfo(h, out m) == 0;
      bool okP = nvmlDeviceGetPowerUsage(h, out p) == 0;
      bool okL = nvmlDeviceGetEnforcedPowerLimit(h, out pl) == 0;
      bool okC = nvmlDeviceGetClockInfo(h, 0, out c) == 0;
      bool okMC = nvmlDeviceGetClockInfo(h, 2, out mc) == 0;
      bool okF = nvmlDeviceGetFanSpeed(h, out f) == 0;
      if (i > 0) o.Append(',');
      o.Append("{\"name\":\"").Append(Esc(gpuNames[i])).Append('"');
      o.Append(",\"load\":").Append(okU ? u.gpu.ToString() : "null");
      o.Append(",\"temp\":").Append(okT ? t.ToString() : "null");
      o.Append(",\"vramUsed\":").Append(okM ? (m.used / 1048576).ToString() : "null");
      o.Append(",\"vramTotal\":").Append(okM ? (m.total / 1048576).ToString() : "null");
      o.Append(",\"power\":").Append(okP ? Num(p / 1000.0) : "null");
      o.Append(",\"powerLimit\":").Append(okL ? Num(pl / 1000.0) : "null");
      o.Append(",\"clock\":").Append(okC ? c.ToString() : "null");
      o.Append(",\"memClock\":").Append(okMC ? mc.ToString() : "null");
      o.Append(",\"fan\":").Append(okF ? f.ToString() : "null");
      o.Append('}');
    }
    return o.Append(']').ToString();
  }

  // ---------------------------------------------------------------- HWiNFO (SDK « shared memory » v2)
  // En-tête : signature 'HWiS', version, révision, poll_time (8 o), puis offset/taille/nombre
  // des capteurs (20/24/28) et des mesures (32/36/40). Mesure : type, index capteur, id,
  // libellé d'origine (128), libellé utilisateur (128), unité (16), valeur / min / max / moyenne.
  public static string Hwinfo() {
    try {
      using (var mmf = MemoryMappedFile.OpenExisting("Global\\HWiNFO_SENS_SM2", MemoryMappedFileRights.Read))
      using (var a = mmf.CreateViewAccessor(0, 0, MemoryMappedFileAccess.Read)) {
        if (a.ReadUInt32(0) != 0x53695748) return null;
        uint offS = a.ReadUInt32(20), sizeS = a.ReadUInt32(24), numS = a.ReadUInt32(28);
        uint offR = a.ReadUInt32(32), sizeR = a.ReadUInt32(36), numR = a.ReadUInt32(40);
        var names = new string[numS];
        for (uint i = 0; i < numS; i++) {
          long b = offS + (long)i * sizeS;
          string user = Str(a, b + 8 + 128, 128);
          names[i] = user.Length > 0 ? user : Str(a, b + 8, 128);
        }
        var o = new StringBuilder("{\"src\":\"hwinfo\",\"r\":[");
        bool first = true;
        for (uint i = 0; i < numR; i++) {
          long b = offR + (long)i * sizeR;
          uint type = a.ReadUInt32(b);
          if (type != 1 && type != 3 && type != 5 && type != 6 && type != 7) continue; // temp, ventilo, puissance, fréquence, charge
          uint si = a.ReadUInt32(b + 4);
          string label = Str(a, b + 12 + 128, 128);
          if (label.Length == 0) label = Str(a, b + 12, 128);
          string unit = Str(a, b + 268, 16);
          double v = a.ReadDouble(b + 284);
          if (!first) o.Append(','); first = false;
          o.Append("[\"").Append(Esc(si < names.Length ? names[si] : "")).Append("\",\"").Append(Esc(label)).Append("\",\"")
           .Append(Esc(unit)).Append("\",").Append(Num(v)).Append(',').Append(type).Append(']');
        }
        return o.Append("]}").ToString();
      }
    } catch { return null; }
  }

  // ---------------------------------------------------------------- MSI Afterburner (MAHM 2.0)
  // En-tête : 'MAHM', version, taille d'en-tête, nombre d'entrées, taille d'entrée.
  // Entrée : 5 chaînes de 260 caractères (nom, unité, nom traduit, unité traduite, format) puis la valeur (float).
  public static string Mahm() {
    try {
      using (var mmf = MemoryMappedFile.OpenExisting("MAHMSharedMemory", MemoryMappedFileRights.Read))
      using (var a = mmf.CreateViewAccessor(0, 0, MemoryMappedFileAccess.Read)) {
        if (a.ReadUInt32(0) != 0x4D41484D) return null;
        uint head = a.ReadUInt32(8), num = a.ReadUInt32(12), size = a.ReadUInt32(16);
        var o = new StringBuilder("{\"src\":\"mahm\",\"r\":[");
        bool first = true;
        for (uint i = 0; i < num; i++) {
          long b = head + (long)i * size;
          string name = Str(a, b, 260), unit = Str(a, b + 260, 260);
          float v = a.ReadSingle(b + 1300);
          if (v > 3.0e38f) continue; // valeur indisponible
          int type = unit.Contains("°") || unit.Contains("C") && name.ToLower().Contains("temp") ? 1 : unit == "W" ? 5 : unit == "MHz" ? 6 : unit == "%" ? 7 : unit == "RPM" ? 3 : 0;
          if (type == 0) continue;
          if (!first) o.Append(','); first = false;
          o.Append("[\"Afterburner\",\"").Append(Esc(name)).Append("\",\"").Append(Esc(unit)).Append("\",").Append(Num(v)).Append(',').Append(type).Append(']');
        }
        return o.Append("]}").ToString();
      }
    } catch { return null; }
  }

  // ---------------------------------------------------------------- plein écran exclusif
  // 3 = une application Direct3D en plein écran exclusif (2 = plein écran sans bordure ou présentation)
  [DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out int state);
  public static int Fs() { try { int s; return SHQueryUserNotificationState(out s) == 0 ? s : 0; } catch { return 0; } }

  // ---------------------------------------------------------------- une autre application remplit un écran
  // Jeu ou vidéo, même sans bordure : la fenêtre au premier plan couvre tout son écran et n'a pas de barre de titre.
  // Ni le bureau, ni Helm (moi). Seules la place et l'allure de la fenêtre sont lues.
  [StructLayout(LayoutKind.Sequential)] struct RC { public int l, t, r, b; }
  [StructLayout(LayoutKind.Sequential)] struct MI { public int taille; public RC ecran, travail; public int f; }
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RC r);
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, int f);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool GetMonitorInfoW(IntPtr m, ref MI i);
  [DllImport("user32.dll")] static extern int GetWindowLongW(IntPtr h, int i);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassNameW(IntPtr h, StringBuilder s, int n);
  public static bool Plein(int moi) { return PleinDe(GetForegroundWindow(), moi); }
  public static bool PleinDe(IntPtr h, int moi) {
    try {
      uint p; RC r; if (h == IntPtr.Zero || GetWindowThreadProcessId(h, out p) == 0 || p == moi || !GetWindowRect(h, out r)) return false;
      if ((GetWindowLongW(h, -16) & 0x00C00000) == 0x00C00000) return false; // une barre de titre
      var c = new StringBuilder(64); GetClassNameW(h, c, 64); if (c.ToString() == "Progman" || c.ToString() == "WorkerW") return false;
      var i = new MI(); i.taille = Marshal.SizeOf(typeof(MI)); if (!GetMonitorInfoW(MonitorFromWindow(h, 2), ref i)) return false;
      return r.l <= i.ecran.l && r.t <= i.ecran.t && r.r >= i.ecran.r && r.b >= i.ecran.b;
    } catch { return false; }
  }

  // ---------------------------------------------------------------- une copie faite dans le jeu (/showlocation)
  // Windows compte les copies : quand le compte change avec le jeu devant, une ligne part aussitôt, avec son retard en ms
  [DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
  static bool Devant(string jeu) { try { uint p; GetWindowThreadProcessId(GetForegroundWindow(), out p); using (var x = Process.GetProcessById((int)p)) return string.Equals(x.ProcessName, jeu, StringComparison.OrdinalIgnoreCase); } catch { return false; } }
  public static void Copies(string jeu) {
    var t = new System.Threading.Thread(() => {
      uint n = GetClipboardSequenceNumber();
      while (true) {
        System.Threading.Thread.Sleep(200);
        uint m = GetClipboardSequenceNumber(); if (m == n) continue; n = m; if (!Devant(jeu)) continue;
        var vu = Environment.TickCount; System.Threading.Thread.Sleep(80); n = GetClipboardSequenceNumber(); // le jeu vide puis remplit : on attend qu'il ait fini
        lock (Console.Out) { Console.Out.WriteLine("{\"presse\":" + (Environment.TickCount - vu + 100) + "}"); Console.Out.Flush(); }
      }
    });
    t.IsBackground = true; t.Start();
  }

  // ---------------------------------------------------------------- processus surveillés
  public static string Procs(string[] watch) {
    var o = new StringBuilder("[");
    bool first = true;
    foreach (var p in Process.GetProcesses()) {
      try {
        foreach (var w in watch) {
          if (!string.Equals(p.ProcessName, w, StringComparison.OrdinalIgnoreCase)) continue;
          if (!first) o.Append(','); first = false;
          o.Append("{\"n\":\"").Append(Esc(p.ProcessName)).Append("\",\"pid\":").Append(p.Id)
           .Append(",\"mem\":").Append(p.WorkingSet64 / 1048576).Append('}');
        }
      } catch { }
      p.Dispose();
    }
    return o.Append(']').ToString();
  }
}
'@

# Sortie en UTF-8 (Helm lit de l'UTF-8) : sinon « Châssis » arrive en « Ch?ssis »
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
# Autre nom que $Watch : PowerShell ne distingue pas les majuscules, et $Watch est un texte (la liste y redevenait une seule chaîne)
$noms = $Watch.Split('|')
$stdin = New-Object System.IO.StreamReader([Console]::OpenStandardInput())
$pending = $stdin.ReadLineAsync()
$tick = 0
[HelmSys]::Copies($Jeu)
while ($true) {
  if ($pending.IsCompleted) {
    if ($null -eq $pending.Result) { break } # Helm fermé
    # Helm peut changer le rythme (une ligne = nouvel intervalle en ms, plus lent quand le jeu tourne) et la liste
    # des programmes surveillés (« W nom|nom|… »)
    $n = 0; $l = $pending.Result.Trim()
    if ([int]::TryParse($l, [ref]$n) -and $n -ge 250 -and $n -le 10000) { $IntervalMs = $n }
    $pending = $stdin.ReadLineAsync()
  }
  $hw = [HelmSys]::Hwinfo()
  if (-not $hw) { $hw = [HelmSys]::Mahm() }
  if (-not $hw) { $hw = '{"src":null,"r":[]}' }
  $line = '{"gpu":' + [HelmSys]::Gpu() + ',"fs":' + [HelmSys]::Fs() + ',"plein":' + [HelmSys]::Plein($Moi).ToString().ToLower() + ',"hw":' + $hw
  if ($tick % 3 -eq 0) { $line += ',"proc":' + [HelmSys]::Procs($noms) }
  [Console]::Out.WriteLine($line + '}')
  [Console]::Out.Flush()
  $tick++
  Start-Sleep -Milliseconds $IntervalMs
}
