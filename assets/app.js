import { t, directionOf } from './i18n.js';
import { solve as askGemini, MODELS, DEFAULT_MODEL, probeBody, requestFor } from './prompt.js';
import { createStore, makeId, titleOf } from './store.js';
import { mathToHtml } from './render.js';
import { SAMPLE_SOLUTION } from './sample.js';

const VERSION = '1.0.0';
const $ = (id) => document.getElementById(id);
const katex = globalThis.katex;
const store = createStore();

const state = {
  settings: store.settings(),
  view: 'solve',
  solution: null,
  sample: false,
  photo: null,
  running: false,
  installPrompt: null
};

/* -------------------------------------------------------------- language */

function applyLanguage() {
  const language = state.settings.uiLanguage;
  const html = document.documentElement;
  html.lang = language;
  html.dir = directionOf(language);
  document.title = t(language, 'app.name') + ' - ' + t(language, 'app.tagline');
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(language, element.dataset.i18n);
  }
  for (const element of document.querySelectorAll('[data-i18n-ph]')) {
    element.placeholder = t(language, element.dataset.i18nPh);
  }
  $('language').textContent = t(language, 'lang.switch');
  $('language').title = t(language, 'lang.label');
  $('version').textContent = VERSION;
  paintKeyState();
  paintRunState();
  renderHistory();
  if (state.solution) renderSolution();
}

$('language').addEventListener('click', () => {
  state.settings = store.saveSettings({ uiLanguage: state.settings.uiLanguage === 'ar' ? 'en' : 'ar' });
  applyLanguage();
});

/* ----------------------------------------------------------------- views */

function showView(name) {
  state.view = name;
  for (const section of document.querySelectorAll('.view')) {
    section.hidden = section.id !== 'view-' + name;
  }
  for (const button of document.querySelectorAll('#tabs button')) {
    button.classList.toggle('active', button.dataset.view === name);
  }
  if (name === 'history') renderHistory();
  if (name === 'settings') paintSettings();
  window.scrollTo({ top: 0 });
}

for (const button of document.querySelectorAll('#tabs button')) {
  button.addEventListener('click', () => showView(button.dataset.view));
}

$('welcome-key').addEventListener('click', () => showView('settings'));
$('error-settings').addEventListener('click', () => showView('settings'));
$('settings-install').addEventListener('click', () => install());

/* ------------------------------------------------------------------ photo */

function fileToImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) {
      reject(new Error('not an image'));
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('unreadable image'));
    };
    image.src = url;
  });
}

function drawScaled(image, maxSize) {
  const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return { canvas, width, height };
}

async function setPhoto(file) {
  try {
    const image = await fileToImage(file);
    const big = drawScaled(image, 1600);
    const small = drawScaled(image, 260);
    const dataUrl = big.canvas.toDataURL('image/jpeg', 0.9);
    state.photo = {
      name: file.name || 'photo.jpg',
      mime: 'image/jpeg',
      base64: dataUrl.slice(dataUrl.indexOf(',') + 1),
      previewUrl: dataUrl,
      thumb: small.canvas.toDataURL('image/jpeg', 0.6),
      width: big.width,
      height: big.height
    };
    $('preview').src = dataUrl;
    $('preview').hidden = false;
    $('drop').classList.add('has-photo');
    setError(null);
    paintRunState();
  } catch (error) {
    setError('error.image');
  }
}

$('pick').addEventListener('click', () => $('file').click());
$('camera').addEventListener('click', () => $('file-camera').click());
for (const id of ['file', 'file-camera']) {
  $(id).addEventListener('change', (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) setPhoto(file);
    event.target.value = '';
  });
}

const drop = $('drop');
for (const type of ['dragenter', 'dragover']) {
  drop.addEventListener(type, (event) => {
    event.preventDefault();
    drop.classList.add('over');
  });
}
for (const type of ['dragleave', 'drop']) {
  drop.addEventListener(type, (event) => {
    event.preventDefault();
    drop.classList.remove('over');
  });
}
drop.addEventListener('drop', (event) => {
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
  if (file) setPhoto(file);
});

/* ------------------------------------------------------------------ state */

function paintRunState() {
  const hasKey = Boolean(state.settings.apiKey);
  const ready = Boolean(state.photo) && !state.running;
  $('run').disabled = !ready;
  $('run').textContent = state.running ? t(state.settings.uiLanguage, 'solve.running') : t(state.settings.uiLanguage, 'solve.run');
  $('run-hint').textContent = state.running
    ? ''
    : !hasKey
      ? t(state.settings.uiLanguage, 'solve.noKey')
      : state.photo
        ? state.photo.width + ' x ' + state.photo.height + ' px'
        : '';
}

