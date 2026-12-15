# Заменяет одну модельку в спрайт-листе игры (assets/art.js).
# Пример: powershell -ExecutionPolicy Bypass -File tools\replace-sprite.ps1 -Image tools\donbass-arena.png -Id 2
# Картинка: PNG/WebP/JPG, здание на чёрном фоне (фон вырезается автоматически) или на прозрачном.
param(
  [Parameter(Mandatory)][string]$Image,
  [Parameter(Mandatory)][int]$Id,          # номер ячейки 0..19
  [double]$Fill = 0.97,                    # доля ячейки, которую занимает здание
  [double]$BottomPad = 0.07,               # отступ снизу, как у старых спрайтов
  [int]$Threshold = 22                     # насколько тёмный фон вырезать (0..255)
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$art = Join-Path $root 'assets\art.js'
$tmp = Join-Path $env:TEMP ('sprite-' + [guid]::NewGuid())
New-Item -ItemType Directory $tmp | Out-Null
Add-Type -AssemblyName PresentationCore
Add-Type -Path (Join-Path $PSScriptRoot 'Sprite.cs') -ReferencedAssemblies System.Drawing

# Любой формат -> PNG через WIC (WebP тоже).
$fs = [IO.File]::OpenRead((Resolve-Path $Image))
$frame = [Windows.Media.Imaging.BitmapDecoder]::Create($fs, 'None', 'OnLoad').Frames[0]
$enc = New-Object Windows.Media.Imaging.PngBitmapEncoder
$enc.Frames.Add($frame)
$o = [IO.File]::Create("$tmp\src.png"); $enc.Save($o); $o.Close(); $fs.Close()

$text = [IO.File]::ReadAllText($art)
$m = [regex]::Match($text, 'const SHEET_URL="data:image/png;base64,([^"]+)"')
[IO.File]::WriteAllBytes("$tmp\sheet.png", [Convert]::FromBase64String($m.Groups[1].Value))
[SpriteTool]::KeyOut("$tmp\src.png", "$tmp\key.png", $Threshold)
[SpriteTool]::Place("$tmp\sheet.png", "$tmp\key.png", $Id, $Fill, $BottomPad, "$tmp\out.png")

$backup = Join-Path $PSScriptRoot ('backup\art.' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.js')
New-Item -ItemType Directory -Force (Split-Path $backup) | Out-Null
Copy-Item $art $backup
$b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes("$tmp\out.png"))
$text = $text.Substring(0, $m.Groups[1].Index) + $b64 + $text.Substring($m.Groups[1].Index + $m.Groups[1].Length)
[IO.File]::WriteAllText($art, $text, (New-Object Text.UTF8Encoding $false))
Remove-Item -Recurse -Force $tmp
"Готово: ячейка $Id заменена. Копия прежней версии: $backup"
