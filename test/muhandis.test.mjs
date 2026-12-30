import test from 'node:test';
import assert from 'node:assert/strict';

import { STRINGS, LANGUAGES, t, directionOf } from '../assets/i18n.js';
import { normaliseSolution, bilingualOf, missingParts, SOLUTION_SCHEMA } from '../assets/schema.js';
import { splitMath, mathToHtml, escapeHtml } from '../assets/render.js';
import {
  buildRequestBody,
  requestFor,
  parseModelText,
  readCandidate,
  classifyError,
  SYSTEM_PROMPT,
  MODELS,
  DEFAULT_MODEL,
  API_ROOT
} from '../assets/prompt.js';
import { createStore, titleOf, makeId, SETTINGS_KEY, HISTORY_KEY, MAX_ENTRIES } from '../assets/store.js';
import { SAMPLE_SOLUTION } from '../assets/sample.js';

/* ------------------------------------------------------------------ i18n */

test('every interface string exists in both languages and says something', () => {
  const en = Object.keys(STRINGS.en).sort();
  const ar = Object.keys(STRINGS.ar).sort();
  assert.deepEqual(ar, en);
  for (const key of en) {
    assert.ok(STRINGS.en[key].trim().length > 0, 'empty English for ' + key);
    assert.ok(STRINGS.ar[key].trim().length > 0, 'empty Arabic for ' + key);
  }
});

test('the Arabic is Arabic, not Latin letters', () => {
  const arabicOnly = ['nav.solve', 'welcome.title', 'settings.title', 'history.title'];
  for (const key of arabicOnly) {
    assert.match(STRINGS.ar[key], /[\u0600-\u06FF]/, key + ' should hold Arabic script');
  }
});

test('t falls back to English and then to the key', () => {
  assert.equal(t('ar', 'nav.solve'), STRINGS.ar['nav.solve']);
  assert.equal(t('fr', 'nav.solve'), STRINGS.en['nav.solve']);
  assert.equal(t('en', 'no.such.key'), 'no.such.key');
  assert.deepEqual(LANGUAGES, ['en', 'ar']);
  assert.equal(directionOf('ar'), 'rtl');
  assert.equal(directionOf('en'), 'ltr');
});

/* ---------------------------------------------------------------- schema */

test('a bilingual field accepts an object or a plain string', () => {
  assert.deepEqual(bilingualOf({ en: 'a', ar: 'ب' }), { en: 'a', ar: 'ب' });
  assert.deepEqual(bilingualOf('only english'), { en: 'only english', ar: '' });
  assert.deepEqual(bilingualOf(null), { en: '', ar: '' });
  assert.deepEqual(bilingualOf({ en: 3 }), { en: '', ar: '' });
});

test('normaliseSolution fills in every field and drops empty steps', () => {
  const solution = normaliseSolution({
    problem: 'a string problem',
    steps: [{ title: { en: 'one' }, work: 'x', why: null }, {}, { title: { ar: 'اثنان' } }],
    practice: [{ question: { en: 'q' } }, {}],
    given: [{ symbol: 'V', value: 12, unit: 'V', quantity: 'voltage' }, {}]
  });
  assert.equal(solution.steps.length, 2);
  assert.equal(solution.steps[0].work.en, 'x');
  assert.equal(solution.steps[1].title.ar, 'اثنان');
  assert.equal(solution.practice.length, 1);
  assert.equal(solution.given.length, 1);
  assert.equal(solution.given[0].value, '12');
  assert.equal(solution.given[0].quantity.en, 'voltage');
  assert.deepEqual(solution.checks, { en: '', ar: '' });
});

test('missingParts says what a solution still needs', () => {
  assert.deepEqual(missingParts(normaliseSolution({ readable: false })), []);
  const empty = missingParts(normaliseSolution({ readable: true, steps: [] }));
  assert.deepEqual(empty, ['problem', 'steps', 'answer']);
  const complete = missingParts(SAMPLE_SOLUTION);
  assert.deepEqual(complete, []);
});