function setError(key, detail) {
  const box = $('error');
  if (!key) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const text = key.startsWith('error.') ? t(state.settings.uiLanguage, key) : key;
  $('error-text').textContent = detail ? text + ' (' + detail + ')' : text;
}

function setRunning(running) {
  state.running = running;
  $('running').hidden = !running;
  $('capture').hidden = running;
  $('solution').hidden = running || !state.solution;
  $('welcome').hidden = running || Boolean(state.solution);
  paintRunState();
}

/* ----------------------------------------------------------------- solving */

async function runSolve() {
  if (state.running) return;
  if (!state.settings.apiKey) {
    setError('solve.noKey');
    showView('settings');
    return;
  }
  if (!state.photo) {
    setError('error.photo');
    return;
  }
  setError(null);
  state.solution = null;
  state.sample = false;
  setRunning(true);
  const result = await askGemini({
    apiKey: state.settings.apiKey,
    model: state.settings.model,
    imageBase64: state.photo.base64,
    mimeType: state.photo.mime,
    note: $('notes').value,
    language: state.settings.uiLanguage
  });
  setRunning(false);
  if (!result.ok) {
    const error = result.error || {};
    const key = 'error.' + (error.kind === 'other' ? 'parse' : error.kind);
    setError(key === 'error.model' ? 'error.key' : key, error.detail);
    return;
  }
  if (!result.solution.readable) {
    setError(null);
    state.solution = result.solution;
    state.sample = false;
    renderSolution();
    return;
  }
  state.solution = result.solution;
  state.sample = false;
  store.addToHistory({
    id: makeId(),
    at: Date.now(),
    title: titleOf(result.solution),
    thumb: state.photo.thumb,
    solution: result.solution,
    model: state.settings.model
  });
  renderSolution();
  $('capture').hidden = true;
}

$('run').addEventListener('click', runSolve);
$('error-retry').addEventListener('click', runSolve);
$('new-problem').addEventListener('click', () => {
  state.solution = null;
  state.sample = false;
  state.photo = null;
  $('preview').hidden = true;
  $('preview').src = '';
  $('drop').classList.remove('has-photo');
  $('notes').value = '';
  setError(null);
  $('solution').hidden = true;
  $('capture').hidden = false;
  $('welcome').hidden = Boolean(state.settings.apiKey);
  paintRunState();
});

/* --------------------------------------------------------------- rendering */

/**
 * Which half of a bilingual field to show in a heading. With both columns on
 * screen the heading follows the interface language, so an Arabic interface
 * reads in Arabic even while the English column is still there.
 */
function pick(pair) {
  if (!pair) return '';
  const view = state.settings.viewLanguage;
  const ui = state.settings.uiLanguage;
  if (view === 'ar') return pair.ar || pair.en;
  if (view === 'en') return pair.en || pair.ar;
  return ui === 'ar' ? pair.ar || pair.en : pair.en || pair.ar;
}

function pairBlock(labelKey, value) {
  const mode = state.settings.viewLanguage;
  const language = state.settings.uiLanguage;
  const block = document.createElement('div');
  block.className = 'block';
  const head = document.createElement('h3');
  head.textContent = t(language, labelKey);
  block.append(head);

  const wrap = document.createElement('div');
  wrap.className = 'pair' + (mode === 'both' ? '' : ' single');
  const columns = [];
  const order = language === 'ar' ? [['ar', value.ar], ['en', value.en]] : [['en', value.en], ['ar', value.ar]];
  for (const [lang, text] of order) {
    if (mode === 'both' || mode === lang) columns.push([lang, text]);
  }
  for (const [lang, text] of columns) {
    const column = document.createElement('div');
    column.dir = lang === 'ar' ? 'rtl' : 'ltr';
    column.className = lang === 'ar' ? 'ar-text' : 'en-text';
    const body = document.createElement('div');
    body.innerHTML = mathToHtml(text, katex);
    column.append(body);
    wrap.append(column);
  }
  block.append(wrap);
  return block;
}

