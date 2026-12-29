# Envoi de touches pour Helm (SendInput, codes de balayage : comme un vrai clavier).
# Une commande JSON par ligne sur l'entrée standard, une réponse JSON par ligne en sortie.
# Helm n'envoie une commande QUE quand le joueur touche un bouton de l'écran.
#   {"id":1,"op":"combo","keys":[[vk,ext],...],"hold":40}            raccourci (modificateurs puis touche)
#   {"id":2,"op":"text","open":[[vk,ext]],"text":"/wave1","submit":true,"game":true,"openDelay":140,"charDelay":14}
#   {"id":3,"op":"latch","on":true,"keys":[[vk,ext]]}                  frein a main : touche gardee enfoncee jusqu'a "on":false
#   {"id":4,"op":"souris","x":1720,"y":700}                            remet la souris a sa place (reglage display.souris)
#   {"id":5,"op":"guette","keys":[[vk,ext]],"chat":13}                 previent quand le joueur appuie sur cette touche ; [] : plus rien
# Frein a main : la touche est aussi relachee si le jeu quitte le premier plan, si elle est relachee au clavier,
# avant une ligne de chat, et quand Helm se ferme ou plante (fin de l'entree standard).
# Relachee pendant que le jeu n'etait plus devant : il ne l'a pas vue et resterait freine. Le relachement est renvoye
# une fois, des qu'il revient au premier plan (jamais un appui).
# Chaque changement est annonce sur la sortie : {"ev":"latch","on":false,"why":"jeu"}
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Threading;
using System.Diagnostics;
using System.Runtime.InteropServices;

public static class HelmKeys {
  [StructLayout(LayoutKind.Sequential)] public struct KEYBDINPUT { public ushort wVk; public ushort wScan; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
  [StructLayout(LayoutKind.Sequential)] public struct MOUSEINPUT { public int dx; public int dy; public uint mouseData; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
  [StructLayout(LayoutKind.Explicit)] public struct UNION { [FieldOffset(0)] public MOUSEINPUT mi; [FieldOffset(0)] public KEYBDINPUT ki; }
  [StructLayout(LayoutKind.Sequential)] public struct INPUT { public uint type; public UNION u; }
  [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint n, INPUT[] inputs, int size);
  [DllImport("user32.dll")] static extern uint MapVirtualKeyEx(uint code, uint mapType, IntPtr hkl);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern short VkKeyScanEx(char ch, IntPtr hkl);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern IntPtr GetKeyboardLayout(uint thread);

  const uint EXTENDED = 1, KEYUP = 2, UNICODE = 4, SCANCODE = 8;

  static IntPtr Layout() { uint pid; return GetKeyboardLayout(GetWindowThreadProcessId(GetForegroundWindow(), out pid)); }

  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool attach);
  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();

  // Remet la fenêtre du jeu au premier plan (seulement quand le joueur vient de toucher un bouton
  // qui écrit dans le chat). Windows n'autorise ce passage qu'en se rattachant un instant au
  // fil du premier plan actuel. Renvoie : "" (déjà devant), "ok", "absent" ou "refus".
  public static string FocusGame() {
    if (Foreground() == "StarCitizen") return "";
    Process game = null;
    foreach (var p in Process.GetProcessesByName("StarCitizen")) { if (p.MainWindowHandle != IntPtr.Zero) { game = p; break; } }
    if (game == null) return "absent";
    IntPtr h = game.MainWindowHandle;
    uint pid;
    uint fgThread = GetWindowThreadProcessId(GetForegroundWindow(), out pid), me = GetCurrentThreadId();
    bool att = fgThread != 0 && fgThread != me && AttachThreadInput(me, fgThread, true);
    try {
      if (IsIconic(h)) ShowWindow(h, 9); // SW_RESTORE
      BringWindowToTop(h);
      SetForegroundWindow(h);
    } finally { if (att) AttachThreadInput(me, fgThread, false); }
    for (int i = 0; i < 30; i++) { if (Foreground() == "StarCitizen") return "ok"; Thread.Sleep(20); }
    return "refus";
  }

  public static string Foreground() {
    try { uint pid; GetWindowThreadProcessId(GetForegroundWindow(), out pid); return Process.GetProcessById((int)pid).ProcessName; }
    catch { return ""; }
  }

  static void Raw(ushort vk, ushort scan, uint flags) {
    var i = new INPUT[1];
    i[0].type = 1; i[0].u.ki.wVk = vk; i[0].u.ki.wScan = scan; i[0].u.ki.dwFlags = flags;
    SendInput(1, i, Marshal.SizeOf(typeof(INPUT)));
  }

  public static void Key(int vk, bool ext, bool up) {
    // Touches multimédia (lecteur de musique) : envoyées par leur code VK, que Windows route vers le lecteur
    if (vk >= 0xA6 && vk <= 0xB7) { Raw((ushort)vk, 0, (ext ? EXTENDED : 0) | (up ? KEYUP : 0)); return; }
    ushort sc = (ushort)MapVirtualKeyEx((uint)vk, 0, Layout());
    if (sc != 0) Raw((ushort)vk, sc, SCANCODE | (ext ? EXTENDED : 0) | (up ? KEYUP : 0));
    else Raw((ushort)vk, 0, (ext ? EXTENDED : 0) | (up ? KEYUP : 0));
  }

  // Frein a main : touche(s) gardee(s) enfoncee(s) entre deux appuis du joueur
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int vk);
  static readonly object LK = new object();
  static int[] lvk; static bool[] lext; static bool lOn; static int lGen; static uint lPid;

