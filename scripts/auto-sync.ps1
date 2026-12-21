# Auto-sync silencioso de telemetria GitHub (publico + privado) para @gustavofullstack
# Usa exclusivamente o keyring do gh CLI em memoria — zero tokens gravados ou logados.
$ErrorActionPreference = "Continue"

$RepoDir = Split-Path -Parent $PSScriptRoot
$LogFile = Join-Path $env:LOCALAPPDATA "gustavofullstack-profile-sync.log"

function Write-SyncLog {
  param([string]$Message)
  $ts = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
  Add-Content -Path $LogFile -Value "[$ts] $Message" -Encoding UTF8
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
  $authOut = & gh auth status 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-SyncLog "WARN: gh CLI nao autenticado; pulando sync nesta execucao."
    exit 0
  }

  # Atualiza repositorio com seguranca
  $pullOut = & git pull --rebase --autostash origin main 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-SyncLog "WARN: git pull falhou ($LASTEXITCODE): $($pullOut -join ' ')"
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
  & git diff --quiet assets data
  if ($LASTEXITCODE -eq 0) {
    Write-SyncLog "OK: nenhuma alteracao nova nas metricas ou SVGs."
    exit 0
  }

  & git add assets data | Out-Null
  $commitOut = & git commit -m "chore(telemetry): auto-sync public+private metrics [skip ci]" 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-SyncLog "WARN: git commit falhou ($LASTEXITCODE): $($commitOut -join ' ')"
    exit 0
  }

  $pushOut = & git push origin main 2>&1
  if ($LASTEXITCODE -ne 0) {
    # Retry unico apos rebase caso o Actions tenha commitado no mesmo instante
    & git pull --rebase origin main 2>&1 | Out-Null
    $pushOut = & git push origin main 2>&1
    if ($LASTEXITCODE -ne 0) {
      Write-SyncLog "ERROR: git push falhou ($LASTEXITCODE): $($pushOut -join ' ')"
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
