$ErrorActionPreference = "SilentlyContinue"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$PidDir = Join-Path $Root ".runtime"
$PidFiles = @(
    Join-Path $PidDir "backend.pid",
    Join-Path $PidDir "frontend.pid"
)

function Stop-ProcessTree {
    param([int]$ProcessId)

    $children = Get-CimInstance Win32_Process | Where-Object { $_.ParentProcessId -eq $ProcessId }
    foreach ($child in $children) {
        Stop-ProcessTree -ProcessId $child.ProcessId
    }

    Stop-Process -Id $ProcessId -Force
}

foreach ($PidFile in $PidFiles) {
    if (Test-Path -LiteralPath $PidFile) {
        $ProcessId = Get-Content -LiteralPath $PidFile | Select-Object -First 1
        if ($ProcessId) {
            Stop-ProcessTree -ProcessId ([int]$ProcessId)
        }
        Remove-Item -LiteralPath $PidFile -Force
    }
}

foreach ($Port in @(8000, 5173)) {
    $listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    foreach ($listener in $listeners) {
        $processId = [int]$listener.OwningProcess
        $commandLine = (Get-CimInstance Win32_Process -Filter "ProcessId=$processId").CommandLine
        if ($commandLine -like "*MeetMind*" -or $commandLine -like "*uvicorn*" -or $commandLine -like "*vite*") {
            Stop-ProcessTree -ProcessId $processId
        }
    }
}

Write-Host "MeetMind local processes stopped."
