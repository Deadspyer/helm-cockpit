# Mise en place des températures du processeur pour Helm (lancé en administrateur, une seule
# fois, quand le joueur touche « Activer » dans l'écran PC).
#  1. HWiNFO64.INI : capteurs seuls, fenêtre réduite, pas d'écran d'accueil, mémoire partagée
#     activée (« Shared Memory Support ») : Helm y lit les températures.
#  2. Tâche planifiée \Helm\HWiNFO : lance HWiNFO64 avec ses droits, quand Helm s'ouvre (plus à l'ouverture de session).
#     Tâche \Helm\HWiNFO relance : le ferme et le relance (bouton de l'écran PC).
#     Tâche \Helm\HWiNFO arret : le ferme, quand Helm se ferme.
#     Helm les démarre ensuite sans nouvelle demande de Windows.
# HWiNFO64 porte « uiAccess » : le Planificateur ne peut pas le lancer directement (erreur 0x800702E4).
# Il passe donc par rundll32, qui a déjà les droits de la tâche et n'ouvre aucune fenêtre.
# Rien d'autre n'est modifié. Résultat écrit dans %TEMP%\helm-hwinfo-setup.log.
param([Parameter(Mandatory = $true)][string]$Exe, [Parameter(Mandatory = $true)][string]$User)
$ErrorActionPreference = 'Stop'
$log = Join-Path $env:TEMP 'helm-hwinfo-setup.log'
try {
  if (-not (Test-Path $Exe)) { throw "HWiNFO64 introuvable : $Exe" }
  # Une tâche avec tous les droits ne doit lancer qu'un programme que seul un administrateur peut remplacer
  if (-not $Exe.StartsWith($env:ProgramFiles + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'HWiNFO64 doit être installé dans Program Files' }
  $ini = Join-Path (Split-Path $Exe) 'HWiNFO64.INI'
  $want = [ordered]@{ SensorsOnly = '1'; SensorsSM = '1'; MinimalizeMainWnd = '1'; MinimalizeSensors = '1'; ShowWelcomeAndProgress = '0'; OpenSensors = '1' }
  $lines = New-Object System.Collections.Generic.List[string]
  if (Test-Path $ini) { foreach ($l in (Get-Content $ini)) { $lines.Add($l) } }
  $sec = $lines.IndexOf('[Settings]')
  if ($sec -lt 0) { $lines.Insert(0, '[Settings]'); $sec = 0 }
  foreach ($k in $want.Keys) {
    $i = -1
    for ($j = 0; $j -lt $lines.Count; $j++) { if ($lines[$j] -like "$k=*") { $i = $j; break } }
    if ($i -ge 0) { $lines[$i] = "$k=$($want[$k])" } else { $lines.Insert($sec + 1, "$k=$($want[$k])") }
  }
  $running = Get-Process HWiNFO64 -ErrorAction SilentlyContinue
  # HWiNFO relit ses réglages au démarrage : s'il tourne déjà, il est relancé (le bouton le dit)
  if ($running) { $running | Stop-Process; Start-Sleep -Milliseconds 1500 }
  Set-Content -Path $ini -Value $lines -Encoding ASCII
  $sys = Join-Path $env:SystemRoot 'System32'
  $action = New-ScheduledTaskAction -Execute (Join-Path $sys 'rundll32.exe') -Argument ('shell32.dll,ShellExec_RunDLL "' + $Exe + '"')
  $kill = New-ScheduledTaskAction -Execute (Join-Path $sys 'taskkill.exe') -Argument '/f /im HWiNFO64.EXE'
  $principal = New-ScheduledTaskPrincipal -UserId $User -LogonType Interactive -RunLevel Highest
  $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew
  Register-ScheduledTask -TaskName 'HWiNFO' -TaskPath '\Helm\' -Action $action -Principal $principal -Settings $settings -Description 'Helm : capteurs de temperature (HWiNFO64, memoire partagee).' -Force | Out-Null
  Register-ScheduledTask -TaskName 'HWiNFO relance' -TaskPath '\Helm\' -Action $kill, $action -Principal $principal -Settings $settings -Description 'Helm : ferme et relance HWiNFO64 (bouton de l ecran PC).' -Force | Out-Null
  Register-ScheduledTask -TaskName 'HWiNFO arret' -TaskPath '\Helm\' -Action $kill -Principal $principal -Settings $settings -Description 'Helm : ferme HWiNFO64 en meme temps que Helm.' -Force | Out-Null
  Start-ScheduledTask -TaskPath '\Helm\' -TaskName 'HWiNFO'
  # On ne dit « OK » que si HWiNFO tourne vraiment
  for ($i = 0; $i -lt 40 -and -not (Get-Process HWiNFO64 -ErrorAction SilentlyContinue); $i++) { Start-Sleep -Milliseconds 250 }
  if (-not (Get-Process HWiNFO64 -ErrorAction SilentlyContinue)) { throw ('Windows n''a pas lancé HWiNFO (0x{0:X8})' -f (Get-ScheduledTaskInfo -TaskPath '\Helm\' -TaskName 'HWiNFO').LastTaskResult) }
  Set-Content -Path $log -Value 'OK' -Encoding UTF8
} catch {
  Set-Content -Path $log -Value ('ERR ' + $_.Exception.Message) -Encoding UTF8
}
