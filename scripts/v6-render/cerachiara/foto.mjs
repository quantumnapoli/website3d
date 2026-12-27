import { createRequire } from 'module'; const { chromium } = createRequire('/opt/')('playwright');
const [,, u, o, w, h] = process.argv; const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: +h } }); await p.goto(u); await p.waitForTimeout(800); await p.screenshot({ path: o }); await b.close();
