<#
.SYNOPSIS
  Presentation Architect installer for Windows (PowerShell 5.1+ or 7+).
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\scripts\install.ps1
  powershell -ExecutionPolicy Bypass -File .\scripts\install.ps1 -Copy -NoDesktop
#>
[CmdletBinding()]
param([switch]$Copy, [switch]$Force, [switch]$NoDesktop, [switch]$DryRun, [switch]$SkipNpm, [switch]$SkipBrowser)
$ErrorActionPreference = 'Stop'
$PaHome = Split-Path -Parent $PSScriptRoot
Set-Location $PaHome
Write-Host "== Presentation Architect installer ($PaHome)"

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { Write-Error "Node.js >= 20.11 is required. Install the LTS from https://nodejs.org or: winget install OpenJS.NodeJS.LTS"; exit 1 }
& node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>20||(a===20&&b>=11)?0:1)"
if ($LASTEXITCODE -ne 0) { Write-Error "Node.js >= 20.11 required (found $(node --version))"; exit 1 }

if (-not $SkipNpm) {
  Write-Host "== Installing engine dependencies (npm ci)"
  & npm ci --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { Write-Error "npm ci failed"; exit 1 }
}
if (-not $SkipBrowser) {
  Write-Host "== Ensuring Playwright Chromium (rendering, QA, PDF)"
  & npx playwright install chromium
  if ($LASTEXITCODE -ne 0) { Write-Warning "Chromium download failed; the engine will try installed Chrome/Edge (set PA_BROWSER_CHANNEL=msedge)." }
}

Write-Host "== Installing pa-* agents and skills into Claude Code"
$a = @('scripts/install.mjs', 'install')
if ($Copy) { $a += '--copy' }; if ($Force) { $a += '--force' }; if ($NoDesktop) { $a += '--no-desktop' }; if ($DryRun) { $a += '--dry-run' }
& node @a
$rc = $LASTEXITCODE
Write-Host "== Doctor"
& node engine/bin/pa.mjs doctor
exit $rc
