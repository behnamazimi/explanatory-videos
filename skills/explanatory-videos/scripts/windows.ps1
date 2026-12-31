# The same as `nv`, for Windows without a Unix shell. Started by nv.cmd.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue' # the progress bar makes downloads many times slower
$base = if ($env:EXPLANATORY_VIDEOS_HOME) { $env:EXPLANATORY_VIDEOS_HOME } else { Join-Path $HOME '.explanatory-videos' }
$private = Join-Path $base 'node'

function Stop-With($message) {
  [Console]::Error.WriteLine($message)
  exit 1
}
function Test-Node {
  if (-not (Get-Command npm -ErrorAction SilentlyContinue)) { return $false }
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { return $false }
  try { return [int]((& node -v) -replace '^v(\d+).*', '$1') -ge 20 } catch { return $false }
}
function Find-Node {
  if (Test-Node) { return $true }
  $path = $env:PATH
  foreach ($dir in $private, "$env:ProgramFiles\nodejs", "$env:LOCALAPPDATA\Volta\bin", $env:NVM_SYMLINK) {
    if (-not $dir -or -not (Test-Path $dir)) { continue }
    $env:PATH = $dir + [IO.Path]::PathSeparator + $path
    if (Test-Node) { return $true }
  }
  $env:PATH = $path
  return $false
}
function Get-Node {
  $cpu = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
  $cpu = switch ($cpu) { 'AMD64' { 'x64' } 'ARM64' { 'arm64' } default { Stop-With "This skill needs 64-bit Windows." } }
  $mirror = if ($env:NODEJS_ORG_MIRROR) { $env:NODEJS_ORG_MIRROR } else { 'https://nodejs.org/dist' }
  $from = "$mirror/latest-v22.x"
  $tmp = Join-Path $base 'node-download'
  try {
    if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
    New-Item $tmp -ItemType Directory -Force | Out-Null
  } catch {
    Stop-With "Can't write to $base. If you run in a sandbox, ask for permission to write there, or set EXPLANATORY_VIDEOS_HOME to a folder that is allowed."
  }
  try {
    Write-Output 'Downloading Node.js (about 35 MB)...'
    try {
      [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
      Invoke-WebRequest "$from/SHASUMS256.txt" -OutFile "$tmp/sums" -UseBasicParsing
      $line = @(Get-Content "$tmp/sums" | Where-Object { $_ -like "*-win-$cpu.zip" })[0]
      $sum, $file = $line -split '\s+'
      Invoke-WebRequest "$from/$file" -OutFile "$tmp/$file" -UseBasicParsing
    } catch {
      Stop-With "Couldn't download Node.js from $from. Check the internet connection. If you run in a sandbox, ask for network access. Or ask the user to install Node.js 20 or later from https://nodejs.org."
    }
    if ((Get-FileHash "$tmp/$file" -Algorithm SHA256).Hash -ne $sum) { Stop-With 'The download is damaged. Run this again.' }
    Expand-Archive "$tmp/$file" "$tmp/out"
    if (Test-Path $private) { Remove-Item $private -Recurse -Force }
    Move-Item (Join-Path "$tmp/out" ($file -replace '\.zip$', '')) $private
  } finally {
    Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
  }
  if (-not (Find-Node)) { Stop-With "The downloaded Node.js doesn't start. This Windows may be too old for it: it needs Windows 10 or later." }
  Write-Output "Node.js $(& node -v) is ready in $private. Nothing else on the computer changed."
}

if ($args[0] -eq 'node') {
  if (Find-Node) { Write-Output "Node.js $(& node -v) is already here." } else { Get-Node }
  exit 0
}
if (-not (Find-Node)) {
  Stop-With "Node.js 20 or later (with npm) is missing.`nAsk the user if you may download it: about 35 MB, only into $base, no administrator rights needed. Then run: nv node"
}
& node (Join-Path $PSScriptRoot 'nv.mjs') @args
exit $LASTEXITCODE
