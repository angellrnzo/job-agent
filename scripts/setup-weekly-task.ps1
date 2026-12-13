#===============================================================================
# setup-weekly-task.ps1 — Crear tarea programada de Windows (lun, mie, vie 09:00)
#===============================================================================
# Ejecutar como Administrador una sola vez para programar la ingesta automática.
#===============================================================================

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ps1Path   = Resolve-Path (Join-Path $scriptDir "run-weekly-ingest.ps1")

$taskName = "job_agent_ingesta_semanal"
$action   = New-ScheduledTaskAction -Execute "powershell.exe" `
    -Argument "-ExecutionPolicy Bypass -File `"$ps1Path`""

# Lunes, miércoles y viernes a las 09:00
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday,Wednesday,Friday -At 09am
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType S4U

Register-ScheduledTask -TaskName $taskName -Action $action `
    -Trigger $trigger -Settings $settings -Principal $principal `
    -Description "Ingesta automática de ofertas de empleo para job_agent (lunes, miércoles y viernes 09:00)"

Write-Host "Tarea programada '$taskName' creada. Se ejecutará los lunes, miércoles y viernes a las 09:00." -ForegroundColor Green
