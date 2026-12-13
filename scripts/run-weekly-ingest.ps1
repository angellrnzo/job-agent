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
# 1. Cargar variables de entorno desde job_agent\.env (si existen)
#    Las claves ya deben estar pegadas en .env. Las que falten se ignoran.
# -----------------------------------------------------------------------------
$envFile = Join-Path $jobAgentDir ".env"
if (Test-Path $envFile) {
    Get-Content $envFile | Where-Object { $_ -match "=" -and -not $_ -match "^\s*#" } | ForEach-Object {
        $parts = $_ -split "=", 2
        if ($parts.Length -eq 2) {
            $key = $parts[0].Trim()
            $value = $parts[1].Trim()
            if ($key -and $value -and $value -notlike "TU_*_AQUI") {
                $env:$key = $value
            }
        }
    }
    Write-Host "Variables de entorno cargadas desde $envFile" -ForegroundColor DarkGray
} else {
    Write-Warning "No se encontró $envFile — algunas fuentes podrían fallar"
}

# Resumen de fuentes con clave configurada
$keys = @{
    "INFOJOBS_APP_ID"    = $env:INFOJOBS_APP_ID
    "ADZUNA_APP_ID"      = $env:ADZUNA_APP_ID
    "JOOBLE_KEY_ES"      = $env:JOOBLE_KEY_ES
    "HIMALAYAS_API_KEY"  = $env:HIMALAYAS_API_KEY
    "JSEARCH_API_KEY"    = $env:JSEARCH_API_KEY
}
Write-Host ""
Write-Host "Fuentes con clave configurada:" -ForegroundColor DarkGray
foreach ($k in $keys.Keys) {
    if ($keys[$k]) {
        Write-Host "  ✅ $k" -ForegroundColor Green
    } else {
        Write-Host "  ⚪ $k (sin clave, se omite)" -ForegroundColor DarkGray
    }
}
Write-Host ""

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
