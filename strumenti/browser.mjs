// Apre il browser di prova con i caratteri delle carte serviti dal disco (Google Fonts qui e' bloccato)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/opt/npm-tools/node_modules/');
export const { chromium } = require('playwright');
const FS = new URL('../node_modules/@fontsource/', import.meta.url).pathname;
export function fontCss(base) {
  let s = `@font-face{font-family:"Saira Stencil One";font-weight:400;font-display:block;src:url(${base}saira-stencil-one/files/saira-stencil-one-latin-400-normal.woff2) format("woff2")}\n@font-face{font-family:"Saira Stencil One";font-weight:400;font-display:block;src:url(${base}saira-stencil-one/files/saira-stencil-one-latin-ext-400-normal.woff2) format("woff2");unicode-range:U+0100-02FF,U+1E00-1EFF}\n`;
  for (const [w, st] of [[400, 'normal'], [500, 'normal'], [600, 'normal'], [700, 'normal'], [500, 'italic'], [400, 'italic']])
    s += `@font-face{font-family:"Zilla Slab";font-weight:${w};font-style:${st};font-display:block;src:url(${base}zilla-slab/files/zilla-slab-latin-${w}-${st}.woff2) format("woff2")}\n@font-face{font-family:"Zilla Slab";font-weight:${w};font-style:${st};font-display:block;src:url(${base}zilla-slab/files/zilla-slab-latin-ext-${w}-${st}.woff2) format("woff2");unicode-range:U+0100-02FF,U+1E00-1EFF,U+2020-20CF}\n`;
  return s;
}
export async function apri({ args, ...opts } = {}) { opts = { ...opts }; const o = { args };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-partial-raster', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-lcd-text', '--disable-skia-runtime-opts', ...(o.args || [])] });
  const cx = await b.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1, ...opts });
  await routeFonts(cx);
  return { b, cx };
}
export async function routeFonts(cx) {
  await cx.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: fontCss('https://fonts.gstatic.com/local/') }));
  await cx.route('https://fonts.gstatic.com/**', r => { const f = FS + new URL(r.request().url()).pathname.replace('/local/', ''); r.fulfill({ contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }); });
}