  static void Say(bool on, string why) {
    try { Console.Out.WriteLine("{\"ev\":\"latch\",\"on\":" + (on ? "true" : "false") + ",\"why\":\"" + why + "\"}"); Console.Out.Flush(); } catch { }
  }

  public static void LatchOn(int[] vk, bool[] ext) {
    int gen;
    lock (LK) {
      if (lOn) return;
      lvk = vk; lext = ext; GetWindowThreadProcessId(GetForegroundWindow(), out lPid);
      for (int i = 0; i < vk.Length; i++) { Key(vk[i], ext[i], false); Thread.Sleep(8); }
      lOn = true; gen = ++lGen;
    }
    Say(true, "appui");
    var t = new Thread(delegate () { Watch(gen); }); t.IsBackground = true; t.Start();
  }

  public static bool LatchOff(string why) {
    lock (LK) {
      if (!lOn) return false;
      lOn = false;
      for (int i = lvk.Length - 1; i >= 0; i--) Key(lvk[i], lext[i], true);
    }
    if (why != "chat") Say(false, why); // pour une ligne de chat, Reserre dit la suite
    if (why == "jeu") { int[] vk = lvk; bool[] ext = lext; uint pid = lPid; int gen = lGen; var t = new Thread(delegate () { Rendre(vk, ext, pid, gen); }); t.IsBackground = true; t.Start(); }
    return true;
  }

  // La ligne de chat est partie : le frein lache pour l'ecrire est resserre, si le jeu est encore devant
  public static void Reserre() {
    if (Foreground() == "StarCitizen") LatchOn(lvk, lext); else Say(false, "chat");
  }

  // Le jeu revient devant : la touche est deja haute pour Windows, mais pas pour lui. On lui redit qu'elle est relachee.
  static void Rendre(int[] vk, bool[] ext, uint jeu, int gen) {
    for (int n = 0; n < 45000; n++) { // une heure au plus
      Thread.Sleep(80);
      lock (LK) { if (lOn || gen != lGen) return; }
      uint pid; GetWindowThreadProcessId(GetForegroundWindow(), out pid);
      if (pid != jeu) continue;
      Thread.Sleep(150);
      lock (LK) {
        if (lOn || gen != lGen) return;
        GetWindowThreadProcessId(GetForegroundWindow(), out pid); if (pid != jeu) continue;
        if ((GetAsyncKeyState(vk[vk.Length - 1]) & 0x8000) == 0) for (int i = vk.Length - 1; i >= 0; i--) Key(vk[i], ext[i], true); // tenue au clavier : on n'y touche pas
      }
      try { Console.Out.WriteLine("{\"ev\":\"rendu\"}"); Console.Out.Flush(); } catch { }
      return;
    }
  }

  static void Watch(int gen) {
    int lost = 0;
    Thread.Sleep(150);
    while (true) {
      string why = null;
      lock (LK) {
        if (!lOn || gen != lGen) return;
        uint pid; GetWindowThreadProcessId(GetForegroundWindow(), out pid);
        lost = pid == lPid ? 0 : lost + 1;
        if ((GetAsyncKeyState(lvk[lvk.Length - 1]) & 0x8000) == 0) why = "touche";
        else if (lost >= 3) why = "jeu";
      }
      if (why != null) { LatchOff(why); return; }
      Thread.Sleep(80);
    }
  }