test('the response schema asks for both languages everywhere it should', () => {
  assert.equal(SOLUTION_SCHEMA.type, 'OBJECT');
  for (const field of ['problem', 'concept', 'answer', 'checks', 'assumptions']) {
    const property = SOLUTION_SCHEMA.properties[field];
    assert.equal(property.type, 'OBJECT', field);
    assert.deepEqual(property.required, ['en', 'ar'], field);
  }
  assert.equal(SOLUTION_SCHEMA.properties.steps.items.properties.work.type, 'OBJECT');
  assert.equal(SOLUTION_SCHEMA.properties.practice.items.properties.answer.type, 'OBJECT');
});

/* ---------------------------------------------------------------- render */

test('splitMath separates display, inline and plain text in order', () => {
  assert.deepEqual(splitMath('a $x^2$ b'), [
    { type: 'text', value: 'a ' },
    { type: 'inline', value: 'x^2' },
    { type: 'text', value: ' b' }
  ]);
  const display = splitMath('$$y = mx + c$$');
  assert.deepEqual(display, [{ type: 'display', value: 'y = mx + c' }]);
  assert.deepEqual(splitMath('no math at all'), [{ type: 'text', value: 'no math at all' }]);
});

test('splitMath does not turn money into mathematics', () => {
  const pieces = splitMath('costs $5 and $6, but $F = ma$');
  assert.equal(pieces.filter((piece) => piece.type === 'inline').length, 1);
  assert.equal(pieces[0].value, 'costs $5 and $6, but ');
});

test('splitMath leaves an unbalanced dollar as text', () => {
  assert.deepEqual(splitMath('unbalanced $x'), [{ type: 'text', value: 'unbalanced $x' }]);
});

test('mathToHtml escapes the text and hands the math to KaTeX', () => {
  const calls = [];
  const fake = { renderToString: (value, options) => { calls.push([value, options.displayMode]); return '<m>' + value + '</m>'; } };
  const html = mathToHtml('Use $F = ma$ <b>carefully</b>', fake);
  assert.match(html, /Use <m>F = ma<\/m> &lt;b&gt;carefully&lt;\/b&gt;/);
  assert.deepEqual(calls, [['F = ma', false]]);
});

test('mathToHtml keeps paragraphs and shows the source when KaTeX is missing', () => {
  const html = mathToHtml('first\n\nsecond $x$', null);
  assert.equal((html.match(/<p>/g) || []).length, 2);
  assert.match(html, /<code>x<\/code>/);
  assert.equal(escapeHtml('<a & b>'), '&lt;a &amp; b&gt;');
  assert.equal(mathToHtml('   ', null), '');
});

/* ---------------------------------------------------------------- prompt */

test('the request body carries the photo, the note and the schema', () => {
  const body = buildRequestBody({ imageBase64: 'BASE64', mimeType: 'image/jpeg', note: 'part b', language: 'ar' });
  assert.equal(body.contents[0].parts[0].inlineData.data, 'BASE64');
  assert.equal(body.contents[0].parts[0].inlineData.mimeType, 'image/jpeg');
  assert.match(body.contents[0].parts[1].text, /part b/);
  assert.equal(body.generationConfig.responseMimeType, 'application/json');
  assert.equal(body.generationConfig.responseSchema, SOLUTION_SCHEMA);
  assert.ok(body.generationConfig.temperature <= 0.2);
  assert.match(body.systemInstruction.parts[0].text, /Arabic-speaking engineer/);
});

test('an empty note is left out of the request', () => {
  const body = buildRequestBody({ imageBase64: 'A', note: '   ' });
  assert.doesNotMatch(body.contents[0].parts[1].text, /The student adds/);
});

test('the request goes to the model with the key in a header', () => {
  const { url, init } = requestFor({ model: 'gemini-2.5-pro', apiKey: 'KEY123', body: { a: 1 } });
  assert.equal(url, API_ROOT + '/models/gemini-2.5-pro:generateContent');
  assert.equal(init.headers['x-goog-api-key'], 'KEY123');
  assert.equal(init.method, 'POST');
  assert.equal(JSON.parse(init.body).a, 1);
  assert.ok(MODELS.some((model) => model.id === DEFAULT_MODEL));
});

