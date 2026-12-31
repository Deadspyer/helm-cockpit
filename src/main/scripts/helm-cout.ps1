# Ce que Helm coute au PC, pour le rapport de diagnostic (services/rapport.js). Lance seulement pendant un rapport, en priorite basse.
# D'abord une ligne sur le materiel (processeur, memoire, cartes graphiques, Windows), puis une ligne JSON a chaque mesure : pour Helm et les programmes qu'il a ouverts, leur nom, le temps de processeur, le temps de carte
# graphique (dessin et calcul) et la memoire. Lecture seule. Aucun autre programme n'est nomme.
param([int]$Moi, [int]$IntervalMs = 5000)
$ErrorActionPreference = 'Stop'
$inv = [Globalization.CultureInfo]::InvariantCulture
$h = [Diagnostics.Stopwatch]::StartNew()
[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
# Ni nom du PC, ni numero de serie : seulement les modeles et leurs vitesses
try {
  $pr = @(Get-CimInstance -Query 'SELECT Name, NumberOfCores, NumberOfLogicalProcessors FROM Win32_Processor')[0]
  $me = @(Get-CimInstance -Query 'SELECT Capacity, Speed, ConfiguredClockSpeed, SMBIOSMemoryType FROM Win32_PhysicalMemory')
  $ca = @(Get-CimInstance -Query 'SELECT Name, DriverVersion, CurrentRefreshRate FROM Win32_VideoController')
  $wi = Get-CimInstance -Query 'SELECT Caption, BuildNumber FROM Win32_OperatingSystem'
  $m = @{ cpu = "$($pr.Name)".Trim(); coeurs = [int]$pr.NumberOfCores; fils = [int]$pr.NumberOfLogicalProcessors; windows = "$($wi.Caption)".Trim(); build = "$($wi.BuildNumber)"
    ram = @($me | ForEach-Object { @{ go = [Math]::Round($_.Capacity / 1GB); vend = [int]$_.Speed; reel = [int]$_.ConfiguredClockSpeed; type = [int]$_.SMBIOSMemoryType } })
    cartes = @($ca | ForEach-Object { @{ nom = "$($_.Name)"; pilote = "$($_.DriverVersion)" } }) }
  [Console]::Out.WriteLine((@{ materiel = $m } | ConvertTo-Json -Compress -Depth 5)); [Console]::Out.Flush()
} catch {}
$moteur = $null; $video = $null
try { $moteur = New-Object Diagnostics.PerformanceCounterCategory 'GPU Engine'; $video = New-Object Diagnostics.PerformanceCounterCategory 'GPU Process Memory' } catch {}
while ($true) {
  $debut = $h.ElapsedMilliseconds
  if (-not (Get-Process -Id $Moi -ErrorAction SilentlyContinue)) { exit 0 }
  # Helm, puis ce qu'il a ouvert, et ce que ceux-la ont ouvert. Windows redonne les numeros : un programme plus vieux que son pere n'est pas son enfant
  $tous = Get-CimInstance -Query 'SELECT ProcessId, ParentProcessId, Name, CreationDate FROM Win32_Process'
  $enfants = @{}; foreach ($p in $tous) { $k = [int]$p.ParentProcessId; if (-not $enfants[$k]) { $enfants[$k] = New-Object Collections.ArrayList }; [void]$enfants[$k].Add($p) }
  $vus = @{}; $file = New-Object Collections.Queue; $file.Enqueue($Moi)
  $ne = @{}; foreach ($p in $tous) { $ne[[int]$p.ProcessId] = $p.CreationDate; if ($p.ProcessId -eq $Moi) { $vus[$Moi] = $p.Name } }
  while ($file.Count) { $x = $file.Dequeue(); foreach ($p in @($enfants[$x])) { if ($p -and $p.CreationDate -ge $ne[$x] -and -not $vus.ContainsKey([int]$p.ProcessId)) { $vus[[int]$p.ProcessId] = $p.Name; $file.Enqueue([int]$p.ProcessId) } } }
  $dessin = @{}; $calcul = @{}; $mem = @{}
  try {
    $d = $moteur.ReadCategory()['Running Time']
    foreach ($k in $d.Keys) { if ($k -match '^pid_(\d+)_.*engtype_(.+)$') { $id = [int]$Matches[1]; if ($vus.ContainsKey($id)) { $v = $d[$k].RawValue / 1e4; if ($Matches[2] -like '3d*') { $dessin[$id] += $v } else { $calcul[$id] += $v } } } }
    $d = $video.ReadCategory()['Dedicated Usage']
    foreach ($k in $d.Keys) { if ($k -match '^pid_(\d+)_') { $id = [int]$Matches[1]; if ($vus.ContainsKey($id)) { $mem[$id] += $d[$k].RawValue / 1MB } } }
  } catch {}
  $l = foreach ($id in $vus.Keys) {
    try { $q = [Diagnostics.Process]::GetProcessById($id); $cpu = $q.TotalProcessorTime.TotalMilliseconds; $ram = $q.PrivateMemorySize64 / 1MB; $q.Dispose() } catch { continue }
    [string]::Format($inv, '{{"id":{0},"n":"{1}","soi":{2},"cpu":{3:0},"ram":{4:0},"d":{5:0.0},"c":{6:0.0},"v":{7:0}}}', $id, ($vus[$id] -replace '[^\w. -]', ''), $(if ($id -eq $PID) { 'true' } else { 'false' }), $cpu, $ram, [double]$dessin[$id], [double]$calcul[$id], [double]$mem[$id])
  }
  [Console]::Out.WriteLine([string]::Format($inv, '{{"ms":{0},"carte":{1},"l":[{2}]}}', $debut, $(if ($moteur) { 'true' } else { 'false' }), ($l -join ',')))
  [Console]::Out.Flush()
  Start-Sleep -Milliseconds ([Math]::Max(200, $IntervalMs - ($h.ElapsedMilliseconds - $debut)))
}
