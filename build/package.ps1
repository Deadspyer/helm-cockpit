# Construit Helm pret a installer :
#   dist\Helm\                      application autonome (Helm.exe + Electron + code)
#   dist\Helm-Setup-<version>.exe   installeur Windows (Inno Setup 6)
# Usage : npm run dist   (ou double-clic sur Creer-installeur.bat)
# Fichier volontairement en ASCII : Windows PowerShell 5.1 lit les .ps1 sans BOM en ANSI.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$pkg = Get-Content (Join-Path $root "package.json") -Raw -Encoding UTF8 | ConvertFrom-Json
$ver = $pkg.version
$dist = Join-Path $root "dist"
$stage = Join-Path $dist "Helm"
$app = Join-Path $stage "resources\app"
$electron = Join-Path $root "node_modules\electron\dist"

function Step($n, $t) { Write-Host ""; Write-Host "[$n/6] $t" -ForegroundColor Cyan }

Step 1 "Verification du code"
foreach ($c in "check.js", "themes.mjs", "ordres.mjs", "histoire.mjs", "passe.mjs", "tete.mjs") {
  node --no-warnings "build/$c"
  if ($LASTEXITCODE -ne 0) { throw "Verification echouee ($c) : rien n'est construit." }
}
node build/wiki.mjs
if ($LASTEXITCODE -ne 0) { throw "Wiki non genere" }
node build/aide.mjs
if ($LASTEXITCODE -ne 0) { throw "Aide non generee" }

Step 2 "Icone"
# Fabriquee par Helm\outils\logo\icone.py, a partir du logo
if (-not (Test-Path (Join-Path $root "build\icon.ico"))) { throw "build\icon.ico absent : relancer outils\logo\icone.py" }

Step 3 "Electron vers dist\Helm"
$running = Get-Process Helm -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($stage) }
if ($running) { throw "Ferme d'abord le Helm lance depuis dist\Helm." }
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Force $stage | Out-Null
Copy-Item (Join-Path $electron "*") $stage -Recurse
Rename-Item (Join-Path $stage "electron.exe") "Helm.exe"
$keep = @("fr.pak", "en-US.pak")
Get-ChildItem (Join-Path $stage "locales") -Filter *.pak | Where-Object { $keep -notcontains $_.Name } | Remove-Item
Remove-Item (Join-Path $stage "resources\default_app.asar") -ErrorAction SilentlyContinue

Step 4 "Code de l'application"
New-Item -ItemType Directory -Force $app | Out-Null
# Le faux jeu (mock) reste dans les sources : l'application installee n'a pas de demo
foreach ($d in @("src", "proto")) { Copy-Item (Join-Path $root $d) (Join-Path $app $d) -Recurse }
New-Item -ItemType Directory -Force (Join-Path $app "build") | Out-Null
Copy-Item (Join-Path $root "build\icon.png") (Join-Path $app "build")
Copy-Item (Join-Path $root "build\icon.ico") (Join-Path $app "build")
Copy-Item (Join-Path $root "LICENCE.txt") $app
# Licence : empreintes des phrases secretes et consigne pour les IA. Jamais acces.local.json, propre a ce PC.
New-Item -ItemType Directory -Force (Join-Path $app "licence") | Out-Null
foreach ($f in @("phrase.js", "autorisations.json")) { Copy-Item (Join-Path $root "licence\$f") (Join-Path $app "licence") }
foreach ($f in @("CLAUDE.md", "README.md", "NOUVEAUTES.md")) { Copy-Item (Join-Path $root $f) $app }
# La ligne sur le dossier de travail de l'auteur ne vaut pas pour une copie installee
$utf8 = New-Object Text.UTF8Encoding $false
$agents = [IO.File]::ReadAllText((Join-Path $root "AGENTS.md"), $utf8) -replace '(?m)^.*propre dossier de travail.*(\r?\n){1,2}', ''
if ($agents -match 'propre dossier de travail' -or $agents -notmatch 'phrase\.js') { throw "AGENTS.md inattendu" }
[IO.File]::WriteAllText((Join-Path $app "AGENTS.md"), $agents, $utf8)
# package.json sans les outils de developpement
node -e "const p=require('./package.json');delete p.devDependencies;p.scripts={};require('fs').writeFileSync(process.argv[1],JSON.stringify(p,null,2))" (Join-Path $app "package.json")
if ($LASTEXITCODE -ne 0) { throw "package.json non ecrit" }

Step 5 "Modules Node de production"
$list = cmd /c "npm ls --omit=dev --parseable --all 2>nul"
$mods = $list | Where-Object { $_ -and $_ -ne $root -and $_.StartsWith($root) } |
  ForEach-Object { $_.Substring($root.Length + 1) } |
  Where-Object { $_ -match '^node_modules\\(@[^\\]+\\)?[^\\]+$' } | Sort-Object -Unique