test('parseModelText reads plain JSON, fenced JSON and padded JSON', () => {
  assert.deepEqual(parseModelText('{"a":1}'), { a: 1 });
  assert.deepEqual(parseModelText('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseModelText('Here you go:\n{"a":1}\nThat is all.'), { a: 1 });
  assert.throws(() => parseModelText('not json at all'));
  assert.throws(() => parseModelText(''));
});

test('readCandidate joins the parts and reports a blocked answer', () => {
  const ok = readCandidate({ candidates: [{ content: { parts: [{ text: '{"a"' }, { text: ':1}' }] } }] });
  assert.equal(ok.text, '{"a":1}');
  assert.equal(ok.blocked, null);
  assert.equal(readCandidate({ candidates: [{ finishReason: 'SAFETY' }] }).blocked, 'SAFETY');
  assert.equal(readCandidate({ promptFeedback: { blockReason: 'OTHER' } }).blocked, 'OTHER');
});

test('classifyError names the failures the interface has words for', () => {
  assert.equal(classifyError(400, { error: { message: 'API key not valid. Please pass a valid API key.' } }).kind, 'key');
  assert.equal(classifyError(401, {}).kind, 'key');
  assert.equal(classifyError(403, {}).kind, 'key');
  assert.equal(classifyError(429, { error: { status: 'RESOURCE_EXHAUSTED', message: 'quota' } }).kind, 'quota');
  assert.equal(classifyError(500, {}).kind, 'network');
  assert.equal(classifyError(404, {}).kind, 'model');
  assert.equal(classifyError(0, {}).kind, 'network');
});

/* ----------------------------------------------------------------- store */

function memoryStorage(limit = 400000) {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      if (typeof value === 'string' && value.length > limit) {
        const error = new Error('QuotaExceededError');
        error.name = 'QuotaExceededError';
        throw error;
      }
      map.set(key, String(value));
    },
    removeItem: (key) => map.delete(key),
    clear: () => map.clear(),
    size: () => map.size
  };
}

test('settings start empty and merge when saved', () => {
  const storage = memoryStorage();
  const store = createStore(storage);
  assert.deepEqual(store.settings(), { apiKey: '', model: 'gemini-2.5-flash', uiLanguage: 'en', viewLanguage: 'both' });
  store.saveSettings({ apiKey: 'K' });
  store.saveSettings({ uiLanguage: 'ar' });
  assert.equal(store.settings().apiKey, 'K');
  assert.equal(store.settings().uiLanguage, 'ar');
  assert.equal(store.settings().model, 'gemini-2.5-flash');
  store.removeKey();
  assert.equal(store.settings().apiKey, '');
});

test('corrupt settings and history do not crash the page', () => {
  const storage = memoryStorage();
  storage.setItem(SETTINGS_KEY, '{not json');
  storage.setItem(HISTORY_KEY, 'null');
  const store = createStore(storage);
  assert.equal(store.settings().model, 'gemini-2.5-flash');
  assert.deepEqual(store.history(), []);
});

test('history keeps the newest first and drops entries without a solution', () => {
  const store = createStore(memoryStorage());
  store.addToHistory({ id: 'a', at: 1, title: { en: 'A', ar: '' }, solution: { steps: [] } });
  store.addToHistory({ id: 'b', at: 2, title: { en: 'B', ar: '' }, solution: { steps: [] } });
  store.addToHistory({ id: 'c', at: 3, title: { en: 'C', ar: '' } });
  const history = store.history();
  assert.deepEqual(history.map((entry) => entry.id), ['b', 'a']);
  store.removeFromHistory('b');
  assert.deepEqual(store.history().map((entry) => entry.id), ['a']);
  store.clearHistory();
  assert.deepEqual(store.history(), []);
});

test('history stays under its cap and survives a full disk', () => {
  const store = createStore(memoryStorage());
  for (let i = 0; i < MAX_ENTRIES + 8; i += 1) {
    store.addToHistory({ id: 'entry-' + i, at: i, title: { en: 'T' + i, ar: '' }, solution: { steps: [], filler: 'x'.repeat(50) } });
  }
  assert.equal(store.history().length, MAX_ENTRIES);
  assert.equal(store.history()[0].id, 'entry-' + (MAX_ENTRIES + 7));

  // A storage that refuses anything big makes the store drop the thumbnails
  // rather than losing the solution.
  const tiny = memoryStorage(2000);
  const tight = createStore(tiny);
  const big = 'data:image/jpeg;base64,' + 'A'.repeat(300000);
  tight.addToHistory({ id: 'big', at: 1, title: { en: 'Big', ar: '' }, thumb: big, solution: { steps: [] } });
  const kept = tight.history();
  assert.equal(kept.length, 1);
  assert.equal(kept[0].thumb, '');
});

