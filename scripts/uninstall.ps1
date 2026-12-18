<#
.SYNOPSIS
  Remove ONLY Presentation Architect resources from Claude (Windows). Repository and output are kept.
#>
[CmdletBinding()]
param([switch]$KeepDesktop, [switch]$Force, [switch]$DryRun)
$PaHome = Split-Path -Parent $PSScriptRoot
$a = @((Join-Path $PaHome 'scripts/install.mjs'), 'uninstall')
if ($KeepDesktop) { $a += '--keep-desktop' }; if ($Force) { $a += '--force' }; if ($DryRun) { $a += '--dry-run' }
& node @a
exit $LASTEXITCODE
