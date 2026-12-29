@echo off
rem Helm lancé depuis les sources, en mode démo : jeu simulé (vaisseau, boucliers, impacts, simulateur),
rem rien n'est envoyé au jeu, tes vraies données ne sont pas touchées.
rem En fenêtre (1600 x 600, déplaçable et redimensionnable).
rem Une page modifiée : la fenêtre se recharge seule. Un fichier du processus principal : Helm redémarre seul.
rem Peut tourner en même temps que le Helm installé (autre port pour le faux jeu).
rem Pour tester avec tes vraies données et le vrai jeu : installer la dernière version.
chcp 65001 >nul
cd /d "%~dp0"
set HELM_MOCK_PORT=2952
start "" "%~dp0node_modules\electron\dist\electron.exe" . --demo --live --size=1600x600