function givenBlock(solution) {
  const language = state.settings.uiLanguage;
  const mode = state.settings.viewLanguage;
  const block = document.createElement('div');
  block.className = 'block';
  const head = document.createElement('h3');
  head.textContent = t(language, 'solution.given');
  block.append(head);

  const table = document.createElement('table');
  table.className = 'given';
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  const columns = [['solution.symbol', 'symbol'], ['solution.quantity', 'quantity'], ['solution.value', 'value'], ['solution.unit', 'unit']];
  for (const [key] of columns) {
    const th = document.createElement('th');
    th.textContent = t(language, key);
    headRow.append(th);
  }
  thead.append(headRow);
  table.append(thead);

  const body = document.createElement('tbody');
  for (const row of solution.given) {
    const tr = document.createElement('tr');
    const symbol = document.createElement('td');
    symbol.className = 'num';
    symbol.dir = 'ltr';
    symbol.textContent = row.symbol;
    const quantity = document.createElement('td');
    quantity.className = mode === 'ar' ? 'ar-text' : '';
    quantity.dir = mode === 'ar' ? 'rtl' : 'ltr';
    quantity.textContent = mode === 'ar' ? row.quantity.ar || row.quantity.en : row.quantity.en || row.quantity.ar;
    const value = document.createElement('td');
    value.className = 'num';
    value.textContent = row.value;
    const unit = document.createElement('td');
    unit.className = 'num';
    unit.textContent = row.unit;
    tr.append(symbol, quantity, value, unit);
    body.append(tr);
  }
  table.append(body);
  block.append(table);
  return block;
}

function stepsBlock(solution) {
  const language = state.settings.uiLanguage;
  const block = document.createElement('div');
  block.className = 'block';
  const head = document.createElement('h3');
  head.textContent = t(language, 'solution.steps');
  block.append(head);

  const list = document.createElement('ol');
  list.className = 'steps';
  solution.steps.forEach((step, index) => {
    const item = document.createElement('li');
    item.className = 'step';
    const headRow = document.createElement('div');
    headRow.className = 'step-head';
    const number = document.createElement('span');
    number.className = 'step-number';
    number.textContent = String(index + 1);
    const title = document.createElement('span');
    title.className = 'step-title';
    title.textContent = pick(step.title);
    headRow.append(number, title);
    item.append(headRow);
    item.append(pairBlock('solution.steps', step.work).lastChild);
    const why = pairBlock('solution.checks', step.why).lastChild;
    why.classList.add('step-why');
    item.append(why);
    list.append(item);
  });
  block.append(list);
  return block;
}

function practiceBlock(solution) {
  const language = state.settings.uiLanguage;
  const mode = state.settings.viewLanguage;
  const block = document.createElement('div');
  block.className = 'block';
  const head = document.createElement('h3');
  head.textContent = t(language, 'solution.practice');
  block.append(head);

  const list = document.createElement('div');
  list.className = 'practice';
  solution.practice.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'question';

    const headRow = document.createElement('div');
    headRow.className = 'question-head';
    const number = document.createElement('span');
    number.className = 'step-number';
    number.textContent = String(index + 1);
    const title = document.createElement('h4');
    title.textContent = pick(item.concept);
    headRow.append(number, title);
    card.append(headRow);

    const question = document.createElement('div');
    question.dir = mode === 'ar' ? 'rtl' : 'ltr';
    question.className = mode === 'ar' ? 'ar-text' : 'en-text';
    question.innerHTML = mathToHtml(mode === 'ar' ? item.question.ar || item.question.en : item.question.en || item.question.ar, katex);
    card.append(question);

    const hint = document.createElement('div');
    hint.className = 'hint-line';
    hint.dir = mode === 'ar' ? 'rtl' : 'ltr';
    hint.innerHTML = mathToHtml(mode === 'ar' ? item.hint.ar || item.hint.en : item.hint.en || item.hint.ar, katex);
    card.append(hint);

    const toggle = document.createElement('button');
    toggle.className = 'ghost small';
    toggle.textContent = t(language, 'solution.showAnswer');
    const answer = document.createElement('div');
    answer.className = 'answer-line';
    answer.hidden = true;
    answer.dir = mode === 'ar' ? 'rtl' : 'ltr';
    answer.innerHTML = mathToHtml(mode === 'ar' ? item.answer.ar || item.answer.en : item.answer.en || item.answer.ar, katex);
    toggle.addEventListener('click', () => {
      answer.hidden = !answer.hidden;
      toggle.textContent = t(language, answer.hidden ? 'solution.showAnswer' : 'solution.hideAnswer');
    });
    card.append(toggle, answer);
    list.append(card);
  });
  block.append(list);
  return block;
}

