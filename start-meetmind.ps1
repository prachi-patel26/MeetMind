param(
    [switch]$Install,
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$PidDir = Join-Path $Root ".runtime"
$BackendPidFile = Join-Path $PidDir "backend.pid"
$FrontendPidFile = Join-Path $PidDir "frontend.pid"
$Python = Join-Path $Root ".venv\Scripts\python.exe"
$Pip = Join-Path $Root ".venv\Scripts\pip.exe"
$Alembic = Join-Path $Root ".venv\Scripts\alembic.exe"
$Npm = (Get-Command npm.cmd -ErrorAction SilentlyContinue).Source
if (!$Npm) {
    $Npm = (Get-Command npm -ErrorAction SilentlyContinue).Source
}

function Test-PortOpen {
    param([int]$Port)
    $connection = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    return $null -ne $connection
}

function Start-HiddenProcess {
    param(
        [string]$FilePath,
        [string[]]$ArgumentList,
        [string]$WorkingDirectory,
        [string]$PidFile
    )

    $process = Start-Process `
        -FilePath $FilePath `
        -ArgumentList $ArgumentList `
        -WorkingDirectory $WorkingDirectory `
        -WindowStyle Hidden `
        -PassThru
    $process.Id | Set-Content -LiteralPath $PidFile
}

function Stop-PidFileProcess {
    param([string]$PidFile)

    if (Test-Path -LiteralPath $PidFile) {
        $ExistingPid = Get-Content -LiteralPath $PidFile | Select-Object -First 1
        if ($ExistingPid) {
            Stop-Process -Id ([int]$ExistingPid) -Force -ErrorAction SilentlyContinue
        }
        Remove-Item -LiteralPath $PidFile -Force -ErrorAction SilentlyContinue
    }
}

function Stop-LocalPortProcess {
    param([int]$Port)

    $listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    foreach ($listener in $listeners) {
        $processId = [int]$listener.OwningProcess
        $commandLine = (Get-CimInstance Win32_Process -Filter "ProcessId=$processId").CommandLine
        if ($commandLine -like "*MeetMind*" -or $commandLine -like "*uvicorn*" -or $commandLine -like "*vite*") {
            Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
        }
    }
}

New-Item -ItemType Directory -Force -Path $PidDir | Out-Null

if (!(Test-Path -LiteralPath $Python)) {
    Write-Host "Creating Python virtual environment..."
    python -m venv (Join-Path $Root ".venv")
}

if ($Install) {
    Write-Host "Installing backend dependencies into .venv..."
    & $Pip install --upgrade pip
    & $Pip install -r (Join-Path $Root "requirements.txt")
    & $Pip install -e $Root

    Write-Host "Installing frontend dependencies..."
    & $Npm install --prefix (Join-Path $Root "frontend")
}

if (!(Test-Path -LiteralPath (Join-Path $Root "frontend\node_modules"))) {
    Write-Host "Frontend dependencies are missing. Run: .\start-meetmind.ps1 -Install"
    exit 1
}

Write-Host "Applying local database migrations..."
& $Alembic upgrade head

Stop-PidFileProcess -PidFile $BackendPidFile
Stop-PidFileProcess -PidFile $FrontendPidFile
Stop-LocalPortProcess -Port 8000
Stop-LocalPortProcess -Port 5173

if (Test-PortOpen 8000) {
    Write-Host "Port 8000 is already in use by another process. Leaving it alone."
} else {
    Write-Host "Starting backend on http://127.0.0.1:8000"
    Start-HiddenProcess `
        -FilePath $Python `
        -ArgumentList @("-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000") `
        -WorkingDirectory $Root `
        -PidFile $BackendPidFile
}

if (Test-PortOpen 5173) {
    Write-Host "Port 5173 is already in use by another process. Leaving it alone."
} else {
    Write-Host "Starting frontend on http://127.0.0.1:5173"
    Start-HiddenProcess `
        -FilePath $Npm `
        -ArgumentList @("run", "dev", "--prefix", (Join-Path $Root "frontend")) `
        -WorkingDirectory $Root `
        -PidFile $FrontendPidFile
}

Start-Sleep -Seconds 2

Write-Host ""
Write-Host "MeetMind is ready:"
Write-Host "  Frontend: http://127.0.0.1:5173"
Write-Host "  Backend:  http://127.0.0.1:8000"
Write-Host "  API docs: http://127.0.0.1:8000/docs"
Write-Host ""
Write-Host "To stop everything: .\stop-meetmind.ps1"

if (!$NoBrowser) {
    Start-Process "http://127.0.0.1:5173"
}
