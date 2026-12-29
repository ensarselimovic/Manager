@echo off
rem Premijer manager BiH: preuzima grbove klubova i fotografije stadiona s Wikipedije i pravi paket za uvoz u igru.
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
try {
  Write-Host ''; Write-Host '  PREMIJER MANAGER BiH - preuzimanje slika s Wikipedije' -ForegroundColor Yellow; Write-Host ''
  $out = $env:PM_OUT; if (-not $out) { $out = Join-Path ([Environment]::GetFolderPath('Desktop')) 'PremijerManager-slike' }
  New-Item -ItemType Directory -Path $out -Force | Out-Null
  $images = [ordered]@{}; $report = @()
  foreach ($c in $clubs) {
    $id = $c[0]
    foreach ($kind in @('crest', 'stad')) {
      $q = if ($kind -eq 'crest') { $c[1] + ' football club' } else { $c[2] }
      if (-not $q) { continue }
      try {
        $f = Find-Image $q $(if ($kind -eq 'crest') { 512 } else { 1280 })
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
