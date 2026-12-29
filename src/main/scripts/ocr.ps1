# Reconnaissance de texte (OCR intégré à Windows) pour le lecteur de signature radar.
# Lit un chemin d'image PNG par ligne sur l'entrée standard, répond une ligne de texte reconnu.
# « @x y l h|chemin » : photographie d'abord ce rectangle de l'écran, et lui seul, dans ce fichier PNG.
# Tout reste sur ce PC.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]

$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1
function Wait-Op($op, [Type]$type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  $null = $task.Wait(-1)
  $task.Result
}

# La photo de la zone : une petite copie d'écran (GDI), au pixel près quel que soit l'agrandissement de Windows.
# Photographier l'écran entier à chaque lecture coûtait cher, jeu ouvert.
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public static class HelmZone {
  [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
  // Rend vrai si l'image est d'une seule couleur : la copie n'a rien donné
  public static bool Photo(int x, int y, int l, int h, string fichier) {
    SetThreadDpiAwarenessContext(new IntPtr(-4));
    using (var b = new Bitmap(l, h, PixelFormat.Format32bppRgb)) {
      using (var g = Graphics.FromImage(b)) g.CopyFromScreen(x, y, 0, 0, new Size(l, h), CopyPixelOperation.SourceCopy);
      var d = b.LockBits(new Rectangle(0, 0, l, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppRgb);
      bool uni = true;
      try {
        var px = new int[l * h]; Marshal.Copy(d.Scan0, px, 0, px.Length);
        int un = px[0] & 0xFFFFFF;
        for (int i = 1; i < px.Length; i++) if ((px[i] & 0xFFFFFF) != un) { uni = false; break; }
      } finally { b.UnlockBits(d); }
      b.Save(fichier, ImageFormat.Png);
      return uni;
    }
  }
}
"@

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
# Helm écrit et lit en UTF-8 ; la console cachée est en page 850 (« RÉSISTANCE » arrivait en « R?SISTANCE »)
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
$stdin = New-Object System.IO.StreamReader([Console]::OpenStandardInput(), (New-Object System.Text.UTF8Encoding $false))
[Console]::Out.WriteLine('READY')
[Console]::Out.Flush()

while ($null -ne ($path = $stdin.ReadLine())) {
  if ($path.StartsWith('@')) {
    try {
      $a = $path.Substring(1).Split([char[]]'|', 2); $r = $a[0].Split(' ')
      $uni = [HelmZone]::Photo([int]$r[0], [int]$r[1], [int]$r[2], [int]$r[3], $a[1])
      [Console]::Out.WriteLine('T ' + $(if ($uni) { 'uni' } else { 'ok' }))
    } catch { [Console]::Out.WriteLine('E ' + ($_.Exception.Message -replace '[\r\n]+', ' ')) }
    [Console]::Out.Flush()
    continue
  }
  # « *chemin » : chaque ligne avec sa position (x y l h), pour séparer les colonnes d'un terminal
  $boxes = $path.StartsWith('*')
  if ($boxes) { $path = $path.Substring(1) }
  try {
    $file = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
    $stream = Wait-Op ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    $decoder = Wait-Op ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $bitmap = Wait-Op ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $result = Wait-Op ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
    $stream.Dispose()
    $bitmap.Dispose()
    $file = $null; $decoder = $null
    [GC]::Collect() # libère le fichier pour la capture suivante
    if ($boxes) {
      $txt = (@($result.Lines | ForEach-Object {
        $x1 = 1e9; $y1 = 1e9; $x2 = 0; $y2 = 0
        foreach ($w in $_.Words) { $r = $w.BoundingRect; $x1 = [Math]::Min($x1, $r.X); $y1 = [Math]::Min($y1, $r.Y); $x2 = [Math]::Max($x2, $r.X + $r.Width); $y2 = [Math]::Max($y2, $r.Y + $r.Height) }
        '{0} {1} {2} {3} {4}' -f [int]$x1, [int]$y1, [int]($x2 - $x1), [int]($y2 - $y1), $_.Text
      }) -join ' || ')
    } else {
      $txt = (@($result.Lines | ForEach-Object { $_.Text }) -join ' || ')
    }
    [Console]::Out.WriteLine('T ' + ($txt -replace '[\r\n]+', ' '))
  } catch {
    [Console]::Out.WriteLine('E ' + ($_.Exception.Message -replace '[\r\n]+', ' '))
  }
  [Console]::Out.Flush()
}
