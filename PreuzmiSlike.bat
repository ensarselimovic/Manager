@echo off
rem Premijer manager BiH: preuzima grbove, dresove, fotografije stadiona i navijaca s Wikipedije i pravi paket za uvoz u igru.
setlocal
set "PM_SELF=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$c=[IO.File]::ReadAllText($env:PM_SELF); $p=[regex]::Split($c,'(?m)^#PS#\r?$'); Invoke-Expression $p[1]"
set "PM_RC=%ERRORLEVEL%"
if not defined PM_CI pause
exit /b %PM_RC%
#PS#
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ua = 'PremijerManagerBiH/1.0 (privatna igra; https://github.com/ensarselimovic/Manager)'
$api = 'https://en.wikipedia.org/w/api.php'
# id kluba u igri, upit za klub, upit za stadion (prazno = preskoci)
$clubs = @(
  @('zri', 'HSK Zrinjski Mostar', 'Stadion pod Bijelim Brijegom'),
  @('bor', 'FK Borac Banja Luka', 'Banja Luka City Stadium'),
  @('sar', 'FK Sarajevo', 'Asim Ferhatovic Hase Stadium'),
  @('zel', 'FK Zeljeznicar Sarajevo', 'Grbavica Stadium'),
  @('vel', 'FK Velez Mostar', 'Rodjeni Stadium Mostar'),
  @('sir', 'NK Siroki Brijeg', 'Pecara Stadium'),
  @('cel', 'NK Celik Zenica', 'Bilino Polje Stadium'),
  @('rad', 'FK Radnik Bijeljina', 'Bijeljina City Stadium'),
  @('bsk', 'FK BSK Banja Luka', ''),
  @('slo', 'FK Sloga Doboj', 'Stadion Luke Doboj'),
  @('pos', 'HSK Posusje', 'Mokri Dolac Stadium'),
  @('rud', 'FK Rudar Prijedor', 'Gradski stadion Prijedor'),
  @('tuz', 'FK Tuzla City', 'Tusanj City Stadium'),
  @('gos', 'NK GOSK Gabela', 'Perica-Pero Pavlovic Stadium'),
  @('stu', 'FK Stupcanica Olovo', ''),
  @('tos', 'NK TOSK Tesanj', '')
)
function Say($t) { Write-Host ('  ' + $t) }
function Find-Image($query, $size) {
  $u = $api + '?action=query&format=json&generator=search&gsrlimit=1&gsrsearch=' + [uri]::EscapeDataString($query) + '&prop=pageimages&piprop=thumbnail%7Cname&pilicense=any&pithumbsize=' + $size
  $r = Invoke-RestMethod -Uri $u -Headers @{ 'User-Agent' = $ua } -TimeoutSec 25
  if (-not $r.query -or -not $r.query.pages) { return $null }
  $pg = $r.query.pages.PSObject.Properties | Select-Object -First 1 -ExpandProperty Value
  if (-not $pg.thumbnail) { return @{ title = $pg.title; url = '' } }
  return @{ title = $pg.title; url = [string]$pg.thumbnail.source }
}
function Get-DataUrl($url, $file) {
  Invoke-WebRequest -Uri $url -OutFile $file -Headers @{ 'User-Agent' = $ua } -UseBasicParsing -TimeoutSec 40
  $bytes = [IO.File]::ReadAllBytes($file)
  if ($bytes.Length -lt 200 -or $bytes.Length -gt 3MB) { return $null }
  $mime = 'image/png'; if ($bytes[0] -eq 0xFF -and $bytes[1] -eq 0xD8) { $mime = 'image/jpeg' } elseif ($bytes[0] -eq 0x52 -and $bytes[1] -eq 0x49) { $mime = 'image/webp' }
  return 'data:' + $mime + ';base64,' + [Convert]::ToBase64String($bytes)
}
Add-Type -AssemblyName System.Drawing
$fp = 'https://commons.wikimedia.org/wiki/Special:FilePath/'
# navijacke grupe: upit za pretragu slobodnih fotografija na Wikimedia Commons
$fans = @{ zri = 'Ultras Zrinjski Mostar'; bor = 'Lesinari Borac Banja Luka'; sar = 'Horde zla Sarajevo'; zel = 'Manijaci Zeljeznicar'; vel = 'Red Army Velez Mostar'; sir = 'Skripari Siroki Brijeg'; cel = 'Robijasi Celik Zenica' }
# dijelovi dresa kako ih slaze Wikipedijin predlozak "Football kit" (100 x 120 tacaka)
$parts = @(
  @{ k = 'la'; col = 'leftarm'; file = 'Kit left arm'; mask = 'Kit left arm.svg'; x = 0; y = 0; w = 31; h = 59 },
  @{ k = 'b'; col = 'body'; file = 'Kit body'; mask = 'Kit body.svg'; x = 31; y = 0; w = 38; h = 59 },
  @{ k = 'ra'; col = 'rightarm'; file = 'Kit right arm'; mask = 'Kit right arm.svg'; x = 69; y = 0; w = 31; h = 59 },
  @{ k = 'sh'; col = 'shorts'; file = 'Kit shorts'; mask = 'Kit shorts.svg'; x = 0; y = 59; w = 100; h = 36 },
  @{ k = 'so'; col = 'socks'; file = 'Kit socks'; mask = 'Kit socks long.svg'; x = 0; y = 95; w = 100; h = 25 }
)
$maskCache = @{}
function Get-Bytes($url) {
  for ($i = 0; $i -lt 2; $i++) {
    try { $r = Invoke-WebRequest -Uri $url -Headers @{ 'User-Agent' = $ua } -UseBasicParsing -TimeoutSec 40; if ($r.Content -is [byte[]]) { return $r.Content } else { return $null } }
    catch { if ($i -eq 1) { return $null }; Start-Sleep -Seconds 2 }
  }
}
function Get-Bitmap($url) {
  $b = Get-Bytes $url; if (-not $b -or $b.Length -lt 60) { return $null }
  try { $ms = New-Object IO.MemoryStream(, $b); return New-Object Drawing.Bitmap($ms) } catch { return $null }
}
function Get-Param($wt, $name) {
  $m = [regex]::Match($wt, '\|\s*' + [regex]::Escape($name) + '\s*=[ \t]*([^\r\n|}]*)'); if ($m.Success) { return $m.Groups[1].Value.Trim() }; return ''
}
function Parse-Color($v) {
  $v = ([string]$v).Trim().TrimStart('#')
  try { if ($v -match '^([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$') { return [Drawing.ColorTranslator]::FromHtml('#' + $v) }; $c = [Drawing.Color]::FromName($v); if ($c.IsKnownColor) { return $c } } catch { }
  return [Drawing.Color]::White
}
function Get-Wikitext($title) {
  $u = $api + '?action=parse&format=json&prop=wikitext&section=0&redirects=1&page=' + [uri]::EscapeDataString($title)
  try { $r = Invoke-RestMethod -Uri $u -Headers @{ 'User-Agent' = $ua } -TimeoutSec 25; return [string]$r.parse.wikitext.'*' } catch { return '' }
}
# slaze sliku dresa iz parametara infokutije (boje i uzorci s Wikimedia Commons); n = 1 domaci, 2 gostujuci
function Make-Kit($wt, $n) {
  if (-not (Get-Param $wt ('body' + $n))) { return $null }
  $bmp = New-Object Drawing.Bitmap(100, 120, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [Drawing.Graphics]::FromImage($bmp); $g.Clear([Drawing.Color]::Transparent)
  foreach ($p in $parts) {
    $br = New-Object Drawing.SolidBrush((Parse-Color (Get-Param $wt ($p.col + $n)))); $g.FillRectangle($br, $p.x, $p.y, $p.w, $p.h); $br.Dispose()
    $pat = Get-Param $wt ('pattern_' + $p.k + $n)
    if ($pat) { $pb = Get-Bitmap ($fp + [uri]::EscapeDataString(($p.file + $pat + '.png').Replace(' ', '_'))); if ($pb) { $g.DrawImage($pb, $p.x, $p.y, $p.w, $p.h); $pb.Dispose() } }
    if (-not $maskCache.ContainsKey($p.mask)) { $maskCache[$p.mask] = Get-Bitmap ($fp + [uri]::EscapeDataString($p.mask.Replace(' ', '_')) + '?width=' + $p.w) }
    $mk = $maskCache[$p.mask]
    if ($mk) {
      $g.DrawImage($mk, $p.x, $p.y, $p.w, $p.h); $g.Flush()
      for ($yy = 0; $yy -lt $p.h -and $yy -lt $mk.Height; $yy++) { for ($xx = 0; $xx -lt $p.w -and $xx -lt $mk.Width; $xx++) { $mp = $mk.GetPixel($xx, $yy); if ($mp.A -gt 200 -and $mp.R -gt 236 -and $mp.G -gt 236 -and $mp.B -gt 236) { $bmp.SetPixel($p.x + $xx, $p.y + $yy, [Drawing.Color]::Transparent) } } }
    }
  }
  $g.Dispose(); return $bmp
}
function Save-Kit($bmp, $file) {
  $big = New-Object Drawing.Bitmap(400, 480, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g2 = [Drawing.Graphics]::FromImage($big); $g2.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic; $g2.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g2.DrawImage($bmp, 0, 0, 400, 480); $g2.Dispose(); $big.Save($file, [Drawing.Imaging.ImageFormat]::Png); $big.Dispose()
  return 'data:image/png;base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($file))
}
function Find-Commons($query) {
  $u = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=5&gsrsearch=' + [uri]::EscapeDataString($query) + '&prop=imageinfo&iiprop=url%7Cmime&iiurlwidth=1024'
  $r = Invoke-RestMethod -Uri $u -Headers @{ 'User-Agent' = $ua } -TimeoutSec 25
  if (-not $r.query -or -not $r.query.pages) { return $null }
  $pgs = $r.query.pages.PSObject.Properties | ForEach-Object { $_.Value } | Sort-Object index
  foreach ($pg in $pgs) { $ii = $pg.imageinfo | Select-Object -First 1; if ($ii -and $ii.mime -match 'jpeg|png' -and $ii.thumburl) { return @{ title = $pg.title; url = [string]$ii.thumburl } } }
  return $null
}
try {
  Write-Host ''; Write-Host '  PREMIJER MANAGER BiH - preuzimanje slika s Wikipedije' -ForegroundColor Yellow; Write-Host ''
  $out = $env:PM_OUT; if (-not $out) { $out = Join-Path ([Environment]::GetFolderPath('Desktop')) 'PremijerManager-slike' }
  New-Item -ItemType Directory -Path $out -Force | Out-Null
  $images = [ordered]@{}; $report = @()
  foreach ($c in $clubs) {
    $id = $c[0]
    $clubTitle = ''
    foreach ($kind in @('crest', 'stad')) {
      $q = if ($kind -eq 'crest') { $c[1] + ' football club' } else { $c[2] }
      if (-not $q) { continue }
      try {
        $f = Find-Image $q $(if ($kind -eq 'crest') { 512 } else { 1280 })
        if ($kind -eq 'crest' -and $f) { $clubTitle = $f.title }
        if ($f -and $f.url) {
          $ext = if ($f.url -match '\.jpe?g$') { 'jpg' } else { 'png' }
          $file = Join-Path $out ($kind + '_' + $id + '.' + $ext)
          $d = Get-DataUrl $f.url $file
          if ($d) { $images[$kind + ':' + $id] = $d; $report += ('OK    ' + $kind.PadRight(6) + $id.PadRight(5) + $f.title); Say ('OK    ' + $kind.PadRight(6) + $id.PadRight(5) + $f.title) }
          else { $report += ('PREVELIKO ILI PRAZNO ' + $kind + ' ' + $id); Say ('--    ' + $kind.PadRight(6) + $id.PadRight(5) + 'slika nije upotrebljiva') }
        } else { $t = if ($f) { $f.title } else { 'nista nije nadjeno' }; $report += ('NEMA  ' + $kind.PadRight(6) + $id.PadRight(5) + $t); Say ('NEMA  ' + $kind.PadRight(6) + $id.PadRight(5) + $t) }
      } catch { $report += ('GRESKA ' + $kind + ' ' + $id + ' ' + $_.Exception.Message); Say ('GRESKA ' + $kind.PadRight(6) + $id.PadRight(5) + $_.Exception.Message) }
      Start-Sleep -Milliseconds 350
    }
    # dresovi iz infokutije na Wikipediji
    if ($clubTitle) {
      try {
        $wt = Get-Wikitext $clubTitle
        foreach ($n in 1, 2) {
          $kb = Make-Kit $wt $n
          if ($kb) {
            $key = $(if ($n -eq 1) { 'kit' } else { 'kit2' }); $file = Join-Path $out ($key + '_' + $id + '.png')
            if ($env:PM_CI -and $id -eq 'zri' -and $n -eq 1) { $ms2 = New-Object IO.MemoryStream; $kb.Save($ms2, [Drawing.Imaging.ImageFormat]::Png); Write-Host ('KITB64 ' + [Convert]::ToBase64String($ms2.ToArray())) }
            $images[$key + ':' + $id] = Save-Kit $kb $file; $kb.Dispose()
            $line = 'OK    ' + $key.PadRight(6) + $id.PadRight(5) + 'dres ' + $(if ($n -eq 1) { 'domaci' } else { 'gostujuci' }) + ' (' + (Get-Param $wt ('pattern_b' + $n)) + ')'; $report += $line; Say $line
          } else { $line = 'NEMA  ' + $(if ($n -eq 1) { 'kit' } else { 'kit2' }).PadRight(6) + $id.PadRight(5) + 'nema podataka o dresu'; $report += $line; Say $line }
        }
      } catch { $line = 'GRESKA kit ' + $id + ' ' + $_.Exception.Message; $report += $line; Say $line }
    }
    # navijacko obiljezje: prva slobodna fotografija s Wikimedia Commons
    if ($fans.ContainsKey($id)) {
      try {
        $ff = Find-Commons $fans[$id]
        if ($ff) { $ext = if ($ff.url -match '\.png$') { 'png' } else { 'jpg' }; $file = Join-Path $out ('fan_' + $id + '.' + $ext); $d = Get-DataUrl $ff.url $file; if ($d) { $images['fan:' + $id] = $d; $line = 'OK    fan   ' + $id.PadRight(5) + $ff.title; $report += $line; Say $line } }
        else { $line = 'NEMA  fan   ' + $id.PadRight(5) + $fans[$id]; $report += $line; Say $line }
      } catch { $line = 'GRESKA fan ' + $id + ' ' + $_.Exception.Message; $report += $line; Say $line }
    }
  }
  if ($images.Count -eq 0) { throw 'Nijedna slika nije preuzeta. Provjeri internet vezu.' }
  $pack = [ordered]@{ pack = 'premijer-manager-bih'; v = 1; images = $images }
  $json = Join-Path $out 'premijer-manager-slike-s-wikipedije.json'
  [IO.File]::WriteAllText($json, ($pack | ConvertTo-Json -Depth 4 -Compress), (New-Object Text.UTF8Encoding($false)))
  [IO.File]::WriteAllLines((Join-Path $out 'izvjestaj.txt'), $report)
  Write-Host ''; Say ('Preuzeto slika: ' + $images.Count); Say ('Mapa: ' + $out); Say 'U igri: naslovni meni, "Uvezi paket podataka", pa izaberi premijer-manager-slike-s-wikipedije.json'
  Say 'Pregledaj slike u mapi: pretraga ponekad nadje pogresnu stranicu. Pogresnu sliku zamijeni rucno u igri (Baza slika).'
  exit 0
} catch {
  Write-Host ''; Write-Host ('  GRESKA: ' + $_.Exception.Message) -ForegroundColor Red; exit 1
}
