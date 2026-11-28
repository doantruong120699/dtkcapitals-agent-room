<#
.SYNOPSIS
  Start Agent Room on Windows: backend (FastAPI :5177) + frontend (Vite :5173).

.DESCRIPTION
  Windows counterpart of start.sh. Runs both processes in this console;
  press Ctrl+C to stop both.

  -Reload enables uvicorn --reload. It is off by default on Windows because
  uvicorn's reloader switches to the selector event loop, which cannot spawn
  subprocesses - the backend then fails to start the Claude CLI and bd.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File agent-room\start.ps1
  powershell -ExecutionPolicy Bypass -File agent-room\start.ps1 -Install
#>
param(
    [switch]$Reload,   # uvicorn --reload (breaks agent spawning on Windows)
    [switch]$Install   # pip install -r requirements.txt / npm install first
)

$ErrorActionPreference = 'Stop'
$Root     = $PSScriptRoot
$Backend  = Join-Path $Root 'backend'
$Frontend = Join-Path $Root 'frontend'

function Require($name, $hint) {
    if (-not (Get-Command $name -ErrorAction SilentlyContinue)) {
        Write-Host "x $name not found. $hint" -ForegroundColor Red
        exit 1
    }
}

# Prefer the backend virtualenv if there is one.
$Python = 'python'
foreach ($venv in @('.venv', 'venv')) {
    $candidate = Join-Path $Backend "$venv\Scripts\python.exe"
    if (Test-Path $candidate) { $Python = $candidate; break }
}
if ($Python -eq 'python') { Require 'python' 'Install Python 3.11+ (winget install Python.Python.3.12).' }
Require 'npm'    'Install Node.js (run setup-agents-windows.ps1).'
Require 'claude' 'Install the Claude CLI: npm install -g @anthropic-ai/claude-code'
Require 'bd'     'Install Beads: npm install -g @beads/bd'

if ($Install) {
    Write-Host '> Installing backend dependencies...' -ForegroundColor Yellow
    & $Python -m pip install -r (Join-Path $Backend 'requirements.txt')
    Write-Host '> Installing frontend dependencies...' -ForegroundColor Yellow
    Push-Location $Frontend; npm install; Pop-Location
}
if (-not (Test-Path (Join-Path $Frontend 'node_modules'))) {
    Write-Host '> frontend\node_modules missing - running npm install...' -ForegroundColor Yellow
    Push-Location $Frontend; npm install; Pop-Location
}

$uvicornArgs = @('-m', 'uvicorn', 'app.main:app', '--host', '0.0.0.0', '--port', '5177')
if ($Reload) {
    Write-Host '! --reload on Windows: spawning agents (claude/bd) will fail.' -ForegroundColor Yellow
    $uvicornArgs += '--reload'
}

Write-Host 'Starting dtkcapitals-agent-room...'
Write-Host 'Backend:  http://localhost:5177'
Write-Host 'Frontend: http://localhost:5173'

$be = Start-Process -FilePath $Python -ArgumentList $uvicornArgs `
        -WorkingDirectory $Backend -NoNewWindow -PassThru
$fe = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', 'npm run dev' `
        -WorkingDirectory $Frontend -NoNewWindow -PassThru

try {
    # Return as soon as either process exits (or the user presses Ctrl+C).
    while (-not $be.HasExited -and -not $fe.HasExited) { Start-Sleep -Milliseconds 500 }
    if ($be.HasExited) { Write-Host "Backend exited (code $($be.ExitCode))." -ForegroundColor Red }
    if ($fe.HasExited) { Write-Host "Frontend exited (code $($fe.ExitCode))." -ForegroundColor Red }
}
finally {
    # Kill each process tree (npm -> node, uvicorn workers).
    foreach ($p in @($be, $fe)) {
        if ($p -and -not $p.HasExited) {
            & taskkill.exe /PID $p.Id /T /F 2>&1 | Out-Null
        }
    }
    Write-Host 'Agent Room stopped.'
}
