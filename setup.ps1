$ErrorActionPreference = 'Stop'
$repo = 'https://github.com/delight0517/BigBrother-System.git'
$installRoot = Join-Path $env:LOCALAPPDATA 'Programs\BigBrotherSystem'
$binRoot = Join-Path $env:LOCALAPPDATA 'BigBrotherSystem\bin'
$target = Join-Path $installRoot 'current'
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git is required. Install Git for Windows, then rerun setup.' }
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw 'Node.js 22.12 or later is required. Install it, then rerun setup.' }
$version = [version]((& node --version).Trim().TrimStart('v'))
if ($version -lt [version]'22.12') { throw 'Node.js 22.12 or later is required.' }
New-Item -ItemType Directory -Force -Path $installRoot,$binRoot | Out-Null
$stage = Join-Path $installRoot ('stage-' + [guid]::NewGuid().ToString('N'))
$backup = Join-Path $installRoot ('backup-' + [guid]::NewGuid().ToString('N'))
$targetMoved = $false
try {
  git clone --depth 1 $repo $stage
  if ($LASTEXITCODE -ne 0) { throw 'Unable to download BBS source.' }
  if (Test-Path -LiteralPath $target) { Move-Item -LiteralPath $target -Destination $backup; $targetMoved = $true }
  Move-Item -LiteralPath $stage -Destination $target
  $shim = Join-Path $binRoot 'bbs.cmd'
  Set-Content -LiteralPath $shim -Encoding Ascii -Value "@echo off`r`nnode `"$target\src\cli.mjs`" %*`r`n"
  if (-not $env:BBS_NO_PATH_UPDATE) {
    $userPath = [Environment]::GetEnvironmentVariable('Path','User')
    if (($userPath -split ';') -notcontains $binRoot) { [Environment]::SetEnvironmentVariable('Path',(($userPath.TrimEnd(';')+';'+$binRoot).TrimStart(';')),'User') }
  }
  if (Test-Path -LiteralPath $backup) { Remove-Item -LiteralPath $backup -Recurse -Force }
  Write-Host 'BBS installed for this Windows user. Open a new terminal and run: bbs help'
} catch {
  if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
  if ($targetMoved -and (Test-Path -LiteralPath $backup)) { Move-Item -LiteralPath $backup -Destination $target }
  if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
  throw
}
