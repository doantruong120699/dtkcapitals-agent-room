<#
.SYNOPSIS
  Install AI agent prerequisites on Windows 10/11 (x64 & ARM64).

.DESCRIPTION
  Windows counterpart of setup-agents-mac.sh / setup-agents-linux.sh.
  Installs, if missing: Node.js LTS, Dolt, Beads (bd), GitHub CLI (gh),
  Claude CLI; then initializes Beads in this repo and prints versions.
  Uses winget (App Installer, built into Windows 10 1809+ / 11).
  https://github.com/steveyegge/beads

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File setup-agents-windows.ps1
#>

$ErrorActionPreference = 'Stop'

function Info($msg)  { Write-Host "OK  $msg" -ForegroundColor Green }
function Warn($msg)  { Write-Host "!   $msg" -ForegroundColor Yellow }
function Fail($msg)  { Write-Host "X   $msg" -ForegroundColor Red }

function Has($name) { [bool](Get-Command $name -ErrorAction SilentlyContinue) }

# winget installs update PATH in the registry, not in this session - reload it.
function Refresh-Path {
    $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $user    = [Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = "$machine;$user"
}

function First-Line($cmd, [string[]]$cmdArgs) {
    try { (& $cmd @cmdArgs 2>$null | Select-Object -First 1) } catch { 'unknown' }
}

function Winget-Install($id, $name, $manualUrl) {
    if (-not (Has 'winget')) {
        Fail "winget not found - install $name manually: $manualUrl"
        Fail "(or install 'App Installer' from the Microsoft Store to get winget)"
        return $false
    }
    Warn "$name not found. Installing via winget ($id)..."
    winget install --id $id -e --source winget --accept-package-agreements --accept-source-agreements --silent | Out-Host
    if ($LASTEXITCODE -ne 0) {
        Fail "winget could not install $name - install manually: $manualUrl"
        return $false
    }
    Refresh-Path
    return $true
}

$Arch = $env:PROCESSOR_ARCHITECTURE
Write-Host "=== AI Agent Team Setup (Windows $Arch) ==="
Write-Host ''

# ------------------------------------------------------------------
# 1. Node.js
# ------------------------------------------------------------------
if (Has 'node') {
    Info "Node.js $(node --version)"
} else {
    if ((Winget-Install 'OpenJS.NodeJS.LTS' 'Node.js' 'https://nodejs.org/') -and (Has 'node')) {
        Info "Node.js $(node --version)"
    } else {
        Fail 'Node.js is required for Beads and the Claude CLI. Install it, open a new terminal, re-run.'
        exit 1
    }
}

# ------------------------------------------------------------------
# 2. Git (agents and Beads need it)
# ------------------------------------------------------------------
if (Has 'git') {
    Info "Git $(First-Line 'git' @('--version'))"
} else {
    Winget-Install 'Git.Git' 'Git' 'https://git-scm.com/download/win' | Out-Null
    if (Has 'git') { Info "Git installed: $(First-Line 'git' @('--version'))" }
}

# ------------------------------------------------------------------
# 3. Dolt (version-controlled database, required by Beads)
# ------------------------------------------------------------------
if (Has 'dolt') {
    Info "Dolt $(First-Line 'dolt' @('version'))"
} else {
    Winget-Install 'DoltHub.Dolt' 'Dolt' 'https://github.com/dolthub/dolt/releases/latest' | Out-Null
    if (Has 'dolt') { Info "Dolt installed: $(First-Line 'dolt' @('version'))" }
}

# ------------------------------------------------------------------
# 4. Beads (bd) - task tracking & agent coordination
# ------------------------------------------------------------------
if (Has 'bd') {
    Info "Beads $(First-Line 'bd' @('--version'))"
} else {
    Warn 'Beads (bd) not found. Installing via npm...'
    npm install -g @beads/bd
    Refresh-Path
    if (Has 'bd') { Info "Beads installed: $(First-Line 'bd' @('--version'))" }
    else { Fail 'bd not on PATH - check that the npm global folder (npm prefix -g) is on PATH.' }
}

# ------------------------------------------------------------------
# 5. GitHub CLI (gh) - PR creation
# ------------------------------------------------------------------
if (Has 'gh') {
    Info "GitHub CLI $(First-Line 'gh' @('--version'))"
} else {
    Winget-Install 'GitHub.cli' 'GitHub CLI' 'https://cli.github.com/' | Out-Null
    if (Has 'gh') { Info "GitHub CLI installed: $(First-Line 'gh' @('--version'))" }
}

# ------------------------------------------------------------------
# 6. Claude CLI - runs the agent team (and Agent Room backend)
# ------------------------------------------------------------------
if (Has 'claude') {
    Info "Claude CLI $(First-Line 'claude' @('--version'))"
} else {
    Warn 'Claude CLI not found. Installing via npm...'
    npm install -g @anthropic-ai/claude-code
    Refresh-Path
    if (Has 'claude') { Info "Claude CLI installed: $(First-Line 'claude' @('--version'))" }
    else { Fail 'claude not on PATH - check that the npm global folder (npm prefix -g) is on PATH.' }
}

# ------------------------------------------------------------------
# 7. Initialize Beads in this repo
# ------------------------------------------------------------------
Set-Location $PSScriptRoot

if ((Test-Path '.beads') -and (Has 'bd')) {
    # Fresh clone: downloads the task database from the git remote. Never deletes existing issues.
    bd bootstrap --yes
    if ($LASTEXITCODE -ne 0) { Warn 'Beads database not ready - check git access to origin, then run: bd bootstrap' }
} elseif (Has 'bd') {
    Warn 'Initializing Beads...'
    bd init
    Info 'Beads initialized'
} else {
    Fail 'Skipping bd init - bd is not installed.'
}

# ------------------------------------------------------------------
# 8. Verify
# ------------------------------------------------------------------
function Ver($cmd, [string[]]$cmdArgs) { if (Has $cmd) { First-Line $cmd $cmdArgs } else { 'not installed' } }

Write-Host ''
Write-Host '=== Verification ==='
Write-Host ''
Write-Host "  bd:     $(Ver 'bd' @('--version'))"
Write-Host "  dolt:   $(Ver 'dolt' @('version'))"
Write-Host "  gh:     $(Ver 'gh' @('--version'))"
Write-Host "  node:   $(Ver 'node' @('--version'))"
Write-Host "  git:    $(Ver 'git' @('--version'))"
Write-Host "  claude: $(Ver 'claude' @('--version'))"
if (Has 'bd') { try { bd list 2>$null } catch { } }
Write-Host ''
Info 'Setup complete! Agent team is ready.'
Write-Host ''
Write-Host 'If a tool shows "not installed" right after installing, open a new terminal and re-run.'
Write-Host ''
Write-Host 'Quick start:'
Write-Host '  bd ready            - show unblocked tasks'
Write-Host '  bd create "Title"   - create a new task'
Write-Host '  bd list             - list all tasks'
Write-Host '  agent-room\start.cmd - open Agent Room (http://localhost:5173)'
