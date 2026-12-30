#!/usr/bin/env node
/**
 * Browser check for muhandis. Serves the project, opens it in headless Chrome,
 * and drives the real page: the no-key state, the language switch and the
 * right-to-left layout, the worked example with its rendered mathematics, the
 * three-column view switch, saving a key, opening a photo, the history list
 * across a reload, the service worker, and one real request to the Gemini
 * endpoint to prove the browser can reach it and that a bad key is reported as
 * a bad key rather than as a network failure.
 *
 *   node scripts/verify-ui.mjs --screenshot /downloads/muhandis.png
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { open, shutdown, sleep } from './cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? null : args[index + 1];
};
const screenshotDir = option('--screenshot-dir');
const port = Number(option('--port') || 8798);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  let filePath = path.join(root, decodeURIComponent(url.pathname));
  if (url.pathname === '/') filePath = path.join(root, 'index.html');
  if (!filePath.startsWith(root)) {
    response.writeHead(403).end('forbidden');
    return;
  }
  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404).end('not found');
      return;
    }
    response.writeHead(200, { 'content-type': TYPES[path.extname(filePath)] || 'application/octet-stream' });
    response.end(data);
  });
});

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok });
  process.stdout.write((ok ? 'ok   ' : 'FAIL ') + name + (detail === undefined ? '' : '  ' + JSON.stringify(detail)) + '\n');
}

async function ready(session) {
  for (let i = 0; i < 200; i += 1) {
    if (await session.evaluate('Boolean(window.muhandis)')) return true;
    await sleep(100);
  }
  return false;
}

async function main() {
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + port + '/';
  let session = await open(url);
  check('the page module starts', await ready(session));

  // ---------------------------------------------------------------- no key
  const empty = await session.evaluate('window.muhandis.summary()');
  check('without a key the page offers the way in', await session.evaluate('!document.getElementById("welcome").hidden'), empty);
  check('without a key solving is refused with a reason', await session.evaluate('document.getElementById("run").disabled && /key|مفتاح/.test(document.getElementById("run-hint").textContent)'), await session.evaluate('document.getElementById("run-hint").textContent'));

  // ------------------------------------------------------------- languages
  await session.evaluate('window.muhandis.setLanguage("ar")');
  await sleep(250);
  const arabic = await session.evaluate('({ dir: document.documentElement.dir, lang: document.documentElement.lang, nav: document.getElementById("tabs").textContent, title: document.querySelector("#welcome h2").textContent })');
  check('the interface switches to Arabic and right to left', arabic.dir === 'rtl' && arabic.lang === 'ar', arabic);
  check('the Arabic strings are the Arabic ones', /الحل/.test(arabic.nav) && /ابدأ/.test(arabic.title), arabic.title);
  await session.evaluate('window.muhandis.setLanguage("en")');
  await sleep(200);
  check('and back to English and left to right', await session.evaluate('document.documentElement.dir === "ltr"'));

  // --------------------------------------------------------- worked example
  await session.evaluate('window.muhandis.openSample()');
  await sleep(500);
  const sample = await session.evaluate('window.muhandis.summary()');
  check('the worked example renders', Boolean(sample.solution) && sample.solution.steps === 4 && sample.solution.practice === 3, sample.solution);
  check('the mathematics is rendered, not shown as source', sample.solution.katexNodes > 20, sample.solution.katexNodes);
  check('no dollar signs are left on screen', await session.evaluate('!/\\$\\$/.test(document.getElementById("solution-body").textContent)'));
  check('the sample is labelled as a sample', await session.evaluate('!document.getElementById("sample-badge").hidden'));
  const both = await session.evaluate('({ pairs: document.querySelectorAll("#solution-body .pair").length, arabicColumns: document.querySelectorAll("#solution-body .ar-text").length, rtlColumns: document.querySelectorAll("#solution-body [dir=\\"rtl\\"]").length })');
  check('both languages are on screen side by side', both.pairs > 4 && both.arabicColumns > 4, both);

  await session.evaluate('window.muhandis.setViewLanguage("ar")');
  await sleep(300);
  const onlyArabic = await session.evaluate('({ arabic: document.querySelectorAll("#solution-body .ar-text").length, english: document.querySelectorAll("#solution-body .en-text").length })');
  check('the Arabic only view shows Arabic only', onlyArabic.arabic > 0 && onlyArabic.english === 0, onlyArabic);
  await session.evaluate('window.muhandis.setViewLanguage("en")');
  await sleep(300);
  const onlyEnglish = await session.evaluate('({ arabic: document.querySelectorAll("#solution-body .ar-text").length, english: document.querySelectorAll("#solution-body .en-text").length })');
  check('the English only view shows English only', onlyEnglish.english > 0 && onlyEnglish.arabic === 0, onlyEnglish);
  await session.evaluate('window.muhandis.setViewLanguage("both")');
  await sleep(250);

  // --------------------------------------------------------------- the key
  await session.evaluate('window.muhandis.saveKey("AIzaFAKEKEYFORTHETEST00000000000000000")');
  await sleep(200);
  const stored = await session.evaluate('localStorage.getItem("muhandis.settings.v1")');
  check('the key is saved in this browser only', /AIzaFAKEKEY/.test(stored || ''), stored && stored.slice(0, 60));
  check('saving a key hides the welcome panel', await session.evaluate('document.getElementById("welcome").hidden'));

  // ------------------------------------------------------------- the photo
  const photo = await session.evaluate(`(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1400; canvas.height = 900;
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, 1400, 900);
    context.fillStyle = '#111111';
    context.font = '48px monospace';
    context.fillText('V = 12 V, R1 = 4 ohm, R2 = 6 ohm', 60, 160);
    context.strokeRect(200, 300, 600, 400);
    return window.muhandis.setPhotoFromDataUrl(canvas.toDataURL('image/jpeg', 0.9), 'problem.jpg');
  })()`);
  check('a photo is read and scaled for the request', Boolean(photo) && photo.width === 1400 && photo.bytes > 1000, photo);
  check('the solve button is ready once a photo is in', await session.evaluate('!document.getElementById("run").disabled'));

  // ------------------------------------- the endpoint, reached for real
  const probe = await session.evaluate('window.muhandis.probeKey("AIzaFAKEKEYFORTHETEST00000000000000000")');
  check('the browser can reach the Gemini endpoint', Boolean(probe) && probe.status > 0, probe);
  check('a bad key is reported as a refused key', Boolean(probe) && (probe.status === 400 || probe.status === 401 || probe.status === 403) && /API key|api key|API_KEY/i.test(probe.message || ''), probe);

  const solved = await session.evaluate('window.muhandis.solveNow()');
  check('solving with a bad key fails with a key error, not a crash', Boolean(solved.error) && /key|مفتاح/i.test(solved.error), solved.error);

  // -------------------------------------------------------------- history
  await session.evaluate(`(() => {
    window.muhandis.openSample();
    const entry = {
      id: 'test-entry',
      at: Date.now(),
      title: { en: 'Parallel resistors', ar: 'مقاومات على التوازي' },
      thumb: '',
      model: 'gemini-2.5-flash',
      solution: JSON.parse(JSON.stringify(window.muhandis.state.solution))
    };
    localStorage.setItem('muhandis.history.v1', JSON.stringify([entry]));
  })()`);
  session.close();
  session = await open(url);
  await ready(session);
  await session.evaluate('window.muhandis.showView("history")');
  await sleep(300);
  const history = await session.evaluate('({ items: document.querySelectorAll("#history-list .history-item").length, title: (document.querySelector("#history-list .title") || {}).textContent })');
  check('a saved solution survives a reload', history.items === 1 && /Parallel resistors/.test(history.title || ''), history);

  const reopened = await session.evaluate(`(async () => {
    document.querySelector('#history-list .history-item .secondary').click();
    await new Promise((resolve) => setTimeout(resolve, 400));
    return window.muhandis.summary();
  })()`);
  check('opening it from the history shows the solution again', Boolean(reopened.solution) && reopened.solution.steps === 4, reopened.solution);

  // ------------------------------------------------------- service worker
  const sw = await session.evaluate(`(async () => {
    if (!('serviceWorker' in navigator)) return { supported: false };
    const registration = await navigator.serviceWorker.getRegistration();
    return { supported: true, registered: Boolean(registration), scope: registration && registration.scope };
  })()`);
  check('the service worker registers', sw.supported && sw.registered, sw);
  const manifest = await session.evaluate('fetch("manifest.webmanifest").then((response) => response.status)');
  check('the manifest is served', manifest === 200, manifest);
  const cached = await session.evaluate(`(async () => {
    const keys = await caches.keys();
    if (!keys.length) return { keys: [] };
    const cache = await caches.open(keys[0]);
    const hits = await Promise.all(['assets/app.js', 'assets/katex/katex.min.js', 'index.html'].map((name) => cache.match(name).then(Boolean)));
    return { keys, hits };
  })()`);
  check('the shell is cached for offline use', Array.isArray(cached.hits) && cached.hits.every(Boolean), cached);

  // ----------------------------------------------------------- screenshots
  if (screenshotDir) {
    await session.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false });
    await session.evaluate('window.muhandis.setLanguage("en")');
    await session.evaluate('window.muhandis.setViewLanguage("both")');
    await session.evaluate('window.muhandis.openSample()');
    await sleep(600);
    await session.screenshot(path.join(screenshotDir, 'muhandis-en.png'));

    await session.evaluate('window.muhandis.setLanguage("ar")');
    await sleep(500);
    await session.screenshot(path.join(screenshotDir, 'muhandis-ar.png'));

    await session.evaluate('window.muhandis.setLanguage("en")');
    await session.evaluate('window.muhandis.showView("settings")');
    await sleep(400);
    await session.screenshot(path.join(screenshotDir, 'muhandis-settings.png'));
    check('screenshots written', fs.existsSync(path.join(screenshotDir, 'muhandis-en.png')) && fs.existsSync(path.join(screenshotDir, 'muhandis-ar.png')));
  }

  check('no console errors', session.errors.length === 0, session.errors.slice(0, 3));

  session.close();
  server.close();
  await shutdown();
  const failed = results.filter((result) => !result.ok);
  process.stdout.write('\n' + (results.length - failed.length) + '/' + results.length + ' checks passed\n');
  process.exit(failed.length ? 1 : 0);
}

main().catch(async (error) => {
  process.stderr.write((error && error.stack) || String(error));
  process.stderr.write('\n');
  try { server.close(); } catch (error) { /* ignore */ }
  await shutdown();
  process.exit(1);
});
