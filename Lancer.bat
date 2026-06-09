@echo off
cd /d "%~dp0"
echo Lancement de 2048 Sinistre...
where python >nul 2>&1 && python main_2048.py && goto :done
where py >nul 2>&1 && py -3.12 main_2048.py && goto :done
echo Python introuvable. Installez Python 3.12 ou ajoutez-le au PATH.
pause
exit /b 1
:done
if errorlevel 1 pause
