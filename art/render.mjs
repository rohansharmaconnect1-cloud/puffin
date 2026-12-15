#!/usr/bin/env node
// Render an .svg or .html file to PNG with the locally installed Chrome/Edge/Chromium (headless). No npm packages.
// Usage: node render.mjs <input.svg|html> [out.png] [--width 800] [--height 600] [--scale 2]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdtempSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

const args = process.argv.slice(2);
const flag = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args.splice(i, 2)[1] : d; };
let W = flag('width'), H = flag('height'); const scale = flag('scale', '2');
const [input, outArg] = args;
if (!input) { console.error('usage: node render.mjs <input.svg|html> [out.png] [--width N --height N --scale 2]'); process.exit(1); }
const inPath = resolve(input), out = resolve(outArg || inPath.replace(/\.(svg|html?)$/i, '') + '.png');

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
].filter(Boolean);
const browser = candidates.find(p => existsSync(p));
if (!browser) { console.error('No Chrome/Edge/Chromium found. Set CHROME_PATH, or open the file in a browser and screenshot it.'); process.exit(2); }

let target = inPath;
if (/\.svg$/i.test(inPath)) { // wrap the SVG in a page so it renders at its own size with no margin
  const svg = readFileSync(inPath, 'utf8');
  const m = svg.match(/<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/) || svg.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/);
  W ??= m ? Math.ceil(+m[1]) : 800; H ??= m ? Math.ceil(+m[2]) : 600;
  target = join(mkdtempSync(join(tmpdir(), 'iso-')), 'page.html');
  writeFileSync(target, `<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`);
}
W ??= 1200; H ??= 800;

// Chrome writes to a short temp path first: long Windows paths (>260 chars) make it fail silently.
const tmpPng = join(mkdtempSync(join(tmpdir(), 'iso-')), 'shot.png');
try {
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--force-device-scale-factor=${scale}`,
    `--window-size=${W},${H}`, `--screenshot=${tmpPng}`, pathToFileURL(target).href], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 60000 });
} catch (e) { console.error(`browser failed: ${e.stderr?.toString().trim() || e.message}`); process.exit(3); }
if (!existsSync(tmpPng)) { console.error('No PNG was written. Open the file in a browser and screenshot it instead.'); process.exit(3); }
copyFileSync(tmpPng, out);
if (!existsSync(out)) { console.error(`Rendered, but could not write ${out} (path too long?). The PNG is at ${tmpPng}`); process.exit(3); }
console.log(out);
