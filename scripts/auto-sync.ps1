# Auto-sync silencioso de telemetria GitHub (publico + privado) para @gustavofullstack
# Usa exclusivamente o keyring do gh CLI em memoria - zero tokens gravados ou logados.
$ErrorActionPreference = "Continue"

$RepoDir = Split-Path -Parent $PSScriptRoot
$LogFile = Join-Path $env:LOCALAPPDATA "gustavofullstack-profile-sync.log"
$GitExe = "C:\Users\gusta\DevTools-EXO\PortableGit\cmd\git.exe"
if (-not (Test-Path -LiteralPath $GitExe)) { $GitExe = "git" }

function Write-SyncLog {
  param([string]$Message)
  $ts = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
  Add-Content -Path $LogFile -Value "[$ts] $Message" -Encoding UTF8
}

function Invoke-GitSafe {
  param(
    [string[]]$GitArgs,
    [int]$TimeoutSeconds = 60
  )
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $GitExe
  $allArgs = @("-c", "core.fsmonitor=false", "-c", "core.safecrlf=false", "--no-pager") + $GitArgs
  $psi.Arguments = ($allArgs | ForEach-Object {
    if ($_ -match '[\s"]') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
  }) -join ' '
  $psi.WorkingDirectory = $RepoDir
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.RedirectStandardInput = $true
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  $proc = New-Object System.Diagnostics.Process
  $proc.StartInfo = $psi
  [void]$proc.Start()
  $proc.StandardInput.Close()
  $stdoutTask = $proc.StandardOutput.ReadToEndAsync()
  $stderrTask = $proc.StandardError.ReadToEndAsync()
  if (-not $proc.WaitForExit($TimeoutSeconds * 1000)) {
    try { $proc.Kill() } catch {}
    return [PSCustomObject]@{ ExitCode = 124; TimedOut = $true; Output = "TIMEOUT after ${TimeoutSeconds}s: git $($GitArgs -join ' ')" }
  }
  $proc.WaitForExit()
  $combined = ($stdoutTask.Result + "`n" + $stderrTask.Result).Trim()
  return [PSCustomObject]@{ ExitCode = $proc.ExitCode; TimedOut = $false; Output = $combined }
}

# Rotacao simples do log (> 200 KB -> mantem ultimas 200 linhas)
if (Test-Path $LogFile) {
  $size = (Get-Item $LogFile).Length
  if ($size -gt 204800) {
    $tail = Get-Content -Path $LogFile -Tail 200 -Encoding UTF8
    Set-Content -Path $LogFile -Value $tail -Encoding UTF8
  }
}

try {
  Set-Location -Path $RepoDir

  # Verifica se gh CLI esta autenticado sem expor tokens
  $null = & gh auth status 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-SyncLog "WARN: gh CLI nao autenticado; pulando sync nesta execucao."
    exit 0
  }

  # Atualiza repositorio com seguranca e timeout
  $pullRes = Invoke-GitSafe -GitArgs @("pull", "--rebase", "--autostash", "origin", "main") -TimeoutSeconds 90
  if ($pullRes.ExitCode -ne 0) {
    Write-SyncLog "WARN: git pull falhou ($($pullRes.ExitCode)): $($pullRes.Output -replace '\r?\n', ' ')"
    exit 0
  }

  # Coleta metricas reais (publico + privado via gh auth token em memoria)
  $fetchOut = & node scripts/fetch-metrics.mjs 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-SyncLog "ERROR: fetch-metrics falhou ($LASTEXITCODE): $($fetchOut -join ' ')"
    exit 1
  }
  Write-SyncLog ($fetchOut -join " | ")

  # Regenera e valida os 16 SVGs (dark + light)
  $genOut = & node scripts/generate-assets.mjs 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-SyncLog "ERROR: generate-assets falhou ($LASTEXITCODE): $($genOut -join ' ')"
    exit 1
  }

  # Commita e publica apenas se houver alteracoes reais em assets/ ou data/
  $diffRes = Invoke-GitSafe -GitArgs @("diff", "--quiet", "assets", "data") -TimeoutSeconds 30
  if ($diffRes.TimedOut) {
    Write-SyncLog "ERROR: $($diffRes.Output)"
    exit 1
  }
  if ($diffRes.ExitCode -eq 0) {
    Write-SyncLog "OK: nenhuma alteracao nova nas metricas ou SVGs."
    exit 0
  }

  $addRes = Invoke-GitSafe -GitArgs @("add", "assets", "data") -TimeoutSeconds 30
  if ($addRes.ExitCode -ne 0) {
    Write-SyncLog "WARN: git add falhou ($($addRes.ExitCode)): $($addRes.Output -replace '\r?\n', ' ')"
    exit 0
  }

  $commitRes = Invoke-GitSafe -GitArgs @("commit", "-m", "chore(telemetry): auto-sync public+private metrics [skip ci]") -TimeoutSeconds 60
  if ($commitRes.ExitCode -ne 0) {
    Write-SyncLog "WARN: git commit falhou ($($commitRes.ExitCode)): $($commitRes.Output -replace '\r?\n', ' ')"
    exit 0
  }

  $pushRes = Invoke-GitSafe -GitArgs @("push", "origin", "main") -TimeoutSeconds 90
  if ($pushRes.ExitCode -ne 0) {
    $null = Invoke-GitSafe -GitArgs @("pull", "--rebase", "origin", "main") -TimeoutSeconds 90
    $pushRes = Invoke-GitSafe -GitArgs @("push", "origin", "main") -TimeoutSeconds 90
    if ($pushRes.ExitCode -ne 0) {
      Write-SyncLog "ERROR: git push falhou ($($pushRes.ExitCode)): $($pushRes.Output -replace '\r?\n', ' ')"
      exit 1
    }
  }

  Write-SyncLog "SUCCESS: metricas e 16 SVGs sincronizados e publicados no GitHub."
  exit 0
}
catch {
  Write-SyncLog "ERROR: excecao inesperada: $($_.Exception.Message)"
  exit 1
}