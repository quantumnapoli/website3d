// Fotografa l'interfaccia fotogramma per fotogramma su fondo trasparente. uso: node ui.mjs <uscita> [scala]
import { createRequire } from 'module'
import fs from 'fs'
const { chromium } = createRequire('/opt/')('playwright')
const [, , usc, sc = '1'] = process.argv
fs.mkdirSync(usc, { recursive: true })
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: +sc })
await p.goto('file:///tmp/claude-0/s/628897985262/scratchpad/v11/ui/ui.html')
await p.evaluate(() => Promise.all([document.fonts.load("500 20px S"),document.fonts.load("40px V")]))
for (let f = 0; f < 150; f++) {
  await p.evaluate(s => window.posa(s), f / 30)
  await p.screenshot({ path: `${usc}/${String(f).padStart(4, '0')}.png`, omitBackground: true })
}
await b.close()
