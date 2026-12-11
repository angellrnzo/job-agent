#===============================================================================
# run-weekly-ingest.ps1 — Ingesta semanal de ofertas de empleo + matching
#===============================================================================
# Ejecutar cada lunes al inicio de semana.
#
# ANTES DE EJECUTAR POR PRIMERA VEZ:
#   1. Reemplaza los placeholders "TU_..._AQUI" de abajo con tus propias keys.
#      Las consigues en los portales indicados en cada comentario.
#   2. Guarda el archivo. Nunca subas este archivo con keys reales a git.
#
# Fuentes sin clave (ya funcionan): Arbeitnow, Remotive
# Fuentes con clave (configura abajo): InfoJobs, Adzuna, Jooble, Himalayas, JSearch
#===============================================================================

$ErrorActionPreference = "Stop"

# -----------------------------------------------------------------------------
# 0. Rutas
# -----------------------------------------------------------------------------
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$jobAgentDir = Resolve-Path (Join-Path $scriptDir "..")
$nodePath    = "C:\Program Files\nodejs\node.exe"
$npmPath     = "C:\Program Files\nodejs\npm.cmd"

# -----------------------------------------------------------------------------
# 1. API Keys — REEMPLAZA LOS VALORES ABAJO CON TUS PROPIAS CLAVES
# -----------------------------------------------------------------------------
# InfoJobs — https://developer.infojobs.net
$env:INFOJOBS_APP_ID    = "TU_INFOJOBS_APP_ID_AQUI"
$env:INFOJOBS_APP_SECRET= "TU_INFOJOBS_APP_SECRET_AQUI"

# Adzuna — https://developer.adzuna.com
$env:ADZUNA_APP_ID    = "TU_ADZUNA_APP_ID_AQUI"
$env:ADZUNA_APP_KEY   = "TU_ADZUNA_APP_KEY_AQUI"

# Jooble — https://es.jooble.org/about (una key por país)
$env:JOOBLE_KEY_ES = "TU_JOOBLE_KEY_ES_AQUI"
$env:JOOBLE_KEY_PT = "TU_JOOBLE_KEY_PT_AQUI"
$env:JOOBLE_KEY_BR = "TU_JOOBLE_KEY_BR_AQUI"

# Himalayas — https://himalayas.app
$env:HIMALAYAS_API_KEY = "TU_HIMALAYAS_API_KEY_AQUI"

# JSearch (RapidAPI) — https://rapidapi.com/
$env:JSEARCH_API_KEY = "TU_JSEARCH_API_KEY_AQUI"

# -----------------------------------------------------------------------------
# 2. Verificaciones previas
# -----------------------------------------------------------------------------
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  job_agent — Ingesta semanal de ofertas" -ForegroundColor Cyan
Write-Host "  $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

if (-not (Test-Path $nodePath)) {
    Write-Error "Node.js no encontrado en $nodePath"
}
if (-not (Test-Path $npmPath)) {
    Write-Error "npm no encontrado en $npmPath"
}

# Verificar DATABASE_URL
if (-not $env:DATABASE_URL) {
    Write-Error "DATABASE_URL no definida. Revisa job_agent\.env"
}

# -----------------------------------------------------------------------------
# 3. Ejecutar ingesta
# -----------------------------------------------------------------------------
Write-Host ""
Write-Host "Ejecutando npm run ingest en $jobAgentDir ..." -ForegroundColor Green

$p = Start-Process -FilePath $npmPath `
    -ArgumentList "run", "ingest" `
    -WorkingDirectory $jobAgentDir `
    -Wait -PassThru -NoNewWindow

if ($p.ExitCode -ne 0) {
    Write-Error "npm run ingest falló con código de salida $($p.ExitCode)"
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  Ingesta completada" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
