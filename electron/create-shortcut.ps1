$ErrorActionPreference = "Stop"

# Creates a stable Desktop + Start Menu shortcut for the portable Hisably.exe.
# The portable exe extracts itself to a temp folder on each launch, so a normal
# shortcut pointing at the temp path breaks. This script instead points the
# shortcut at the real exe file sitting next to this script.

$appDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$exe = Join-Path $appDir "Hisably-Windows.exe"
if (-not (Test-Path $exe)) {
    # Fall back to the exe name used by electron-builder portable builds.
    $candidate = Get-ChildItem -Path $appDir -Filter "*.exe" | Select-Object -First 1
    if ($candidate) { $exe = $candidate.FullName }
}
if (-not (Test-Path $exe)) {
    Write-Host "Hisably exe not found next to this script: $appDir" -ForegroundColor Red
    Read-Host "Press Enter to close"
    exit 1
}

$shell = New-Object -ComObject WScript.Shell

function New-HisablyShortcut($linkPath) {
    $shortcut = $shell.CreateShortcut($linkPath)
    $shortcut.TargetPath = $exe
    $shortcut.WorkingDirectory = $appDir
    $shortcut.Description = "Hisably — আমার সম্পূর্ণ টাকার হিসাব"
    $shortcut.IconLocation = "$exe,0"
    $shortcut.Save()
}

$desktop = [Environment]::GetFolderPath("Desktop")
New-HisablyShortcut (Join-Path $desktop "Hisably.lnk")

$startMenu = Join-Path ([Environment]::GetFolderPath("StartMenu")) "Programs"
New-HisablyShortcut (Join-Path $startMenu "Hisably.lnk")

Write-Host ""
Write-Host "Done! Hisably shortcut has been created on your Desktop." -ForegroundColor Green
Write-Host "Now double-click the Hisably icon on Desktop to open the app."
Read-Host "Press Enter to close"
