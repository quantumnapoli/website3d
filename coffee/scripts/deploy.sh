#!/usr/bin/env bash
# Build di produzione + deploy su Netlify di apps/<slug>/out.
# 1) Chiama il tool MCP netlify-deploy-services-updater { operation: "deploy-site", params: { siteId } }
#    (siteId in coffee/sites.json) e copia il valore di --proxy-path dal comando che restituisce.
# 2) coffee/scripts/deploy.sh <slug> "<proxy-path>"
# Lo script: build (next build → out/), copia netlify.toml (plugin Next disattivato: è export statico)
# e un package.json vuoto in out/, poi carica out/ con @netlify/mcp e attende lo stato "ready".
set -euo pipefail
slug="$1"; proxy="$2"
root="$(cd "$(dirname "$0")/.." && pwd)"
app="$root/apps/$slug"
site=$(node -e "const r=require('$root/sites.json');const s=[r.portfolio,...r.sites].find(x=>x.slug==='$slug');if(!s)process.exit(1);console.log(s.siteId)")
[[ "${SKIP_BUILD:-0}" == 1 ]] || (cd "$app" && npx next build)
cp "$root/scripts/netlify.toml" "$app/out/netlify.toml"
cp "$root/scripts/static-package.json" "$app/out/package.json"
cd "$app/out"
npx -y @netlify/mcp@latest --site-id "$site" --proxy-path "$proxy" 2>&1 | grep -v "npm warn"
