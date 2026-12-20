@echo off
setlocal
pushd "%~dp0frontend" || exit /b 1
if not exist "node_modules\.bin\vite.cmd" (
    call npm.cmd ci
    if errorlevel 1 (
        popd
        exit /b 1
    )
)
start "ConvokeAI Backend" /D "%~dp0backend" cmd.exe /k npm.cmd run dev
if /i "%~1"=="--open" (
    call npm.cmd run dev -- --open
) else (
    call npm.cmd run dev
)
set "result=%errorlevel%"
popd
exit /b %result%
