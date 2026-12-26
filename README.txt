INSTALLATION (Windows / VS Code)
1. ZIP entpacken und den entpackten Ordner in VS Code öffnen.
2. Terminal öffnen und diese Befehle ausführen:

python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
fastapi dev main.py

Falls PowerShell die Aktivierung blockiert:
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1

Danach im Browser öffnen:
http://127.0.0.1:8000

Die SQLite-Datei time_tracker.db wird automatisch erstellt.
Abgeschlossene Messungen werden in ganzen Sekunden gespeichert.
Die Millisekundenanzeige ist eine Live-Anzeige.


NEUE FUNKTIONEN:
- Während der Timer läuft, wird die verstrichene Zeit alle 10 Sekunden auf Russisch angesagt.
- In der History kann jeder einzelne Eintrag gelöscht werden.
- Über „Gesamte History löschen“ kann der komplette Verlauf gelöscht werden.
- Das Diagramm und seine Wochen-/Monatslogik wurden nicht verändert.

HINWEIS ZUR SPRACHAUSGABE:
Die russische Sprachausgabe verwendet die Sprachsynthese des Browsers/Windows.
Wenn keine russische Stimme installiert ist, kann der Browser eine andere Stimme
verwenden oder die Ansage eventuell nicht hörbar sein. Für die beste Unterstützung
eine russische Stimme in Windows installieren und die Seite nach dem Start neu laden.
