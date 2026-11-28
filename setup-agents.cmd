@echo off
rem Windows entry point - runs setup-agents-windows.ps1 (bypasses the script execution policy).
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-agents-windows.ps1" %*
