#!/bin/bash
# Avvia il sito in locale per vederlo nel browser: http://localhost:8040
# Il porto si può cambiare da fuori (PORT=8080 ./avvia.sh) se l'8040 è occupato.
cd "$(dirname "$0")" || exit 1
PORTA="${PORT:-8040}"
echo "D'Aladin su http://localhost:$PORTA — Ctrl+C per fermare"
python3 -m http.server "$PORTA"
