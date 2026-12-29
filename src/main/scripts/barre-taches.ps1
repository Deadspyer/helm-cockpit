# Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
# Cache la barre des tâches de Windows sur l'écran de Helm, et sur lui seul (services/barre.js).
# Windows la cache de lui-même devant une fenêtre plein écran, mais seulement si cette fenêtre a la main. Helm ne la prend
# jamais (le jeu la garde) : une fois remontée, la barre resterait devant.
# Ne touche qu'aux barres des écrans secondaires, jamais à celle de l'écran principal.
# Tout revient quand l'entrée se ferme (réglage coupé, Helm fermé) ou quand la fenêtre de Helm disparaît (plantage).
param([Parameter(Mandatory = $true)][long]$Fenetre)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Threading;
public static class BarreHelm {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr parent, IntPtr apres, string classe, string titre);
  [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h, int etat);
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, uint defaut);
  const int CACHER = 0, MONTRER = 8; // 8 : montrer sans donner la main
  static volatile bool fini;
  static void Dit(string ev) { Console.Out.WriteLine("{\"ev\":\"" + ev + "\"}"); Console.Out.Flush(); }
  public static void Garde(long fenetre) {
    IntPtr helm = (IntPtr)fenetre;
    Thread t = new Thread(delegate() { try { while (Console.In.ReadLine() != null) { } } catch { } fini = true; });
    t.IsBackground = true; t.Start();
    HashSet<IntPtr> cachees = new HashSet<IntPtr>();
    try {
      while (!fini && IsWindow(helm)) {
        IntPtr ecran = MonitorFromWindow(helm, 0), b = IntPtr.Zero; // 0 : hors de tout écran, rien à cacher
        bool la = ecran != IntPtr.Zero && IsWindowVisible(helm) && !IsIconic(helm);
        while ((b = FindWindowEx(IntPtr.Zero, b, "Shell_SecondaryTrayWnd", null)) != IntPtr.Zero) {
          if (la && MonitorFromWindow(b, 2) == ecran) {
            bool neuve = cachees.Add(b);
            if (IsWindowVisible(b)) { ShowWindowAsync(b, CACHER); Dit(neuve ? "cachee" : "recachee"); }
          } else if (cachees.Remove(b)) { ShowWindowAsync(b, MONTRER); Dit("rendue"); }
        }
        Thread.Sleep(150);
      }
    } finally {
      foreach (IntPtr b in cachees) if (IsWindow(b)) ShowWindowAsync(b, MONTRER);
      try { Dit("fin"); } catch { }
    }
  }
}
'@
[BarreHelm]::Garde($Fenetre)
