@echo off
rem Premijer manager BiH: instalira ili azurira igru na zadnje izdanje s GitHuba i pokrece je.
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
  if (-not $env:PM_NOSTART) { Say 'Pokrecem igru...'; Start-Process -FilePath $exe -WorkingDirectory $dir }
  exit 0
} catch {
  Write-Host ''; Write-Host ('  GRESKA: ' + $_.Exception.Message) -ForegroundColor Red; Write-Host ''
  exit 1
}
