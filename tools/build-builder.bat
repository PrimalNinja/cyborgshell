@echo off
rem build-builder.bat - the Application Builder for CyborgDesktop: copies what the desktop needs from the standalone
rem Application Builder (tools\applicationbuilder, the master copy, which still runs on its own from its index.html)
rem into the builder project (home\builder, the b: volume - shared with the maintainers only). Spaces are flat, so
rem the js\, css\ and desktop\ files all go into the one folder. The standalone-only files (os.js, startup.js, os.css,
rem index.html, 3p\) stay where they are.
rem
rem usage: tools\build-builder.bat        (from CyborgShell's folder)

setlocal enabledelayedexpansion
set "ROOT_DIR=%~dp0.."
set "SOURCE_DIR=%ROOT_DIR%\tools\applicationbuilder"
set "TARGET_DIR=%ROOT_DIR%\home\builder"
set /a COPIED=0

if not exist "%TARGET_DIR%" mkdir "%TARGET_DIR%"

for %%F in ("%SOURCE_DIR%\js\*.js" "%SOURCE_DIR%\css\*.css" "%SOURCE_DIR%\desktop\*.js" "%SOURCE_DIR%\project\*.json") do (
	set "SKIP="
	if /i "%%~nxF"=="os.js" set "SKIP=1"
	if /i "%%~nxF"=="startup.js" set "SKIP=1"
	if /i "%%~nxF"=="os.css" set "SKIP=1"
	if not defined SKIP (
		copy /y "%%F" "%TARGET_DIR%\%%~nxF" >nul
		set /a COPIED+=1
	)
)

echo %COPIED% files copied into the builder project (home\builder)
exit /b 0
