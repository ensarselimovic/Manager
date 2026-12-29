@echo off
rem Premijer manager BiH: jedna skripta za sve. Instalira ili azurira igru, prvi put preuzme grbove, dresove i stadione s Wikipedije, pa pokrene igru.
rem Sacuvana igra i slike se ne diraju (nalaze se u %APPDATA%\Premijer manager BiH), a prije azuriranja se pravi i rezervna kopija.
setlocal
set "PM_SELF=%~f0"
set "PM_DIR=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$c=[IO.File]::ReadAllText($env:PM_SELF); $p=[regex]::Split($c,'(?m)^#PS#\r?$'); Invoke-Expression $p[1]"
set "PM_RC=%ERRORLEVEL%"
if not defined PM_CI if not "%PM_RC%"=="0" pause
exit /b %PM_RC%
#PS#
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$repo = 'ensarselimovic/Manager'; $exeName = 'Premijer manager BiH.exe'; $zipName = 'PremijerManagerBiH-win64.zip'
function Say($t) { Write-Host ('  ' + $t) }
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
function Get-Pictures {
  Write-Host ''; Say 'Preuzimam grbove, dresove i stadione s Wikipedije (samo prvi put, par minuta)...'
  $out = Join-Path (Join-Path $env:APPDATA 'Premijer manager BiH') 'slike'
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
  Write-Host ''; Say ('Preuzeto slika: ' + $images.Count); Say ('Mapa: ' + $out); Say 'Igra ce ih sama uvesti pri pokretanju. Rucno ubacene slike ostaju.'
  Say 'Pogresnu sliku zamijeni rucno u igri (Baza slika).'
}
try {
  Write-Host ''; Write-Host '  PREMIJER MANAGER BiH - azuriranje' -ForegroundColor Yellow; Write-Host ''
  $self = $env:PM_SELF; $here = $env:PM_DIR.TrimEnd('\')
  # Ako je skripta u mapi igre, azurira tu mapu. Inace instalira u korisnicki profil.
  if (Test-Path (Join-Path $here $exeName)) { $dir = $here } else { $dir = Join-Path $env:LOCALAPPDATA 'Programs\PremijerManagerBiH' }
  $exe = Join-Path $dir $exeName; $verFile = Join-Path $dir 'verzija.txt'
  $have = ''; if ((Test-Path $verFile) -and (Test-Path $exe)) { $have = (Get-Content $verFile -TotalCount 1).Trim() }
  $tag = ''; $url = ''
  try {
    $h = @{ 'User-Agent' = 'PremijerManagerBiH'; 'Accept' = 'application/vnd.github+json' }; if ($env:GH_TOKEN) { $h['Authorization'] = 'Bearer ' + $env:GH_TOKEN }
    $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/$repo/releases/latest" -Headers $h -TimeoutSec 20
    $tag = [string]$rel.tag_name; $as = $rel.assets | Where-Object { $_.name -eq $zipName } | Select-Object -First 1
    if ($as) { $url = [string]$as.browser_download_url }
  } catch { Say ('Ne mogu provjeriti zadnje izdanje: ' + $_.Exception.Message) }
  if ($tag -and $url -and ($url -notlike "https://github.com/$repo/releases/download/*")) { throw 'Neocekivana adresa za preuzimanje.' }
  if (-not $tag -or -not $url) {
    if (Test-Path $exe) { Say 'Pokrecem verziju koja je vec instalirana.' } else { throw 'Nema interneta ili izdanja, a igra jos nije instalirana.' }
  } elseif ($tag -eq $have) {
    Say "Vec imas zadnju verziju ($tag)."
  } else {
    if ($have) { Say "Instalirano: $have. Novo izdanje: $tag." } else { Say "Instaliram izdanje $tag u $dir" }
    Get-Process | Where-Object { $_.Path -and $_.Path -eq $exe } | ForEach-Object { Say 'Zatvaram igru koja je pokrenuta...'; $_ | Stop-Process -Force }
    Start-Sleep -Milliseconds 800
    # rezervna kopija baze (sacuvana igra, grbovi, dresovi)
    $data = Join-Path $env:APPDATA 'Premijer manager BiH'
    if (Test-Path $data) {
      $bak = Join-Path $env:APPDATA 'Premijer manager BiH - rezervna kopija'
      Say 'Pravim rezervnu kopiju baze...'
      & robocopy $data $bak /MIR /XD Cache 'Code Cache' GPUCache DawnCache DawnGraphiteCache DawnWebGPUCache live live.tmp /R:1 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
      if ($LASTEXITCODE -ge 8) { throw 'Rezervna kopija baze nije uspjela, prekidam da nista ne pokvarim.' }
    }
    $tmp = Join-Path $env:TEMP ('pmbih_' + [Guid]::NewGuid().ToString('N')); New-Item -ItemType Directory -Path $tmp | Out-Null
    $zip = Join-Path $tmp $zipName
    Say 'Preuzimam (oko 160 MB)...'
    $curl = Join-Path $env:SystemRoot 'System32\curl.exe'
    if (Test-Path $curl) { & $curl -L --fail --silent --show-error -o $zip $url; if ($LASTEXITCODE -ne 0) { throw 'Preuzimanje nije uspjelo.' } } else { Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing }
    if ((Get-Item $zip).Length -lt 50MB) { throw 'Preuzeta datoteka je premala, prekidam.' }
    Say 'Raspakujem...'
    $ex = Join-Path $tmp 'x'; New-Item -ItemType Directory -Path $ex | Out-Null
    $tar = Join-Path $env:SystemRoot 'System32\tar.exe'; $ok = $false
    if (Test-Path $tar) { & $tar -xf $zip -C $ex; if ($LASTEXITCODE -eq 0) { $ok = $true } }
    if (-not $ok) { Expand-Archive -Path $zip -DestinationPath $ex -Force }
    $newExe = Get-ChildItem -Path $ex -Recurse -Filter $exeName | Select-Object -First 1
    if (-not $newExe) { throw 'U paketu nema igre.' }
    $src = $newExe.DirectoryName
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
    Say 'Kopiram novu verziju...'
    & robocopy $src $dir /MIR /XF 'Azuriraj.bat' 'verzija.txt' /R:2 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw 'Kopiranje nije uspjelo. Zatvori igru i pokusaj ponovo.' }
    Get-ChildItem -Path $dir -Recurse -File | Unblock-File -ErrorAction SilentlyContinue
    Set-Content -Path $verFile -Value $tag -Encoding ASCII
    $mine = Join-Path $dir 'Azuriraj.bat'
    if ($self -ne $mine) { Copy-Item -Path $self -Destination $mine -Force }
    Remove-Item -Path $tmp -Recurse -Force -ErrorAction SilentlyContinue
    try {
      $ws = New-Object -ComObject WScript.Shell; $desk = [Environment]::GetFolderPath('Desktop')
      $l = $ws.CreateShortcut((Join-Path $desk 'Premijer manager BiH.lnk')); $l.TargetPath = $mine; $l.WorkingDirectory = $dir; $l.IconLocation = "$exe,0"; $l.WindowStyle = 7; $l.Description = 'Azurira i pokrece igru'; $l.Save()
    } catch { Say 'Precica na radnoj povrsini nije napravljena.' }
    Say "Gotovo: $tag."
  }
  # slike s Wikipedije: prvi put, nakon 60 dana ili kad je postavljeno PM_SLIKE=1
  if (-not $env:PM_NOIMG) {
    $pk = Join-Path (Join-Path (Join-Path $env:APPDATA 'Premijer manager BiH') 'slike') 'premijer-manager-slike-s-wikipedije.json'
    if ($env:PM_SLIKE -or -not (Test-Path $pk) -or ((Get-Item $pk).LastWriteTime -lt (Get-Date).AddDays(-60))) { try { Get-Pictures } catch { Say ('Slike nisu preuzete: ' + $_.Exception.Message) } }
  }
  if (-not $env:PM_NOSTART) { Say 'Pokrecem igru...'; Start-Process -FilePath $exe -WorkingDirectory $dir }
  exit 0
} catch {
  Write-Host ''; Write-Host ('  GRESKA: ' + $_.Exception.Message) -ForegroundColor Red; Write-Host ''
  exit 1
}