function renderSolution() {
  const solution = state.solution;
  const language = state.settings.uiLanguage;
  if (!solution) {
    $('solution').hidden = true;
    return;
  }
  $('solution').hidden = false;
  $('welcome').hidden = true;
  $('capture').hidden = true;
  $('sample-badge').hidden = !state.sample;
  const concept = pick(solution.concept);
  $('solution-concept').textContent = concept || t(language, 'solution.problem');
  const legend = $('solution-legend');
  if (legend) legend.textContent = state.settings.viewLanguage === 'both' ? 'English · العربية' : '';

  const body = $('solution-body');
  body.innerHTML = '';

  if (!solution.readable) {
    body.append(pairBlock('solution.problem', solution.note));
    return;
  }

  body.append(pairBlock('solution.problem', solution.problem));
  if (solution.given.length) body.append(givenBlock(solution));
  if (solution.steps.length) body.append(stepsBlock(solution));

  const answer = pairBlock('solution.answer', solution.answer);
  answer.classList.add('answer');
  body.append(answer);

  if (solution.checks.en || solution.checks.ar) body.append(pairBlock('solution.checks', solution.checks));
  if (solution.assumptions.en || solution.assumptions.ar) body.append(pairBlock('solution.assumptions', solution.assumptions));
  if (solution.practice.length) body.append(practiceBlock(solution));
}

for (const button of document.querySelectorAll('#view-mode button')) {
  button.addEventListener('click', () => {
    state.settings = store.saveSettings({ viewLanguage: button.dataset.mode });
    paintViewMode();
    renderSolution();
  });
}

function paintViewMode() {
  for (const button of document.querySelectorAll('#view-mode button')) {
    button.classList.toggle('active', button.dataset.mode === state.settings.viewLanguage);
  }
}

/* ---------------------------------------------------------------- history */

function renderHistory() {
  const language = state.settings.uiLanguage;
  const list = $('history-list');
  const entries = store.history();
  list.innerHTML = '';
  $('history-empty').hidden = entries.length > 0;
  $('history-count').textContent = entries.length ? entries.length + ' ' + t(language, 'history.count') : '';
  for (const entry of entries) {
    const row = document.createElement('div');
    row.className = 'history-item';

    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    if (entry.thumb) thumb.style.backgroundImage = 'url(' + entry.thumb + ')';

    const meta = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'title';
    title.dir = language === 'ar' ? 'rtl' : 'ltr';
    title.textContent = language === 'ar' ? entry.title.ar || entry.title.en : entry.title.en || entry.title.ar;
    const sub = document.createElement('div');
    sub.className = 'meta';
    sub.textContent = new Date(entry.at).toLocaleString(language === 'ar' ? 'ar' : 'en', { dateStyle: 'medium', timeStyle: 'short' }) +
      (entry.model ? ' · ' + entry.model : '');
    meta.append(title, sub);

    const actions = document.createElement('div');
    actions.className = 'actions';
    const open = document.createElement('button');
    open.className = 'secondary small';
    open.textContent = t(language, 'history.open');
    open.addEventListener('click', () => {
      state.solution = entry.solution;
      state.sample = false;
      showView('solve');
      renderSolution();
    });
    const remove = document.createElement('button');
    remove.className = 'ghost small';
    remove.textContent = t(language, 'history.delete');
    remove.addEventListener('click', () => {
      store.removeFromHistory(entry.id);
      renderHistory();
    });
    actions.append(open, remove);

    row.append(thumb, meta, actions);
    list.append(row);
  }
}

$('history-clear').addEventListener('click', () => {
  if (window.confirm(t(state.settings.uiLanguage, 'history.confirmClear'))) {
    store.clearHistory();
    renderHistory();
  }
});

/* --------------------------------------------------------------- settings */

function paintSettings() {
  const language = state.settings.uiLanguage;
  $('key-input').value = state.settings.apiKey;
  const select = $('model-select');
  select.innerHTML = '';
  for (const model of MODELS) {
    const option = document.createElement('option');
    option.value = model.id;
    option.textContent = model.label + ' - ' + model.note;
    select.append(option);
  }
  select.value = state.settings.model;
  $('history-size').textContent = (store.historyBytes() / 1024).toFixed(1) + ' KB';
  $('key-status').textContent = state.settings.apiKey ? t(language, 'settings.saved') : '';
}

function paintKeyState() {
  const hasKey = Boolean(state.settings.apiKey);
  $('welcome').hidden = hasKey || Boolean(state.solution);
  paintRunState();
}

$('key-save').addEventListener('click', () => {
  const value = $('key-input').value.trim();
  state.settings = store.saveSettings({ apiKey: value });
  paintSettings();
  paintKeyState();
  $('key-status').textContent = value ? t(state.settings.uiLanguage, 'settings.saved') : '';
});

$('key-remove').addEventListener('click', () => {
  state.settings = store.removeKey();
  paintSettings();
  paintKeyState();
  $('key-status').textContent = '';
});

