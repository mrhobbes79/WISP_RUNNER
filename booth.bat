@echo off
rem WISP RUNNER at a stand, Windows: double-click. Opens the game full screen and opens it again if it closes.
setlocal DisableDelayedExpansion
set "LANGUAGE=es"
rem LANGUAGE: en, es or pt
set "GAME=wisp_runner_2.html"

set "DIR=%~dp0"
rem Chrome profile of the stand: today's board and the earlier ones live here
set "DATA=%DIR%booth-data"
set "CHROME=%BOOTH_BROWSER%"
if not defined CHROME if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not defined CHROME (
  echo ES Falta Google Chrome.  EN Google Chrome is missing.  PT Falta o Google Chrome.
  pause
  exit /b 1
)
set "URL=%DIR:\=/%"
rem From here on, delayed expansion: it takes any sign in the name of the folder
setlocal EnableDelayedExpansion
set "URL=!URL:%%=%%25!"
set "URL=!URL:#=%%23!"
set "URL=file:///!URL!!GAME!?booth=1&lang=!LANGUAGE!"
if not exist "!DATA!" mkdir "!DATA!"

rem The open file keeps a second double-click from starting a second copy
(call :loop) 9>"!DATA!\open.lock" || (
  echo ES Ya esta abierto.  EN Already open.  PT Ja esta aberto.
  pause
)
exit /b

:loop
cls
echo WISP RUNNER
echo.
echo ES No cierres esta ventana. Panel del personal: Ctrl+Shift+B 2 s.
echo    Para cerrar: Alt+F4 y luego S en esta ventana.
echo EN Do not close this window. Staff panel: Ctrl+Shift+B 2 s.
echo    To close: Alt+F4, then S in this window.
echo PT Nao feche esta janela. Painel da equipe: Ctrl+Shift+B 2 s.
echo    Para fechar: Alt+F4 e depois S nesta janela.
start "" /wait "!CHROME!" --kiosk --no-first-run --no-default-browser-check --hide-crash-restore-bubble --disable-search-engine-choice-screen --noerrdialogs --disable-features=Translate --autoplay-policy=no-user-gesture-required --user-data-dir="!DATA!" "!URL!"
echo.
echo ES Se abre otra vez en 5 s. S: parar.
echo EN Opens again in 5 s. S: stop.
echo PT Abre de novo em 5 s. S: parar.
choice /c SR /n /t 5 /d R >nul
if errorlevel 2 goto loop
exit /b 0
