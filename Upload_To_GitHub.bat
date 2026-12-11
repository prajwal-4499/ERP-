@echo off
setlocal EnableExtensions EnableDelayedExpansion
title Upload Project to GitHub - Cloth Shop ERP & POS

echo ================================================================
echo   UPLOAD TO GITHUB - CLOTH SHOP ERP ^& POS DESKTOP SYSTEM
echo   Repository: https://github.com/prajwal-4499/ERP-.git
echo ================================================================
echo.

cd /d "%~dp0"

where git >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Git is not installed or not in system PATH.
    echo Please install Git for Windows from https://git-scm.com/download/win
    pause
    exit /b 1
)

if not exist ".git" (
    echo [1/5] Initializing Git repository...
    git init
    git branch -M main
)

git remote get-url origin >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Adding GitHub remote origin...
    git remote add origin https://github.com/prajwal-4499/ERP-.git
)

for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD 2^>nul') do set "CURRENT_BRANCH=%%b"
if "%CURRENT_BRANCH%"=="" set "CURRENT_BRANCH=main"
if "%CURRENT_BRANCH%"=="HEAD" set "CURRENT_BRANCH=main"

echo [1/5] Active Branch: %CURRENT_BRANCH%
echo [2/5] Checking repository changes...
git status --short
echo.

set "COMMIT_MSG="
set /p "COMMIT_MSG=Enter commit message (or press Enter for default): "
if "!COMMIT_MSG!"=="" (
    for /f "delims=" %%t in ('powershell -NoProfile -Command "Get-Date -Format 'yyyy-MM-dd HH:mm'"') do set "NOW_TS=%%t"
    set "COMMIT_MSG=chore: update Cloth Shop ERP and POS (!NOW_TS!)"
)

echo.
echo [3/5] Staging files (respecting .gitignore)...
git add -A
if %errorlevel% neq 0 (
    echo [ERROR] Failed to stage files.
    pause
    exit /b 1
)

git diff --cached --quiet
if %errorlevel% equ 0 (
    echo [INFO] No new changes to commit. Checking if unpushed commits exist...
) else (
    echo [4/5] Committing changes: "!COMMIT_MSG!"
    git commit -m "!COMMIT_MSG!"
    if !errorlevel! neq 0 (
        echo [ERROR] Commit failed. Please review Git output above.
        pause
        exit /b 1
    )
)

echo.
echo [5/5] Pushing branch "%CURRENT_BRANCH%" to origin...
git push -u origin %CURRENT_BRANCH%
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Push failed. If remote has newer commits, pull first with:
    echo         git pull --rebase origin %CURRENT_BRANCH%
    echo         Then run this script again.
    pause
    exit /b 1
)

echo.
echo ================================================================
echo   SUCCESS! PROJECT UPLOADED TO GITHUB (%CURRENT_BRANCH%)
echo   https://github.com/prajwal-4499/ERP-.git
echo ================================================================
pause
exit /b 0
