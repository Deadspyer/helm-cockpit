# Helm (c) 2026 Deadspyer. Tous droits reserves. Licence : LICENCE.txt
# Son d'UNE application (Spotify, ou Discord), et d'elle seule : capture par processus de Windows
# ("process loopback", Windows 10 2004 et suivants). Le jeu, le navigateur ou VLC n'y sont jamais.
# L'application continue de jouer normalement dans le casque : on ne deplace ni ne coupe rien.
# Sortie : PCM 16 bits, 48 kHz, stereo, en continu sur la sortie standard. Rien n'est ecrit sur le disque.
# Usage : app-audio.ps1 -Noms Spotify [-Rate 48000] [-Channels 2] [-Plein]   (attend l'application si elle est fermee)
# -Plein : la copie sort comme si l'application etait a 100 % dans le melangeur de Windows. Ce volume est lu en continu, jamais change.
param([string]$Noms, [int]$Rate = 48000, [int]$Channels = 2, [switch]$Plein)
$ErrorActionPreference = "Stop"
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class AppAudio {
  [StructLayout(LayoutKind.Sequential)] struct LoopbackParams { public int Type; public int Pid; public int Mode; }
  [StructLayout(LayoutKind.Sequential)] struct PropBlob { public ushort vt, r1, r2, r3; public int size; public IntPtr data; }
  [StructLayout(LayoutKind.Sequential, Pack = 2)] struct WaveFormat { public ushort tag, ch; public int rate, bytesSec; public ushort align, bits, extra; }

  [ComImport, Guid("41D949AB-9862-444A-80F6-C261334DA5EB"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IHandler { void ActivateCompleted(IOperation op); }
  [ComImport, Guid("72A22D78-CDE4-431D-B8CC-843A71199B6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IOperation { void GetActivateResult(out int hr, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("94EA2B94-E9CC-49E0-C0FF-EE64CA8F5B90"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IAgile { }
  [ComImport, Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IClient {
    [PreserveSig] int Initialize(int share, int flags, long dur, long period, IntPtr fmt, IntPtr guid);
    [PreserveSig] int GetBufferSize(out uint n);
    [PreserveSig] int GetStreamLatency(out long t);
    [PreserveSig] int GetCurrentPadding(out uint n);
    [PreserveSig] int IsFormatSupported(int share, IntPtr f, out IntPtr c);
    [PreserveSig] int GetMixFormat(out IntPtr f);
    [PreserveSig] int GetDevicePeriod(out long a, out long b);
    [PreserveSig] int Start();
    [PreserveSig] int Stop();
    [PreserveSig] int Reset();
    [PreserveSig] int SetEventHandle(IntPtr h);
    [PreserveSig] int GetService([In] ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object o);
  }
  [ComImport, Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface ICapture {
    [PreserveSig] int GetBuffer(out IntPtr data, out uint frames, out int flags, out ulong pos, out ulong qpc);
    [PreserveSig] int ReleaseBuffer(uint frames);
    [PreserveSig] int GetNextPacketSize(out uint n);
  }
  class Handler : IHandler, IAgile {
    public ManualResetEvent Fini = new ManualResetEvent(false);
    public int Hr; public object Client;
    public void ActivateCompleted(IOperation op) { try { op.GetActivateResult(out Hr, out Client); } catch (Exception e) { Hr = Marshal.GetHRForException(e); } Fini.Set(); }
  }
  [DllImport("Mmdevapi.dll", ExactSpelling = true, PreserveSig = false)]
  static extern void ActivateAudioInterfaceAsync([MarshalAs(UnmanagedType.LPWStr)] string path, [In] ref Guid iid, IntPtr prms, IHandler h, out IOperation op);

  static void Check(int hr, string quoi) { if (hr < 0) throw new Exception(quoi + " : 0x" + hr.ToString("X8")); }

  // ------------------------------------------------------------------ volume de l'application dans Windows (lu, jamais change)
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class EnumeratorCo { }
  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IEnumerator { [PreserveSig] int EnumAudioEndpoints(int flow, int mask, out ICollection c); }
  [ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface ICollection { [PreserveSig] int GetCount(out uint n); [PreserveSig] int Item(uint i, out IDevice d); }
  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IDevice { [PreserveSig] int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IManager {
    [PreserveSig] int GetAudioSessionControl(IntPtr g, int f, out IntPtr c);
    [PreserveSig] int GetSimpleAudioVolume(IntPtr g, int f, out IntPtr v);
    [PreserveSig] int GetSessionEnumerator(out ISessions e);
  }
  [ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface ISessions { [PreserveSig] int GetCount(out int n); [PreserveSig] int GetSession(int i, out ISession s); }
  [ComImport, Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface ISession {
    [PreserveSig] int GetState(out int state);
    [PreserveSig] int GetDisplayName(out IntPtr s);
    [PreserveSig] int SetDisplayName(IntPtr s, IntPtr g);
    [PreserveSig] int GetIconPath(out IntPtr s);
    [PreserveSig] int SetIconPath(IntPtr s, IntPtr g);
    [PreserveSig] int GetGroupingParam(out Guid g);
    [PreserveSig] int SetGroupingParam(IntPtr p, IntPtr g);
    [PreserveSig] int RegisterAudioSessionNotification(IntPtr n);
    [PreserveSig] int UnregisterAudioSessionNotification(IntPtr n);
    [PreserveSig] int GetSessionIdentifier(out IntPtr s);
    [PreserveSig] int GetSessionInstanceIdentifier(out IntPtr s);
    [PreserveSig] int GetProcessId(out uint pid);
  }
  [ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IVolume { [PreserveSig] int SetMasterVolume(float v, IntPtr g); [PreserveSig] int GetMasterVolume(out float v); }

  public class Volume {
    [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(int acces, bool herite, uint pid);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageNameW(IntPtr h, int f, StringBuilder s, ref int n);
    readonly string[] noms; readonly List<ISession> sons = new List<ISession>();
    int cherche = Environment.TickCount - 60000; volatile bool fini;
    public volatile float Vu = -1; // 0 a 1 ; -1 : pas encore lu
    public Volume(string[] n) { noms = n; }
    bool Bon(uint pid) {
      IntPtr h = OpenProcess(0x1000, false, pid); if (h == IntPtr.Zero) return false;
      try { var s = new StringBuilder(1024); int n = 1024; return QueryFullProcessImageNameW(h, 0, s, ref n) && Array.Exists(noms, x => string.Equals(x, Path.GetFileNameWithoutExtension(s.ToString()), StringComparison.OrdinalIgnoreCase)); }
      finally { CloseHandle(h); }
    }
    void Chercher() {
      foreach (var s in sons) Marshal.ReleaseComObject(s);
      sons.Clear();
      var en = (IEnumerator)new EnumeratorCo(); ICollection col; uint nb = 0; var iid = typeof(IManager).GUID;
      if (en.EnumAudioEndpoints(0, 1, out col) == 0) {
        col.GetCount(out nb);
        for (uint i = 0; i < nb; i++) {
          IDevice d; if (col.Item(i, out d) != 0) continue;
          object o; ISessions l; int c;
          if (d.Activate(ref iid, 23, IntPtr.Zero, out o) == 0) {
            if (((IManager)o).GetSessionEnumerator(out l) == 0) {
              l.GetCount(out c);
              for (int k = 0; k < c; k++) { ISession s; uint pid; if (l.GetSession(k, out s) != 0) continue; if (s.GetProcessId(out pid) >= 0 && Bon(pid)) sons.Add(s); else Marshal.ReleaseComObject(s); }
              Marshal.ReleaseComObject(l);
            }
            Marshal.ReleaseComObject(o);
          }
          Marshal.ReleaseComObject(d);
        }
        Marshal.ReleaseComObject(col);
      }
      Marshal.ReleaseComObject(en);
    }
    // Le son en train de jouer fait foi ; plusieurs a la fois : le plus fort, pour ne jamais relever trop
    float Niveau() {
      float joue = -1, autre = -1;
      foreach (var s in sons) { int e; float v; if (s.GetState(out e) != 0 || e == 2 || ((IVolume)s).GetMasterVolume(out v) != 0) continue; if (e == 1) joue = Math.Max(joue, v); else autre = Math.Max(autre, v); }
      return joue >= 0 ? joue : autre;
    }
    public float Lire() {
      float v = Niveau(); int t = Environment.TickCount;
      if (t - cherche > (v < 0 ? 500 : 2000)) { cherche = t; Chercher(); v = Niveau(); } // un son ouvert entre-temps
      if (v >= 0) Vu = v;
      return Vu;
    }
    // Dans son propre fil : une lecture lente ne retarde jamais la capture
    public void Suivre() {
      var t = new Thread(() => { while (!fini) { int repos = 15; try { Lire(); } catch { repos = 1000; } Thread.Sleep(repos); } });
      t.SetApartmentState(ApartmentState.MTA); t.IsBackground = true; t.Start();
    }
    public void Arreter() { fini = true; }
  }

  // Remet a plein volume une copie que Windows a deja baissee. Le volume lu et le son ne changent pas au meme instant : la musique
  // attend 40 ms, et le gain est le plus petit de ceux lus autour d'elle (40 ms avant, 40 ms apres). Un changement s'entend donc au
  // pire comme un creux tres court, jamais comme un eclat. Et une musique ne depasse jamais 1 : au-dela, c'est le gain qui est de trop.
  public class Releve {
    const float MAX = 100; // 1 % : plus bas, il ne reste rien a relever
    readonly List<float> vus = new List<float>(); readonly List<int> durees = new List<int>(); int total;
    float cible, g; float[] file; int ici;
    public float Gain { get { return g; } }
    // x : n echantillons par voie, entrelaces ; vol : 0 a 1, ou -1 tant qu'il n'est pas lu (rien ne sort)
    public void Appliquer(float[] x, int n, int ch, int rate, float vol) {
      if (n <= 0) return;
      if (file == null) file = new float[rate * 40 / 1000 * ch];
      if (vol >= .004f) cible = Math.Min(MAX, 1 / vol);
      vus.Add(cible); durees.Add(n); total += n;
      while (vus.Count > 1 && total - durees[0] >= rate * 80 / 1000) { total -= durees[0]; vus.RemoveAt(0); durees.RemoveAt(0); }
      float but = cible, haut = 0; foreach (float v in vus) if (v < but && v > 0) but = v;
      for (int i = 0; i < n * ch; i++) { float y = file[ici]; file[ici] = x[i]; x[i] = y; if (++ici == file.Length) ici = 0; if (Math.Abs(y) > haut) haut = Math.Abs(y); }
      if (haut * but > 1) but = 1 / haut;
      if (haut * g > 1) g = 1 / haut;
      float pas = (but - g) / n;
      for (int i = 0; i < n; i++) { g += pas; for (int c = 0; c < ch; c++) x[i * ch + c] *= g; }
      g = but;
    }
  }
  // Les objets audio de Windows ne passent pas d'un fil STA (PowerShell) a un autre : tout se fait dans un fil MTA
  public static void Run(int pid, int rate, int ch, Stream sortie, int maxMs, string[] plein) {
    Exception ex = null;
    var t = new Thread(() => { try { Capte(pid, rate, ch, sortie, maxMs, plein); } catch (Exception e) { ex = e; } });
    t.SetApartmentState(ApartmentState.MTA); t.IsBackground = true; t.Priority = ThreadPriority.AboveNormal; t.Start(); t.Join();
    if (ex != null) throw new Exception(ex.Message);
  }
  static IClient Ouvre(int pid) {
    var p = new LoopbackParams { Type = 1, Pid = pid, Mode = 0 }; // capture par processus, avec ses sous-processus
    IntPtr pp = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(LoopbackParams)));
    Marshal.StructureToPtr(p, pp, false);
    var b = new PropBlob { vt = 65, size = Marshal.SizeOf(typeof(LoopbackParams)), data = pp }; // VT_BLOB
    IntPtr pb = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(PropBlob)));
    Marshal.StructureToPtr(b, pb, false);
    var h = new Handler();
    Guid iid = typeof(IClient).GUID;
    IOperation op;
    ActivateAudioInterfaceAsync("VAD\\Process_Loopback", ref iid, pb, h, out op);
    if (!h.Fini.WaitOne(5000)) throw new Exception("Windows ne repond pas");
    Check(h.Hr, "Capture refusee");
    return (IClient)h.Client;
  }
  // Partage, boucle + evenement + conversion automatique du format. tag 1 : entiers, 3 : virgule flottante
  static int Regle(IClient c, int rate, int ch, int tag, int octets) {
    var f = new WaveFormat { tag = (ushort)tag, ch = (ushort)ch, rate = rate, bits = (ushort)(octets * 8), align = (ushort)(ch * octets), bytesSec = rate * ch * octets, extra = 0 };
    IntPtr pf = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(WaveFormat)));
    try { Marshal.StructureToPtr(f, pf, false); return c.Initialize(0, 0x00020000 | 0x00040000 | unchecked((int)0x80000000) | 0x08000000, 0, 0, pf, IntPtr.Zero); }
    finally { Marshal.FreeHGlobal(pf); }
  }
  static void Capte(int pid, int rate, int ch, Stream sortie, int maxMs, string[] plein) {
    // A relever : pris en virgule flottante, pour qu'une musique a 6 % garde toute sa finesse. Refuse par Windows : en 16 bits
    var c = Ouvre(pid); bool fin = plein != null && Regle(c, rate, ch, 3, 4) >= 0;
    if (!fin) { if (plein != null) c = Ouvre(pid); Check(Regle(c, rate, ch, 1, 2), "Initialisation"); }
    var ev = new AutoResetEvent(false);
    Check(c.SetEventHandle(ev.SafeWaitHandle.DangerousGetHandle()), "Evenement");
    Guid ic = typeof(ICapture).GUID; object o;
    Check(c.GetService(ref ic, out o), "Service");
    var cap = (ICapture)o;
    Check(c.Start(), "Demarrage");
    var buf = new byte[rate * ch * 2]; float[] x = null; short[] s = null;
    int t0 = Environment.TickCount, vu = t0, minute = t0, trous = -1, sansVolume = 0; // le premier paquet compte toujours pour un trou
    var app = System.Diagnostics.Process.GetProcessById(pid);
    Volume vol = plein != null ? new Volume(plein) : null; var releve = new Releve();
    if (vol != null) vol.Suivre();
    try {
      while (maxMs <= 0 || Environment.TickCount - t0 < maxMs) {
        if (Environment.TickCount - vu > 1000) { vu = Environment.TickCount; if (app.HasExited) break; }
        if (Environment.TickCount - minute > 60000) { minute = Environment.TickCount; if (trous > 0) Console.Error.WriteLine("capture : " + trous + " trous en une minute"); trous = Math.Min(trous, 0); }
        ev.WaitOne(200);
        uint n;
        while (cap.GetNextPacketSize(out n) >= 0 && n > 0) {
          IntPtr d; uint k; int fl; ulong a, q;
          if (cap.GetBuffer(out d, out k, out fl, out a, out q) < 0) break;
          int len = (int)k * ch * 2;
          if (len > buf.Length) buf = new byte[len];
          if ((fl & 1) != 0) trous++;
          if (vol == null) { if ((fl & 2) != 0) Array.Clear(buf, 0, len); else Marshal.Copy(d, buf, 0, len); cap.ReleaseBuffer(k); }
          else {
            int m = len / 2; if (x == null || x.Length < m) { x = new float[m]; s = new short[m]; }
            if ((fl & 2) != 0) Array.Clear(x, 0, m); else if (fin) Marshal.Copy(d, x, 0, m); else { Marshal.Copy(d, s, 0, m); for (int i = 0; i < m; i++) x[i] = s[i] / 32768f; }
            cap.ReleaseBuffer(k);
            float v = vol.Vu;
            if (v < 0 && (fl & 2) == 0 && sansVolume >= 0 && (sansVolume += (int)k) > rate * 3) { sansVolume = -1; Console.Error.WriteLine("volume illisible : la copie part telle quelle"); }
            releve.Appliquer(x, (int)k, ch, rate, v < 0 && sansVolume < 0 ? 1 : v);
            for (int i = 0; i < m; i++) { float y = x[i] * 32768f; s[i] = y > 32767f ? (short)32767 : y < -32768f ? (short)-32768 : (short)y; }
            Buffer.BlockCopy(s, 0, buf, 0, len);
          }
          sortie.Write(buf, 0, len);
        }
        sortie.Flush();
      }
    } catch (IOException) { Environment.Exit(0); } // Helm s'est arrete
    finally { if (vol != null) vol.Arreter(); }
    c.Stop();
  }
}
'@
# Processus de depart de l'application : celui dont le parent n'est pas l'application elle-meme
function Find-Root([string[]]$n) {
  foreach ($x in $n) {
    $l = @(Get-CimInstance Win32_Process -Filter "Name='$x.exe'" -Property ProcessId, ParentProcessId)
    if ($l.Count) { $ids = $l.ProcessId; $r = $l | Where-Object { $ids -notcontains $_.ParentProcessId } | Select-Object -First 1; if ($r) { return [int]$r.ProcessId } }
  }
  return 0
}
if ($Noms) {
  $liste = $Noms.Split(",") | Where-Object { $_ -match '^[\w-]+$' }
  $out = [Console]::OpenStandardOutput()
  $attente = $false
  while ($true) {
    $id = Find-Root $liste
    if (-not $id) { if (-not $attente) { [Console]::Error.WriteLine("ATTENTE"); $attente = $true }; Start-Sleep -Seconds 4; continue }
    $attente = $false
    try { [AppAudio]::Run($id, $Rate, $Channels, $out, 0, $(if ($Plein) { [string[]]$liste } else { $null })) } catch { [Console]::Error.WriteLine($_.Exception.Message); Start-Sleep -Seconds 4 }
  }
}
