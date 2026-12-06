@echo off
rem build-desktop.bat - the desktop's components, from its readable sources in the desktop project (home\desktop) to
rem the minified builds everyone runs, on the d: volume (d\). Each .js is minified with Closure Compiler (compiler.jar)
rem and given the copyright header; other files (desktop.css) are copied as they are.
rem A file that fails to compile is reported and its build in d\ left as it was (the live desktop isn't broken by it).
rem
rem usage: tools\build-desktop.bat [compiler.jar] [copyright.txt]
rem        (run from CyborgShell's folder; defaults: tools\compiler.jar, tools\copyright.txt)

setlocal enabledelayedexpansion
set "ROOT_DIR=%~dp0.."
set "COMPILER=%~1"
if "%COMPILER%"=="" set "COMPILER=%ROOT_DIR%\tools\compiler.jar"
set "HEADER=%~2"
if "%HEADER%"=="" set "HEADER=%ROOT_DIR%\tools\copyright.txt"
set "SOURCE_DIR=%ROOT_DIR%\home\desktop"
set "TARGET_DIR=%ROOT_DIR%\d"
set "WORK_FILE=%TEMP%\build-desktop.js"
set /a BUILT=0
set /a FAILED=0

if not exist "%COMPILER%" (
	echo compiler.jar not found: %COMPILER%
	exit /b 1
)
if not exist "%HEADER%" (
	echo copyright header not found: %HEADER%
	exit /b 1
)
if not exist "%TARGET_DIR%" mkdir "%TARGET_DIR%"

for %%F in ("%SOURCE_DIR%\*") do (
	if /i "%%~xF"==".js" (
		if exist "%WORK_FILE%" del "%WORK_FILE%"
		java -jar "%COMPILER%" --js="%%F" --js_output_file="%WORK_FILE%" 2>"%TEMP%\build-desktop.err"
		if exist "%WORK_FILE%" (
			copy /b "%HEADER%"+"%WORK_FILE%" "%TARGET_DIR%\%%~nxF" >nul
			set /a BUILT+=1
			echo built   %%~nxF
		) else (
			set /a FAILED+=1
			echo FAILED  %%~nxF ^(d\%%~nxF left as it was^)
			type "%TEMP%\build-desktop.err"
		)
	) else if /i "%%~xF"==".md" (
		rem the project's own notes (GUIDELINES.md): not shipped on d:
	) else (
		copy /y "%%F" "%TARGET_DIR%\%%~nxF" >nul
		echo copied  %%~nxF
	)
)
if exist "%WORK_FILE%" del "%WORK_FILE%"

echo.
echo %BUILT% built into d\, %FAILED% failed
if %FAILED% gtr 0 exit /b 1
exit /b 0