$('model-select').addEventListener('change', (event) => {
  state.settings = store.saveSettings({ model: event.target.value });
});

$('key-test').addEventListener('click', async () => {
  const language = state.settings.uiLanguage;
  const key = $('key-input').value.trim();
  if (!key) return;
  $('key-status').textContent = t(language, 'settings.testing');
  const { url, init } = requestFor({ model: state.settings.model || DEFAULT_MODEL, apiKey: key, body: probeBody() });
  try {
    const response = await fetch(url, init);
    if (response.ok) {
      $('key-status').textContent = t(language, 'settings.testOk');
    } else {
      const body = await response.json().catch(() => null);
      $('key-status').textContent = t(language, 'settings.testBad') + ' (' + response.status + ')';
    }
  } catch (error) {
    $('key-status').textContent = t(language, 'error.network');
  }
});

$('settings-clear-history').addEventListener('click', () => {
  if (window.confirm(t(state.settings.uiLanguage, 'history.confirmClear'))) {
    store.clearHistory();
    paintSettings();
    renderHistory();
  }
});

/* ------------------------------------------------------------ install and net */

async function install() {
  if (state.installPrompt) {
    state.installPrompt.prompt();
    const choice = await state.installPrompt.userChoice;
    if (choice.outcome === 'accepted') $('install').hidden = true;
    state.installPrompt = null;
    return;
  }
  const language = state.settings.uiLanguage;
  $('install-hint').textContent = t(language, 'install.ios');
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  state.installPrompt = event;
  $('install').hidden = false;
});

window.addEventListener('appinstalled', () => {
  $('install').hidden = true;
  $('install-hint').textContent = t(state.settings.uiLanguage, 'install.done');
});

function paintConnectivity() {
  const online = navigator.onLine;
  const dot = $('connectivity');
  dot.classList.toggle('off', !online);
  dot.title = t(state.settings.uiLanguage, online ? 'status.online' : 'status.offline');
}

window.addEventListener('online', paintConnectivity);
window.addEventListener('offline', paintConnectivity);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

/* ------------------------------------------------------------- automation */

window.muhandis = {
  version: VERSION,
  state,
  showView,
  setLanguage(language) {
    state.settings = store.saveSettings({ uiLanguage: language });
    applyLanguage();
  },
  setViewLanguage(mode) {
    state.settings = store.saveSettings({ viewLanguage: mode });
    paintViewMode();
    renderSolution();
  },
  saveKey(key) {
    state.settings = store.saveSettings({ apiKey: key });
    paintKeyState();
    paintSettings();
  },
  async setPhotoFromDataUrl(dataUrl, name = 'photo.jpg') {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
    await setPhoto(file);
    return state.photo ? { width: state.photo.width, height: state.photo.height, bytes: state.photo.base64.length } : null;
  },
  openSample() {
    state.solution = SAMPLE_SOLUTION;
    state.sample = true;
    showView('solve');
    renderSolution();
  },
  preview(raw) {
    state.solution = raw && raw.steps ? raw : SAMPLE_SOLUTION;
    state.sample = false;
    renderSolution();
  },
  async solveNow() {
    await runSolve();
    return this.summary();
  },
  async probeKey(key) {
    const { url, init } = requestFor({ model: state.settings.model || DEFAULT_MODEL, apiKey: key, body: probeBody() });
    try {
      const response = await fetch(url, init);
      const body = await response.json().catch(() => null);
      return { ok: response.ok, status: response.status, message: (body && body.error && body.error.message) || '' };
    } catch (error) {
      return { ok: false, status: 0, message: String(error) };
    }
  },
  summary() {
    const solution = state.solution;
    return {
      version: VERSION,
      view: state.view,
      language: state.settings.uiLanguage,
      dir: document.documentElement.dir,
      hasKey: Boolean(state.settings.apiKey),
      running: state.running,
      sample: state.sample,
      error: $('error').hidden ? null : $('error-text').textContent,
      solution: solution ? {
        readable: solution.readable,
        steps: solution.steps.length,
        practice: solution.practice.length,
        given: solution.given.length,
        katexNodes: document.querySelectorAll('.katex').length,
        concept: $('solution-concept').textContent
      } : null,
      history: store.history().length,
      historyBytes: store.historyBytes()
    };
  }
};

$('welcome-example').addEventListener('click', () => window.muhandis.openSample());

paintViewMode();
applyLanguage();
paintConnectivity();
paintSettings();
if (!state.settings.apiKey) $('welcome').hidden = false;
