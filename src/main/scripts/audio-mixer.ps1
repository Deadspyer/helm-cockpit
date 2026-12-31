# Mélangeur de volume Windows pour Helm (lancé une fois, reste ouvert, piloté par lignes de texte).
#   list                 → JSON : applications qui ont un son ouvert, son du PC (« pc ») et micro par défaut
#                          vol : le volume voulu ; reel : celui du moment, quand Helm a baissé ce programme
#   set <nom> <0-100>    → volume de toutes les sessions de ce programme, et fin de la baisse en cours (#pc : le son du PC)
#   base <nom> <0-100>   → pareil, mais la baisse en cours reste : il descend d'autant, et retrouvera ce nouveau volume
#   mute <nom> <0|1>
#   mic <0-100>          → volume du micro par défaut ;  micmute <0|1>
#   baisse <nom> <0-100> <0|1 : relire les sons ouverts> → ce programme passe à ce pourcentage de SON volume ;  rends → il le retrouve exactement
#                          (rendu aussi si Helm se ferme ou plante, et laissé tel quel s'il a été changé à la main entre-temps)
#   lecteur <pause|play|next|prev|toggle> → la musique, par les commandes de lecture de Windows, celles de ses touches multimédia
#                          etat : ce qu'elle faisait avant (joue, pause, rien) ; fait : l'ordre est parti. Aucun titre n'est lu.
# Seuls les volumes et la lecture de Windows sont touchés. Rien d'autre.
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

