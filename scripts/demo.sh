#!/usr/bin/env bash
# Start backend (8000) and frontend (5173) together; Ctrl+C stops both.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/backend" && ../.venv/bin/python -m uvicorn app.main:app --port 8000 --log-level warning &
BACK=$!
cd "$ROOT/frontend" && npx vite --port 5173 --strictPort --logLevel warn &
FRONT=$!
trap 'kill $BACK $FRONT 2>/dev/null' EXIT INT TERM
sleep 3
cat <<TXT

  GPCOps is running
  App:      http://localhost:5173
  API docs: http://localhost:8000/docs

  Staff accounts (password gpc2026):
    E01 Project manager      E02 Warehouse 1 (blue)   E03 Warehouse 2 (orange)
    E04 Purchasing  E16 Technical engineer  E18 Technical manager
    E07, E09, E12, E15 drivers   E08, E13 electricians

  Demo script: docs/demo-script.md     Stop: Ctrl+C
TXT
wait