  // Remettre la souris ou elle etait avant l'appui sur Helm. Jeu devant seulement ; rien ne lui est envoye.
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
  public static bool Souris(int x, int y) {
    if (Foreground() != "StarCitizen") return false;
    IntPtr avant = SetThreadDpiAwarenessContext(new IntPtr(-4)); // vrais pixels, quel que soit le zoom des ecrans
    try { return SetCursorPos(x, y); } finally { SetThreadDpiAwarenessContext(avant); }
  }

  // Pendant une ligne de chat, le clavier du joueur est retenu : sinon une touche tapee a ce moment-la s'ecrirait dedans.
  // Un crochet clavier de Windows, pose juste le temps de la ligne, avec une duree limite. Rien n'est garde ni transmis.
  // A la fin, ce qu'il tient encore et ce qu'il a tape entre-temps repartent vers le jeu. Manches et souris : pas concernes.
  delegate IntPtr Crochet(int n, IntPtr w, ref KB k);
  [StructLayout(LayoutKind.Sequential)] struct KB { public uint vk, scan, flags, time; public IntPtr extra; }
  [StructLayout(LayoutKind.Sequential)] struct MSG { public IntPtr h; public uint m; public IntPtr w, l; public uint t; public int x, y; }
  [DllImport("user32.dll", SetLastError = true)] static extern IntPtr SetWindowsHookEx(int id, Crochet p, IntPtr mod, uint fil);
  [DllImport("user32.dll")] static extern bool UnhookWindowsHookEx(IntPtr h);
  [DllImport("user32.dll")] static extern IntPtr CallNextHookEx(IntPtr h, int n, IntPtr w, ref KB k);
  [DllImport("user32.dll")] static extern int GetMessage(out MSG m, IntPtr h, uint a, uint b);
  [DllImport("user32.dll")] static extern bool PostThreadMessage(uint fil, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern IntPtr SetTimer(IntPtr h, IntPtr id, uint ms, IntPtr p);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr GetModuleHandle(string n);
  class Touche { public uint vk, scan; public bool ext, haut; }
  static readonly object GK = new object();
  static System.Collections.Generic.List<Touche> tapees; static System.Collections.Generic.HashSet<uint> tenues, avant;
  static Thread gFil; static uint gId; static Crochet gProc; static bool gOn;
  public static int gSeule = 0; public static IntPtr gEssai = IntPtr.Zero; // essais : une seule touche, reconnue a sa marque

  static bool Etendue(uint vk) { return (vk >= 0x21 && vk <= 0x28) || vk == 0x2D || vk == 0x2E || vk == 0x5B || vk == 0x5C || vk == 0x6F || vk == 0xA3 || vk == 0xA5; }
  static bool Bas(int vk) { return (GetAsyncKeyState(vk) & 0x8000) != 0; }

  static IntPtr SurTouche(int n, IntPtr w, ref KB k) {
    if (n < 0) return CallNextHookEx(IntPtr.Zero, n, w, ref k);
    bool sienne = gSeule != 0 ? k.vk == gSeule && k.extra == gEssai : (k.flags & 0x10) == 0; // 0x10 : envoyee par un programme, Helm compris
    if (!sienne) return CallNextHookEx(IntPtr.Zero, n, w, ref k);
    bool haut = (k.flags & 0x80) != 0;
    lock (GK) {
      if (!gOn) return CallNextHookEx(IntPtr.Zero, n, w, ref k);
      if (!haut) { if (tenues.Add(k.vk)) tapees.Add(new Touche { vk = k.vk, scan = k.scan, ext = (k.flags & 1) != 0 }); return new IntPtr(1); }
      tenues.Remove(k.vk); if (avant.Remove(k.vk)) return CallNextHookEx(IntPtr.Zero, n, w, ref k); // tenue depuis avant : le jeu doit la voir relachee
      foreach (var t in tapees) if (t.vk == k.vk) t.haut = true;
      return new IntPtr(1);
    }
  }
  public static void Garde(int ms) {
    if (gOn) return;
    tapees = new System.Collections.Generic.List<Touche>(); tenues = new System.Collections.Generic.HashSet<uint>(); avant = new System.Collections.Generic.HashSet<uint>();
    if (gSeule == 0) for (int vk = 8; vk < 255; vk++) if ((vk < 0x10 || vk > 0x12) && Bas(vk)) { tenues.Add((uint)vk); avant.Add((uint)vk); }
    // Maj, Ctrl ou Alt tenus changeraient les lettres : releves le temps de la ligne
    foreach (uint vk in avant) if (vk >= 0xA0 && vk <= 0xA5) Key((int)vk, Etendue(vk), true);
    var pret = new ManualResetEvent(false); gOn = true;
    gFil = new Thread(delegate () {
      gId = GetCurrentThreadId(); gProc = SurTouche; MSG m;
      IntPtr h = SetWindowsHookEx(13, gProc, GetModuleHandle(null), 0); SetTimer(IntPtr.Zero, IntPtr.Zero, (uint)ms, IntPtr.Zero); pret.Set();
      try { while (GetMessage(out m, IntPtr.Zero, 0, 0) > 0) if (m.m == 0x113) break; } finally { Lache(); if (h != IntPtr.Zero) UnhookWindowsHookEx(h); }
    });
    gFil.IsBackground = true; gFil.Start(); pret.WaitOne(500);
  }
  // Ce qu'il tient encore est renfonce tant que le crochet est la : relache juste apres, le jeu le voit. Le reste est rejoue par Rends
  static void Lache() {
    lock (GK) {
      if (!gOn) return; gOn = false;
      // Relachee puis renfoncee : le chat a fait oublier au jeu les touches tenues, un simple rappel ne suffirait pas
      var encore = new System.Collections.Generic.List<uint>();
      foreach (uint vk in avant) if (Bas((int)vk) || vk >= 0xA0 && vk <= 0xA5) encore.Add(vk);
      foreach (uint vk in encore) Key((int)vk, Etendue(vk), true);
      if (encore.Count > 0) Thread.Sleep(20);
      foreach (uint vk in encore) Key((int)vk, Etendue(vk), false);
      foreach (var t in tapees) if (!t.haut) Raw((ushort)t.vk, (ushort)t.scan, SCANCODE | (t.ext ? EXTENDED : 0));
    }
  }
  public static int Rends() {
    if (gFil == null) return 0;
    Lache(); PostThreadMessage(gId, 0x12, IntPtr.Zero, IntPtr.Zero); gFil.Join(500); gFil = null; int n = 0;
    foreach (var t in tapees) if (t.haut) { uint e = t.ext ? EXTENDED : 0; Raw((ushort)t.vk, (ushort)t.scan, SCANCODE | e); Thread.Sleep(30); Raw((ushort)t.vk, (ushort)t.scan, SCANCODE | KEYUP | e); n++; }
    return n;
  }

  // Une touche du joueur, regardee a pied (MA POSITION, Tab d'origine). Ni retenue ni changee : le jeu la recoit comme avant. Rien
  // d'autre n'est regarde, sauf celle du chat et Echap : chat ouvert, la touche y sert a autre chose et ne compte pas.
  // Un appui = une annonce {"ev":"touche"}, une seule tant qu'elle reste enfoncee. Rien n'est envoye d'ici.
  static volatile int pGen;
  static bool Enfoncee(int vk, bool ext) { return Bas(ext && vk == 0x11 ? 0xA3 : ext && vk == 0x12 ? 0xA5 : vk); }
  public static void Guette(int[] vk, bool[] ext, int chat) {
    int gen = ++pGen; if (vk == null || vk.Length == 0) return;
    var t = new Thread(delegate () {
      bool tenue = true, entree = true, jeu = false; IntPtr vu = IntPtr.Zero; int ouvert = 0;
      while (gen == pGen) {
        Thread.Sleep(30);
        IntPtr h = GetForegroundWindow(); if (h != vu) { vu = h; jeu = Foreground() == "StarCitizen"; }
        if (!jeu || gOn) { tenue = entree = true; if (gOn) ouvert = 0; continue; } // Helm ecrit sa ligne : ses touches a lui
        bool e = Bas(chat); if (e && !entree) ouvert = ouvert != 0 ? 0 : Environment.TickCount | 1; entree = e;
        if (ouvert != 0 && (Bas(0x1B) || Environment.TickCount - ouvert > 60000)) ouvert = 0;
        bool b = true; for (int i = 0; i < vk.Length; i++) b = b && Enfoncee(vk[i], ext[i]);
        if (b && !tenue && ouvert == 0 && !(vk.Length == 1 && (Bas(0x12) || Bas(0x5B)))) try { Console.Out.WriteLine("{\"ev\":\"touche\"}"); Console.Out.Flush(); } catch { }
        tenue = b;
      }
    });
    t.IsBackground = true; t.Start();
  }

  public static void Tap(int vk, bool ext, int hold) { Key(vk, ext, false); Thread.Sleep(hold); Key(vk, ext, true); }

  // Un caractère selon la disposition du clavier (AZERTY compris) ; sinon en Unicode
  public static void Char(char c, int delay) {
    short r = VkKeyScanEx(c, Layout());
    if (r == -1) { Raw(0, c, UNICODE); Thread.Sleep(delay); Raw(0, c, UNICODE | KEYUP); Thread.Sleep(delay); return; }
    int vk = r & 0xff, sh = (r >> 8) & 0xff;
    if ((sh & 2) != 0) Key(0x11, false, false);
    if ((sh & 4) != 0) Key(0x12, false, false);
    if ((sh & 1) != 0) Key(0x10, false, false);
    Key(vk, false, false); Thread.Sleep(delay); Key(vk, false, true);
    if ((sh & 1) != 0) Key(0x10, false, true);
    if ((sh & 4) != 0) Key(0x12, false, true);
    if ((sh & 2) != 0) Key(0x11, false, true);
    Thread.Sleep(delay);
  }
}
'@

# Liste de touches [[vk, ext], ...]. ConvertFrom-Json de PowerShell 5.1 déplie une liste d'un seul
# élément ([[13,0]] devient [13,0]) : on la remet en forme.
function Get-Combo($v) {
  if ($null -eq $v) { return ,@() }
  $a = @($v)
  if ($a.Count -gt 0 -and -not ($a[0] -is [array])) { return ,(,$a) }
  return ,$a
}

function Reply($id, $ok, $msg) {
  $o = @{ id = $id; ok = $ok }
  if ($msg) { $o.msg = $msg }
  [Console]::Out.WriteLine(($o | ConvertTo-Json -Compress))
  [Console]::Out.Flush()
}

# Le jeu devant avant toute touche pour lui. Sinon rien ne part (elle irait dans un autre programme) et Helm dit pourquoi
function Test-Devant($id) {
  $f = [HelmKeys]::FocusGame()
  if ($f -eq 'absent') { Reply $id $false 'nogame'; return $false }
  if ($f -eq 'ok') { Start-Sleep -Milliseconds 250 } # il reprend la main avant de recevoir quoi que ce soit
  $fg = [HelmKeys]::Foreground()
  if ($fg -ne 'StarCitizen') { Reply $id $false "fg:$fg"; return $false }
  return $true
}

# Helm écrit et lit en UTF-8 ; la console cachée est en page 850 (« joué » arrivait en « jou├® » dans le chat)
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
$stdin = New-Object System.IO.StreamReader([Console]::OpenStandardInput(), (New-Object System.Text.UTF8Encoding $false))
[Console]::Out.WriteLine('{"ready":true}'); [Console]::Out.Flush()
try {
while ($null -ne ($line = $stdin.ReadLine())) {
  try { $c = $line | ConvertFrom-Json } catch { continue }
  try {
    switch ($c.op) {
      'combo' {
        if ($c.game -and -not (Test-Devant $c.id)) { break }
        $keys = Get-Combo $c.keys
        $hold = if ($c.hold) { [int]$c.hold } else { 40 }
        $rang = 0
        foreach ($k in $keys) { $rang++; if ($c.avance -and $rang -eq $keys.Count) { Start-Sleep -Milliseconds ([int]$c.avance) }; [HelmKeys]::Key([int]$k[0], [bool]$k[1], $false); Start-Sleep -Milliseconds 8 }
        Start-Sleep -Milliseconds $hold
        for ($i = $keys.Count - 1; $i -ge 0; $i--) { [HelmKeys]::Key([int]$keys[$i][0], [bool]$keys[$i][1], $true); Start-Sleep -Milliseconds 8 }
        Reply $c.id $true $null
      }
      'souris' { Reply $c.id ([HelmKeys]::Souris([int]$c.x, [int]$c.y)) $null }
      'guette' {
        $keys = Get-Combo $c.keys
        [int[]]$gvk = @($keys | ForEach-Object { [int]$_[0] }); [bool[]]$gext = @($keys | ForEach-Object { [bool]$_[1] })
        [HelmKeys]::Guette($gvk, $gext, [int]$c.chat)
        Reply $c.id $true $null
      }
      'latch' {
        $keys = Get-Combo $c.keys
        if (-not $c.on) {
          # Pas (ou plus) serre de ce cote : on relache quand meme la touche, sans effet si elle est deja haute
          if (-not [HelmKeys]::LatchOff('appui')) { for ($i = $keys.Count - 1; $i -ge 0; $i--) { [HelmKeys]::Key([int]$keys[$i][0], [bool]$keys[$i][1], $true) } }
          Reply $c.id $true $null; break
        }
        if (-not (Test-Devant $c.id)) { break }
        $vk = New-Object 'int[]' $keys.Count; $ext = New-Object 'bool[]' $keys.Count
        for ($i = 0; $i -lt $keys.Count; $i++) { $vk[$i] = [int]$keys[$i][0]; $ext[$i] = [bool]$keys[$i][1] }
        [HelmKeys]::LatchOn($vk, $ext)
        Reply $c.id $true $null
      }
      'text' {
        if ($c.game -and -not (Test-Devant $c.id)) { break }
        $frein = [HelmKeys]::LatchOff('chat')
        if ($frein) { Start-Sleep -Milliseconds 60 }
        if ($c.game) { [HelmKeys]::Garde([Math]::Min(8000, 1500 + 45 * ([string]$c.text).Length)) } # le clavier du joueur, jusqu'a la fin de la ligne
        try {
        $cd = if ($c.charDelay) { [int]$c.charDelay } else { 14 }
        $show = Get-Combo $c.show
        if ($show.Count) { # chat masqué : on l'affiche d'abord
          foreach ($k in $show) { [HelmKeys]::Key([int]$k[0], [bool]$k[1], $false) }
          Start-Sleep -Milliseconds 40
          for ($i = $show.Count - 1; $i -ge 0; $i--) { [HelmKeys]::Key([int]$show[$i][0], [bool]$show[$i][1], $true) }
          Start-Sleep -Milliseconds 300
        }
        if ($c.open) {
          $o = Get-Combo $c.open
          foreach ($k in $o) { [HelmKeys]::Key([int]$k[0], [bool]$k[1], $false) }
          Start-Sleep -Milliseconds 30
          for ($i = $o.Count - 1; $i -ge 0; $i--) { [HelmKeys]::Key([int]$o[$i][0], [bool]$o[$i][1], $true) }
          Start-Sleep -Milliseconds ([int]$c.openDelay)
        }
        # Changer de canal (global / groupe) : Tab dans le chat ouvert
        for ($ti = 0; $ti -lt [int]$c.tabs; $ti++) { [HelmKeys]::Tap(0x09, $false, 30); Start-Sleep -Milliseconds 90 }
        foreach ($ch in ([string]$c.text).ToCharArray()) { [HelmKeys]::Char($ch, $cd) }
        if ($c.submit) { Start-Sleep -Milliseconds 30; [HelmKeys]::Tap(0x0D, $false, 30) }
        if ($show.Count) { # puis on le recache, comme il était
          Start-Sleep -Milliseconds 300
          foreach ($k in $show) { [HelmKeys]::Key([int]$k[0], [bool]$k[1], $false) }
          Start-Sleep -Milliseconds 40
          for ($i = $show.Count - 1; $i -ge 0; $i--) { [HelmKeys]::Key([int]$show[$i][0], [bool]$show[$i][1], $true) }
        }
        if ($c.game) { Start-Sleep -Milliseconds 100 } # le temps que le chat se referme
        } finally { [void][HelmKeys]::Rends(); if ($frein) { Start-Sleep -Milliseconds 60; [HelmKeys]::Reserre() } }
        Reply $c.id $true $null
      }
      default { Reply $c.id $false 'op inconnue' }
    }
  } catch { Reply $c.id $false $_.Exception.Message }
}
} finally { [void][HelmKeys]::LatchOff('fin') }
