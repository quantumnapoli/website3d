#!/usr/bin/env bash
# Esegue un comando pesante (build, test Playwright, Lighthouse, deploy) in mutua esclusione tra i siti
# che lavorano in parallelo sulla stessa macchina. Uso: bash coffee/scripts/heavy.sh <comando...>
exec flock /tmp/coffee-heavy.lock "$@"
