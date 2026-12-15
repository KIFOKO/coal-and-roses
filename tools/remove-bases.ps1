# Убирает серые площадки под новыми модельками и заново вставляет их в спрайт-лист,
# сохраняя прежний масштаб и положение на клетке.
# Запуск: powershell -ExecutionPolicy Bypass -File tools\remove-bases.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$art = Join-Path $root 'assets\art.js'
$tmp = Join-Path $env:TEMP ('bases-' + [guid]::NewGuid())
New-Item -ItemType Directory $tmp | Out-Null
Add-Type -AssemblyName PresentationCore
Add-Type -Path (Join-Path $PSScriptRoot 'Sprite.cs') -ReferencedAssemblies System.Drawing

function ConvertTo-Png($src, $dst) {
  $fs = [IO.File]::OpenRead($src)
  $frame = [Windows.Media.Imaging.BitmapDecoder]::Create($fs, 'None', 'OnLoad').Frames[0]
  $enc = New-Object Windows.Media.Imaging.PngBitmapEncoder
  $enc.Frames.Add($frame)
  $o = [IO.File]::Create($dst); $enc.Save($o); $o.Close(); $fs.Close()
}

# Стадион: оставляем чашу (крыша + стеклянный фасад), всё ниже нижнего эллипса фасада убираем.
$pts = @('0,0', '1192,0', '1192,640')
for ($x = 1185; $x -ge 95; $x -= 10) {
  $dx = ($x - 640) / 545.0
  $y = 688 + 272 * [Math]::Sqrt([Math]::Max(0.0, 1.0 - $dx * $dx))
  $pts += ('{0},{1}' -f $x, [int]$y)
}
$pts += @('62,650', '0,650')
$arenaKeep = $pts -join ' '

$jobs = @(
  @{ Id = 1; File = 'opera.png'; Sat = 1; Lum = 0; Force = ''
     Keep = '140,0 1024,0 1024,590 910,598 558,780 423,845 400,822 142,700 110,658 140,615' },
  @{ Id = 2; File = 'donbass-arena.png'; Sat = 1; Lum = 0; Force = ''; Keep = $arenaKeep },
  @{ Id = 0; File = 'main 2 star.png'; Sat = 0.3; Lum = 50
     # Копёр, постамент, опоры, здание, рельсы.
     Keep = '0,0 1024,0 1024,530 0,530;' +
            '175,535 250,500 460,540 450,662 325,740 175,652;' +
            '348,728 380,710 420,728 420,750 390,765 348,746;' +
            '498,645 530,630 564,646 564,664 532,680 498,664;' +
            '516,412 595,320 820,404 814,588 688,660 546,596 516,578;' +
            '378,664 396,656 572,740 572,764 552,772 376,690;' +
            '428,838 926,600 952,612 952,636 446,872 426,862;' +
            '550,712 700,632 778,648 778,690 640,772 552,772'
     # Боковые грани и обводка площадки (ниже переднего края), края слева и справа.
     Force = '0,634 48,634 500,866 956,634 1024,634 1024,1024 0,1024;' +
             '0,530 172,530 172,660 0,660;' +
             '822,530 1024,530 1024,640 822,640' }
)

$text = [IO.File]::ReadAllText($art)
$m = [regex]::Match($text, 'const SHEET_URL="data:image/png;base64,([^"]+)"')
[IO.File]::WriteAllBytes("$tmp\sheet.png", [Convert]::FromBase64String($m.Groups[1].Value))
$sheet = "$tmp\sheet.png"
$n = 0
foreach ($j in $jobs) {
  $n++
  ConvertTo-Png (Join-Path $PSScriptRoot $j.File) "$tmp\src$n.png"
  [SpriteTool]::KeyOut("$tmp\src$n.png", "$tmp\key$n.png", 22)
  [SpriteTool]::RemoveBase("$tmp\key$n.png", "$tmp\clean$n.png", $j.Keep, $j.Force, $j.Sat, $j.Lum, 150)
  [SpriteTool]::Place($sheet, "$tmp\clean$n.png", $j.Id, 0.97, 0.07, "$tmp\out$n.png", "$tmp\key$n.png")
  $sheet = "$tmp\out$n.png"
}

$backup = Join-Path $PSScriptRoot ('backup\art.' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.js')
New-Item -ItemType Directory -Force (Split-Path $backup) | Out-Null
Copy-Item $art $backup
$b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($sheet))
$text = $text.Substring(0, $m.Groups[1].Index) + $b64 + $text.Substring($m.Groups[1].Index + $m.Groups[1].Length)
[IO.File]::WriteAllText($art, $text, (New-Object Text.UTF8Encoding $false))
Remove-Item -Recurse -Force $tmp
"Готово. Копия прежней версии: $backup"
