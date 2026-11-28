@echo off
rem Windows launcher for Agent Room - wraps start.ps1 (bypasses the script execution policy).
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1" %*