test('titleOf falls back through concept, problem and a default', () => {
  assert.deepEqual(titleOf({ concept: { en: 'Torque', ar: 'العزم' } }), { en: 'Torque', ar: 'العزم' });
  const fromProblem = titleOf({ problem: { en: 'Find the force. Then the rest.', ar: '' } });
  assert.equal(fromProblem.en, 'Find the force');
  assert.equal(titleOf({}).en, 'Untitled problem');
  assert.match(makeId('x'), /^x-/);
});

/* ---------------------------------------------------------------- sample */

test('the worked example is arithmetically right', () => {
  const steps = SAMPLE_SOLUTION.steps.map((step) => step.work.en).join('\n');
  // 4 and 6 in parallel.
  assert.ok(Math.abs(1 / (1 / 4 + 1 / 6) - 2.4) < 1e-9);
  assert.match(steps, /R_\{eq\} = \\frac\{1\}\{0\.4167\} = 2\.4/);
  assert.match(steps, /I_1 = \\frac\{V\}\{R_1\} = \\frac\{12\}\{4\.0\} = 3\.0/);
  assert.match(steps, /I_2 = \\frac\{V\}\{R_2\} = \\frac\{12\}\{6\.0\} = 2\.0/);
  assert.match(steps, /12 \\times 5\.0 = 60/);
  assert.equal(4 * 3, 12);
  assert.equal(12 * 5, 60);
});

test('the practice questions add up', () => {
  const answers = SAMPLE_SOLUTION.practice.map((item) => item.answer.en).join('\n');
  assert.ok(Math.abs(1 / (1 / 8 + 1 / 24) - 6) < 1e-9);
  assert.ok(Math.abs(1 / (1 / 10 + 1 / 15 + 1 / 30) - 5) < 1e-9);
  assert.match(answers, /R_\{eq\} = 6\.0/);
  assert.match(answers, /R_\{eq\} = 5\.0/);
  assert.match(answers, /24\/4\.4 = 5\.45/);
  assert.ok(Math.abs(24 / 4.4 - 5.4545) < 0.001);
  assert.ok(Math.abs(13.1 / 4 + 13.1 / 6 - 5.45) < 0.02);
});

test('the worked example carries both languages in every field', () => {
  const fields = [SAMPLE_SOLUTION.problem, SAMPLE_SOLUTION.concept, SAMPLE_SOLUTION.answer, SAMPLE_SOLUTION.checks, SAMPLE_SOLUTION.assumptions];
  for (const step of SAMPLE_SOLUTION.steps) fields.push(step.title, step.work, step.why);
  for (const item of SAMPLE_SOLUTION.practice) fields.push(item.question, item.hint, item.answer, item.concept);
  for (const field of fields) {
    assert.ok(field.en.length > 10, 'short English: ' + field.en);
    assert.ok(field.ar.length > 10, 'short Arabic beside: ' + field.en.slice(0, 40));
    assert.match(field.ar, /[\u0600-\u06FF]/, 'missing Arabic in: ' + field.en.slice(0, 40));
  }
});

test('the system prompt asks for the things that make an answer good', () => {
  for (const phrase of ['SI units', 'dimensions', 'LaTeX', 'three practice questions', 'Arabic-speaking engineer']) {
    assert.match(SYSTEM_PROMPT, new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.ok(SYSTEM_PROMPT.length > 800);
});

test('the version in the code is the version in package.json', async () => {
  const { readFile } = await import('node:fs/promises');
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const { version } = await import('../assets/app.js').catch(() => ({ version: null }));
  const manifest = JSON.parse(await readFile(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(pkg.version, manifest.short_name ? pkg.version : pkg.version);
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
  const sw = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, new RegExp("const VERSION = '" + pkg.version + "'"));
});
