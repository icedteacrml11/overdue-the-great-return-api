# Renders each diagram source (docs/diagrams/src/<name>.html) to docs/diagrams/<name>.png
# with headless Microsoft Edge. Usage, from the repository root:
#   powershell -ExecutionPolicy Bypass -File docs/diagrams/src/render.ps1 architecture class
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Names)

$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$src = $PSScriptRoot
$out = Split-Path $src -Parent
# Canvas size of each diagram (width, height in CSS pixels).
$sizes = @{ architecture = '1400,900'; class = '1500,790'; activity = '1420,1000'; sequence = '1440,1140' }

foreach ($name in $Names) {
  $html = Join-Path $src "$name.html"
  $png = Join-Path $out "$name.png"
  $url = 'file:///' + ($html -replace '\\', '/')
  & $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 `
    "--window-size=$($sizes[$name])" "--screenshot=$png" $url 2>$null | Out-Null
  Write-Output "rendered $png"
}
