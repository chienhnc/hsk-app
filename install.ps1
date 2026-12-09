# One-line installer for HocHSK (Windows x64)
# Usage: irm https://raw.githubusercontent.com/chienhnc/hsk-app/main/install.ps1 | iex

$ErrorActionPreference = "Stop"

$Repo = "chienhnc/hsk-app"
$ReleaseApi = "https://api.github.com/repos/$Repo/releases/latest"
$Headers = @{ "User-Agent" = "HocHSK-Installer" }

Write-Host "Fetching latest HocHSK release from GitHub..." -ForegroundColor Cyan
$release = Invoke-RestMethod -Uri $ReleaseApi -Headers $Headers

$asset = $release.assets | Where-Object { $_.name -match '-setup\.exe$' } | Select-Object -First 1
if (-not $asset) {
    $asset = $release.assets | Where-Object { $_.name -match '\.exe$' } | Select-Object -First 1
}
if (-not $asset) {
    throw "No Windows installer (.exe) found in latest release $($release.tag_name)."
}

$tempDir = Join-Path $env:TEMP "HocHSK-Setup"
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null
$installerPath = Join-Path $tempDir $asset.name

Write-Host "Downloading $($asset.name) ($($release.tag_name))..." -ForegroundColor Cyan
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $installerPath -Headers $Headers -UseBasicParsing

Write-Host "Launching installer: $installerPath" -ForegroundColor Green
Start-Process -FilePath $installerPath
