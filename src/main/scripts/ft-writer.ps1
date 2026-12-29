# Suivi de la tête intégré à Helm : publie la position de la tête dans la mémoire partagée
# FreeTrack (FT_SharedMem), comme la sortie « freetrack 2.0 Enhanced » d'OpenTrack. Le jeu la lit
# par le pilote NPClient (protocole TrackIR) livré avec Helm.
# Entrée standard, une commande par ligne :
#   P yaw pitch roll x y z   position (radians, millimètres), à chaque image de la caméra
#   T id hex16               clé du jeu id (table de 8 octets, tirée de la liste des jeux d'OpenTrack)
#   Z                        tête au centre (suivi en pause)
# Sortie standard : « READY », puis « GAME id » quand un jeu s'annonce, « ERR … » en cas de souci.
# Rien d'autre n'est lu ni écrit : pas de touche, pas d'accès au jeu.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Core
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false # Helm lit de l'UTF-8 (messages « ERR » de Windows avec accents)
$inv = [Globalization.CultureInfo]::InvariantCulture

# FTHeap : TFreeTrackData (92 o) puis GameID (92), table[8] (96), GameID2 (104) = 108 o
# TFreeTrackData : DataID 0, CamWidth 4, CamHeight 8, Yaw 12, Pitch 16, Roll 20, X 24, Y 28, Z 32,
# RawYaw..RawZ 36..56, points X1..Y4 60..88
try {
  $mmf = [System.IO.MemoryMappedFiles.MemoryMappedFile]::CreateOrOpen('FT_SharedMem', 108)
  $acc = $mmf.CreateViewAccessor(0, 108)
  $created = $false
  $mutex = New-Object System.Threading.Mutex($false, 'FT_Mutext', [ref]$created)
} catch {
  [Console]::Out.WriteLine('ERR ' + $_.Exception.Message); [Console]::Out.Flush(); exit 1
}

$acc.Write(4, [int]250); $acc.Write(8, [int]100) # taille de « caméra » annoncée, comme OpenTrack
$id = $acc.ReadInt32(0)
$lastGame = -1
[Console]::Out.WriteLine('READY'); [Console]::Out.Flush()

function Write-Pose([float[]]$v) {
  $null = $script:mutex.WaitOne(20)
  try {
    for ($i = 0; $i -lt 6; $i++) { $script:acc.Write(12 + 4 * $i, [float]$v[$i]); $script:acc.Write(36 + 4 * $i, [float]$v[$i]) }
    $script:id++
    $script:acc.Write(0, [int]$script:id)
  } finally { try { $script:mutex.ReleaseMutex() } catch { } }
}

$stdin = [Console]::In
while ($true) {
  $line = $stdin.ReadLine()
  if ($null -eq $line) { break } # Helm fermé
  $p = $line.Split(' ')
  try {
    if ($p[0] -eq 'P' -and $p.Length -eq 7) {
      Write-Pose @([float]::Parse($p[1], $inv), [float]::Parse($p[2], $inv), [float]::Parse($p[3], $inv), [float]::Parse($p[4], $inv), [float]::Parse($p[5], $inv), [float]::Parse($p[6], $inv))
    } elseif ($p[0] -eq 'Z') {
      Write-Pose @(0, 0, 0, 0, 0, 0)
    } elseif ($p[0] -eq 'T' -and $p.Length -eq 3 -and $p[2].Length -eq 16) {
      $null = $mutex.WaitOne(20)
      try {
        for ($i = 0; $i -lt 8; $i++) { $acc.Write(96 + $i, [byte][Convert]::ToByte($p[2].Substring(2 * $i, 2), 16)) }
        $acc.Write(104, [int]::Parse($p[1], $inv))
      } finally { try { $mutex.ReleaseMutex() } catch { } }
    }
  } catch { [Console]::Out.WriteLine('ERR ' + $_.Exception.Message) }
  # Le jeu écrit son numéro (GameID) en s'annonçant au pilote : Helm répond avec sa clé
  $g = $acc.ReadInt32(92)
  if ($g -ne $lastGame) { $lastGame = $g; [Console]::Out.WriteLine('GAME ' + $g) }
  [Console]::Out.Flush()
}
# Helm fermé : tête au centre, la mémoire disparaît avec ce processus
try { Write-Pose @(0, 0, 0, 0, 0, 0) } catch { }
