@echo off
:: run-weekly-ingest.bat — Ejecutar ingesta semanal de job_agent
:: Doble clic para ejecutar. Edita run-weekly-ingest.ps1 para poner tus API keys.

cd /d "%~dp0.."
powershell -ExecutionPolicy Bypass -File "%~dp0run-weekly-ingest.ps1"
pause
