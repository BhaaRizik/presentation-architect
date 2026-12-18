<#
.SYNOPSIS
  Update Presentation Architect from Git and refresh the Claude installation (Windows).
#>
[CmdletBinding()]
param([switch]$Copy, [switch]$NoDesktop)
$ErrorActionPreference = 'Stop'
$PaHome = Split-Path -Parent $PSScriptRoot
Set-Location $PaHome
$before = (& git rev-parse HEAD).Trim()
& git remote get-url origin *> $null
if ($LASTEXITCODE -eq 0) {
  $dirty = & git status --porcelain --untracked-files=no
  if ($dirty) { Write-Error "Local changes present - commit or stash them before syncing."; exit 1 }
  Write-Host "== git pull --ff-only"
  & git pull --ff-only
  if ($LASTEXITCODE -ne 0) { Write-Error "git pull failed"; exit 1 }
}
$after = (& git rev-parse HEAD).Trim()
$changed = @()
if ($before -ne $after) { $changed = & git diff --name-only $before $after }
if (($changed -contains 'package-lock.json') -or -not (Test-Path node_modules)) {
  Write-Host "== npm ci"; & npm ci --no-audit --no-fund
}
& npx playwright install chromium
$a = @('scripts/install.mjs', 'install')
if ($Copy) { $a += '--copy' }; if ($NoDesktop) { $a += '--no-desktop' }
& node @a
Write-Host "== Synced to $(& git log -1 --format='%h %s')"