namespace HelmAudio {
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCo { }

  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDeviceEnumerator {
    [PreserveSig] int EnumAudioEndpoints(int dataFlow, int stateMask, out IMMDeviceCollection devices);
    [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice device);
  }
  [ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDeviceCollection {
    [PreserveSig] int GetCount(out uint count);
    [PreserveSig] int Item(uint index, out IMMDevice device);
  }
  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDevice {
    [PreserveSig] int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object iface);
  }
  [ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioSessionManager2 {
    [PreserveSig] int GetAudioSessionControl(IntPtr groupingParam, int flags, out IntPtr ctl);
    [PreserveSig] int GetSimpleAudioVolume(IntPtr groupingParam, int flags, out IntPtr vol);
    [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator e);
  }
  [ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioSessionEnumerator {
    [PreserveSig] int GetCount(out int count);
    [PreserveSig] int GetSession(int index, out IAudioSessionControl2 session);
  }
  [ComImport, Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioSessionControl2 {
    [PreserveSig] int GetState(out int state);
    [PreserveSig] int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string name);
    [PreserveSig] int SetDisplayName(string v, ref Guid ctx);
    [PreserveSig] int GetIconPath([MarshalAs(UnmanagedType.LPWStr)] out string p);
    [PreserveSig] int SetIconPath(string v, ref Guid ctx);
    [PreserveSig] int GetGroupingParam(out Guid g);
    [PreserveSig] int SetGroupingParam(ref Guid g, ref Guid ctx);
    [PreserveSig] int RegisterAudioSessionNotification(IntPtr n);
    [PreserveSig] int UnregisterAudioSessionNotification(IntPtr n);
    [PreserveSig] int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
    [PreserveSig] int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
    [PreserveSig] int GetProcessId(out uint pid);
    [PreserveSig] int IsSystemSoundsSession();
    [PreserveSig] int SetDuckingPreference(bool optOut);
  }
  [ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface ISimpleAudioVolume {
    [PreserveSig] int SetMasterVolume(float level, ref Guid ctx);
    [PreserveSig] int GetMasterVolume(out float level);
    [PreserveSig] int SetMute(bool mute, ref Guid ctx);
    [PreserveSig] int GetMute(out bool mute);
  }
  [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioEndpointVolume {
    [PreserveSig] int RegisterControlChangeNotify(IntPtr n);
    [PreserveSig] int UnregisterControlChangeNotify(IntPtr n);
    [PreserveSig] int GetChannelCount(out uint c);
    [PreserveSig] int SetMasterVolumeLevel(float db, ref Guid ctx);
    [PreserveSig] int SetMasterVolumeLevelScalar(float level, ref Guid ctx);
    [PreserveSig] int GetMasterVolumeLevel(out float db);
    [PreserveSig] int GetMasterVolumeLevelScalar(out float level);
    [PreserveSig] int SetChannelVolumeLevel(uint ch, float db, ref Guid ctx);
    [PreserveSig] int SetChannelVolumeLevelScalar(uint ch, float level, ref Guid ctx);
    [PreserveSig] int GetChannelVolumeLevel(uint ch, out float db);
    [PreserveSig] int GetChannelVolumeLevelScalar(uint ch, out float level);
    [PreserveSig] int SetMute(bool mute, ref Guid ctx);
    [PreserveSig] int GetMute(out bool mute);
  }

  public static class Mixer {
    static Guid ctx = Guid.Empty;
    static IMMDeviceEnumerator En() { return (IMMDeviceEnumerator)new MMDeviceEnumeratorCo(); }

    // Toutes les sessions de toutes les sorties actives : (nom du programme, volume)
    static Dictionary<string, uint> pids = new Dictionary<string, uint>();
    static List<KeyValuePair<string, ISimpleAudioVolume>> Sessions() {
      var res = new List<KeyValuePair<string, ISimpleAudioVolume>>();
      IMMDeviceCollection col; En().EnumAudioEndpoints(0, 1, out col);
      uint n; col.GetCount(out n);
      var iid = typeof(IAudioSessionManager2).GUID;
      for (uint i = 0; i < n; i++) {
        IMMDevice dev; col.Item(i, out dev);
        object o; if (dev.Activate(ref iid, 23, IntPtr.Zero, out o) != 0) continue;
        var mgr = (IAudioSessionManager2)o;
        IAudioSessionEnumerator se; if (mgr.GetSessionEnumerator(out se) != 0) continue;
        int c; se.GetCount(out c);
        for (int k = 0; k < c; k++) {
          IAudioSessionControl2 s; se.GetSession(k, out s);
          int state; s.GetState(out state);
          if (state == 2) continue; // session expirée
          uint pid; s.GetProcessId(out pid);
          string name;
          if (s.IsSystemSoundsSession() == 0) name = "#system";
          else { try { name = Process.GetProcessById((int)pid).ProcessName; } catch { continue; } }
          pids[name] = pid;
          res.Add(new KeyValuePair<string, ISimpleAudioVolume>(name, (ISimpleAudioVolume)s));
        }
      }
      return res;
    }
    static IAudioEndpointVolume Mic() { return Appareil(1); }
    // Appareil par défaut de Windows. flux 0 : la sortie, 1 : le micro
    static IAudioEndpointVolume Appareil(int flux) {
      IMMDevice dev; if (En().GetDefaultAudioEndpoint(flux, 0, out dev) != 0) return null;
      var iid = typeof(IAudioEndpointVolume).GUID;
      object o; if (dev.Activate(ref iid, 23, IntPtr.Zero, out o) != 0) return null;
      return (IAudioEndpointVolume)o;
    }
    static Dictionary<string, string> labels = new Dictionary<string, string>();
    static string Label(string name, uint pid) {
      string l; if (labels.TryGetValue(name, out l)) return l;
      l = name;
      try { var d = Process.GetProcessById((int)pid).MainModule.FileVersionInfo.FileDescription; if (!string.IsNullOrWhiteSpace(d) && d.Length < 40) l = d.Trim(); } catch { }
      labels[name] = l; return l;
    }
    static string J(string s) { return "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\""; }

    public static string List() {
      var seen = new Dictionary<string, string>();
      foreach (var kv in Sessions()) {
        if (seen.ContainsKey(kv.Key)) continue;
        float v; kv.Value.GetMasterVolume(out v); bool m; kv.Value.GetMute(out m); float reel = v;
        if (bas.Count > 0) { string id = Id(kv.Value); var b = bas.Find(x => x.id == id); if (b != null && !b.libre && Math.Abs(v - b.mis) < .004f) v = b.avant; } // baissé par Helm : c'est son vrai volume qu'on montre
        uint p; pids.TryGetValue(kv.Key, out p);
        seen[kv.Key] = "{\"name\":" + J(kv.Key) + ",\"label\":" + J(kv.Key == "#system" ? "Sons système" : Label(kv.Key, p)) + ",\"vol\":" + Math.Round(v * 100) + (reel < v ? ",\"reel\":" + Math.Round(reel * 100) : "") + ",\"mute\":" + (m ? "true" : "false") + "}";
      }
      var sb = new StringBuilder("{\"apps\":[" + string.Join(",", seen.Values) + "]");
      foreach (var x in new[] { "pc", "mic" }) {
        var a = Appareil(x == "mic" ? 1 : 0); if (a == null) continue;
        float v; a.GetMasterVolumeLevelScalar(out v); bool m; a.GetMute(out m); sb.Append(",\"" + x + "\":{\"vol\":" + Math.Round(v * 100) + ",\"mute\":" + (m ? "true" : "false") + "}");
      }
      return sb.Append("}").ToString();
    }
    // Un programme baissé le temps d'une voix ou d'un combat. avant : son volume à lui ; mis : celui que Helm vient de poser ;
    // libre : changé à la main depuis, on n'y touche plus.
    class Baisse { public string id; public ISimpleAudioVolume v; public float avant, mis; public bool libre; }
    static List<Baisse> bas = new List<Baisse>(); static string basNom = "";
    static string Id(ISimpleAudioVolume v) { string id = ""; try { ((IAudioSessionControl2)v).GetSessionInstanceIdentifier(out id); } catch { } return id ?? ""; }
    static void Chercher() {
      foreach (var kv in Sessions()) {
        if (!string.Equals(kv.Key, basNom, StringComparison.OrdinalIgnoreCase)) continue;
        string id = Id(kv.Value); if (bas.Exists(b => b.id == id)) continue;
        float v; if (kv.Value.GetMasterVolume(out v) != 0) continue;
        // Un son rouvert pendant ce temps reprend le volume baissé, que Windows a retenu : son vrai volume est celui d'avant
        var frere = bas.Find(b => !b.libre && b.mis < b.avant - .004f && Math.Abs(b.mis - v) < .004f);
        bas.Add(new Baisse { id = id, v = kv.Value, avant = frere != null ? frere.avant : v, mis = v });
      }
    }
    public static string Baisser(string name, int pct, bool relire) {
      if (bas.Count == 0 || !string.Equals(basNom, name, StringComparison.OrdinalIgnoreCase)) { Rendre(); basNom = name; relire = true; }
      if (relire) Chercher();
      float avant = 0, mis = 0; int n = 0, libres = 0;
      foreach (var b in bas) {
        if (b.libre) { libres++; continue; }
        float v; if (b.v.GetMasterVolume(out v) != 0) continue;
        if (Math.Abs(v - b.mis) > .004f) { b.libre = true; libres++; continue; }
        b.mis = b.avant * Math.Max(0, Math.Min(100, pct)) / 100f;
        b.v.SetMasterVolume(b.mis, ref ctx); n++; avant = b.avant; mis = b.mis;
      }
      return "{\"ok\":true,\"n\":" + n + ",\"libres\":" + libres + ",\"avant\":" + Math.Round(avant * 100) + ",\"mis\":" + Math.Round(mis * 100) + "}";
    }
    // n : sons encore ouverts qui ont retrouvé leur volume ; perdus : fermés avant qu'on le leur rende (Helm garde sa note)
    public static string Rendre() {
      int n = 0, perdus = 0;
      if (bas.Count > 0) { try { Chercher(); } catch { } }
      foreach (var b in bas) {
        try {
          if (b.libre) continue;
          int etat = 2; ((IAudioSessionControl2)b.v).GetState(out etat);
          float v; bool la = b.v.GetMasterVolume(out v) == 0;
          if (la && Math.Abs(v - b.mis) <= .004f) la = b.v.SetMasterVolume(b.avant, ref ctx) == 0;
          if (la && etat != 2) n++; else perdus++;
        } catch { perdus++; }
      }
      bas.Clear(); return "{\"ok\":true,\"n\":" + n + ",\"perdus\":" + (n > 0 ? 0 : perdus) + "}";
    }
    public static int Set(string name, int vol, bool garde) {
      float v = Math.Max(0, Math.Min(100, vol)) / 100f; int n = 0;
      if (name == "#pc") { var a = Appareil(0); return a != null && a.SetMasterVolumeLevelScalar(v, ref ctx) == 0 ? 1 : 0; }
      foreach (var kv in Sessions()) {
        if (!string.Equals(kv.Key, name, StringComparison.OrdinalIgnoreCase)) continue;
        string id = bas.Count > 0 ? Id(kv.Value) : ""; var b = bas.Find(x => x.id == id); float mis = v;
        if (b != null && garde && !b.libre && b.avant > .004f) { mis = v * b.mis / b.avant; b.avant = v; b.mis = mis; }
        else if (b != null) b.libre = true; // ton volume : Helm n'y touche plus
        kv.Value.SetMasterVolume(mis, ref ctx); n++;
      }
      return n;
    }
    public static int Mute(string name, bool m) {
      int n = 0;
      if (name == "#pc") { var a = Appareil(0); return a != null && a.SetMute(m, ref ctx) >= 0 ? 1 : 0; }
      foreach (var kv in Sessions()) if (string.Equals(kv.Key, name, StringComparison.OrdinalIgnoreCase)) { kv.Value.SetMute(m, ref ctx); n++; }
      return n;
    }
    public static bool MicVol(int vol) { var m = Mic(); if (m == null) return false; m.SetMasterVolumeLevelScalar(Math.Max(0, Math.Min(100, vol)) / 100f, ref ctx); return true; }
    public static bool MicMute(bool on) { var m = Mic(); if (m == null) return false; m.SetMute(on, ref ctx); return true; }
  }
}
'@
# Une demande à Windows, attendue deux secondes et demie au plus
function Wait-Windows($demande, $type) {
  if (-not $script:enTache) {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $script:enTache = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
  }
  $t = $script:enTache.MakeGenericMethod($type).Invoke($null, @($demande))
  if (-not $t.Wait(2500)) { throw 'Windows ne répond pas' }
  $t.Result
}
# Une pause arrête ce qui joue. Le reste va d'abord à l'appli Spotify, sinon au lecteur que Windows garde en tête
function Invoke-Lecteur([string]$quoi) {
  if (-not $script:lecteurs) {
    $m = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
    $script:lecteurs = Wait-Windows ($m::RequestAsync()) $m
  }
  $tous = @($script:lecteurs.GetSessions())
  $l = @(@($tous | Where-Object { $_.SourceAppUserModelId -match 'spotify' }) + @($script:lecteurs.GetCurrentSession()) + $tous | Where-Object { $_ })
  if (-not $l.Count) { return '{"ok":true,"etat":"rien","fait":false}' }
  $actif = $l | Where-Object { "$($_.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing' } | Select-Object -First 1
  $s = $l[0]; if ($quoi -ne 'play' -and $actif) { $s = $actif }
  $joue = "$($s.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing'; $etat = 'pause'; if ($joue) { $etat = 'joue' }
  if (($quoi -eq 'pause' -and -not $joue) -or ($quoi -eq 'play' -and $joue)) { return '{"ok":true,"etat":"' + $etat + '","fait":false}' }
  $d = switch ($quoi) { 'pause' { $s.TryPauseAsync() } 'play' { $s.TryPlayAsync() } 'next' { $s.TrySkipNextAsync() } 'prev' { $s.TrySkipPreviousAsync() } 'toggle' { $s.TryTogglePlayPauseAsync() } default { $null } }
  if (-not $d) { return '{"ok":false}' }
  $r = "$([bool](Wait-Windows $d ([bool])))".ToLower()
  '{"ok":' + $r + ',"etat":"' + $etat + '","fait":' + $r + '}'
}
[Console]::Out.WriteLine('{"ready":true}')
while ($true) {
  $line = [Console]::In.ReadLine()
  if ($null -eq $line) { break }
  try {
    $p = $line.Trim() -split ' '
    switch ($p[0]) {
      'list' { [Console]::Out.WriteLine([HelmAudio.Mixer]::List()) }
      { $_ -in 'set', 'base' } { $n = [HelmAudio.Mixer]::Set(($p[1..($p.Count - 2)] -join ' '), [int]$p[-1], $p[0] -eq 'base'); [Console]::Out.WriteLine('{"ok":true,"n":' + $n + '}') }
      'mute' { $n = [HelmAudio.Mixer]::Mute(($p[1..($p.Count - 2)] -join ' '), $p[-1] -eq '1'); [Console]::Out.WriteLine('{"ok":true,"n":' + $n + '}') }
      'baisse' { [Console]::Out.WriteLine([HelmAudio.Mixer]::Baisser(($p[1..($p.Count - 3)] -join ' '), [int]$p[-2], $p[-1] -eq '1')) }
      'rends' { [Console]::Out.WriteLine([HelmAudio.Mixer]::Rendre()) }
      'mic' { [Console]::Out.WriteLine('{"ok":' + ([HelmAudio.Mixer]::MicVol([int]$p[1])).ToString().ToLower() + '}') }
      'micmute' { [Console]::Out.WriteLine('{"ok":' + ([HelmAudio.Mixer]::MicMute($p[1] -eq '1')).ToString().ToLower() + '}') }
      'lecteur' { [Console]::Out.WriteLine((Invoke-Lecteur $p[1])) }
      default { [Console]::Out.WriteLine('{"ok":false}') }
    }
  } catch { [Console]::Out.WriteLine('{"ok":false,"err":' + (ConvertTo-Json ([string]$_.Exception.Message)) + '}') }
}
# Helm s'est fermé, ou a planté : la musique retrouve son volume
try { [HelmAudio.Mixer]::Rendre() | Out-Null } catch {}