if (-not $mods) { throw "Liste des modules vide (npm ls)" }
foreach ($m in $mods) {
  $dst = Join-Path $app $m
  New-Item -ItemType Directory -Force (Split-Path $dst) | Out-Null
  Copy-Item (Join-Path $root $m) $dst -Recurse
}
if (-not (Test-Path (Join-Path $app "node_modules\three\build\three.module.js"))) { throw "three manquant" }
Write-Host ("  {0} modules copies" -f @($mods).Count)
node build/brand-exe.mjs (Join-Path $stage "Helm.exe") (Join-Path $root "build\icon.ico") $ver
if ($LASTEXITCODE -ne 0) { throw "Marquage de Helm.exe echoue" }
$size = (Get-ChildItem $stage -Recurse -File | Measure-Object Length -Sum).Sum / 1MB
Write-Host ("  dist\Helm : {0:N0} Mo" -f $size)

Step 6 "Installeur (Inno Setup 6)"
$candidates = @(
  (Join-Path $env:LOCALAPPDATA "Programs\Inno Setup 6\ISCC.exe"),
  (Join-Path $env:LOCALAPPDATA "Inno Setup 6\ISCC.exe"),
  (Join-Path ${env:ProgramFiles(x86)} "Inno Setup 6\ISCC.exe"),
  (Join-Path $env:ProgramFiles "Inno Setup 6\ISCC.exe")
)
$iscc = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) { Write-Warning "Inno Setup 6 introuvable : dist\Helm est pret, mais l'installeur n'est pas cree."; exit 0 }
# Tailles annoncees par l'installeur, mesurees ici. Un module absent de ce PC garde la derniere valeur connue.
function Mo($d, $defaut) {
  if (-not (Test-Path $d)) { return $defaut }
  $s = (Get-ChildItem $d -Recurse -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
  if (-not $s) { return $defaut }
  return [int][Math]::Ceiling($s / 1MB)
}
$data = Join-Path $env:APPDATA "helm-panel"
$projet = $env:HELM_PROJET; if (-not $projet) { $projet = Split-Path -Parent $root }
$pack = Join-Path $projet "Frequence_Orbite\Pack\version.json"
$radio = @{ zip = 31; n = 90 }
if (Test-Path $pack) { $v = Get-Content $pack -Raw -Encoding UTF8 | ConvertFrom-Json; $radio = @{ zip = [int][Math]::Ceiling($v.octets / 1MB); n = [int]$v.n } }
$pack = Join-Path $projet "Voix_Iris\Pack\version-phrases.json"
$phrases = @{ mo = 75; n = 11000 }
if (Test-Path $pack) { $v = Get-Content $pack -Raw -Encoding UTF8 | ConvertFrom-Json; $phrases = @{ mo = [int][Math]::Ceiling($v.octets / 1MB); n = [int]$v.n } }
$sons = (Get-ChildItem (Join-Path $root "src") -Recurse -File -Include *.ogg, *.mp3, *.wav, *.opus | Measure-Object Length -Sum).Sum / 1MB
$t = @(
  "; Ecrit par package.ps1, ne pas modifier a la main",
  ('#define MoHelm {0}' -f [int][Math]::Ceiling($size)),
  ('#define VoixMo "{0}"' -f [int][Math]::Ceiling($sons)),
  ('#define MoVoix {0}' -f (Mo (Join-Path $data "voix-ia") 7441)),
  ('#define MoEcoute {0}' -f (Mo (Join-Path $data "stt") 2020)),
  ('#define MoIa {0}' -f (Mo (Join-Path $data "ia") 9075)),
  ('#define MoRadioZip {0}' -f $radio.zip),
  ('#define MoRadio {0}' -f (Mo (Join-Path $projet "Frequence_Orbite\Episodes") 31)),
  ('#define NbRadio "{0}"' -f $radio.n),
  ('#define MoPhrases {0}' -f $phrases.mo),
  ('#define NbPhrases "{0}"' -f ('{0} {1:000}' -f [Math]::Floor([Math]::Round($phrases.n / 100) / 10), (([Math]::Round($phrases.n / 100) % 10) * 100)))
)
[IO.File]::WriteAllText((Join-Path $root "build\tailles.iss"), ($t -join "`r`n") + "`r`n", $utf8)
Write-Host ("  " + (($t | Select-Object -Skip 1) -replace '#define ', '' -join ', '))
# Inno Setup ne lit le script en UTF-8 (accents) que s'il porte un BOM
$iss = Join-Path $root "build\helm.iss"
[IO.File]::WriteAllText($iss, [IO.File]::ReadAllText($iss), (New-Object Text.UTF8Encoding $true))
& $iscc "/DAppVer=$ver" "/DContact=$($pkg.contact)" "/Q" $iss
if ($LASTEXITCODE -ne 0) { throw "Compilation Inno Setup echouee" }
$setup = Join-Path $dist "Helm-Setup-$ver.exe"
Write-Host ""
Write-Host ("Installeur pret : {0} ({1:N0} Mo)" -f $setup, ((Get-Item $setup).Length / 1MB)) -ForegroundColor Green
