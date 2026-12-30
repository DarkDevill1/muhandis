/**
 * Settings and history, kept in this browser and nowhere else.
 *
 * The key is the sensitive part, so it lives in its own record and the history
 * never contains it. History is capped by count and by bytes, because
 * localStorage throws once it is full and a thrown quota error in the middle of
 * saving a solution would lose the solution the student just waited for.
 */

export const SETTINGS_KEY = 'muhandis.settings.v1';
export const HISTORY_KEY = 'muhandis.history.v1';
export const MAX_ENTRIES = 40;
export const MAX_BYTES = 1800000;

const readJson = (storage, key, fallback) => {
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    const value = JSON.parse(raw);
    return value === null || value === undefined ? fallback : value;
  } catch (error) {
    return fallback;
  }
};

export function createStore(storage = globalThis.localStorage) {
  const settings = () => {
    const value = readJson(storage, SETTINGS_KEY, {});
    return {
      apiKey: typeof value.apiKey === 'string' ? value.apiKey : '',
      model: typeof value.model === 'string' && value.model ? value.model : 'gemini-2.5-flash',
      uiLanguage: value.uiLanguage === 'ar' ? 'ar' : 'en',
      viewLanguage: ['both', 'en', 'ar'].includes(value.viewLanguage) ? value.viewLanguage : 'both'
    };
  };

  const saveSettings = (patch) => {
    const next = { ...settings(), ...patch };
    storage.setItem(SETTINGS_KEY, JSON.stringify(next));
    return next;
  };

  const removeKey = () => saveSettings({ apiKey: '' });

  const history = () => {
    const value = readJson(storage, HISTORY_KEY, []);
    if (!Array.isArray(value)) return [];
    return value.filter((entry) => entry && entry.id && entry.solution);
  };

  const writeHistory = (entries) => {
    // Trim until it fits: oldest first, and if a single entry is too big, drop
    // the thumbnails before dropping the solutions.
    let list = entries.slice(0, MAX_ENTRIES);
    for (let attempt = 0; attempt < 6; attempt += 1) {
      try {
        storage.setItem(HISTORY_KEY, JSON.stringify(list));
        return list;
      } catch (error) {
        if (list.length > 1) {
          list = list.slice(0, Math.max(1, Math.floor(list.length / 2)));
        } else if (list.length === 1 && list[0].thumb) {
          list = [{ ...list[0], thumb: '' }];
        } else {
          return list;
        }
      }
    }
    return list;
  };

  const addToHistory = (entry) => {
    const list = [entry, ...history().filter((item) => item.id !== entry.id)];
    return writeHistory(list);
  };

  const removeFromHistory = (id) => writeHistory(history().filter((entry) => entry.id !== id));
  const clearHistory = () => writeHistory([]);
  const historyBytes = () => {
    try {
      return (storage.getItem(HISTORY_KEY) || '').length;
    } catch (error) {
      return 0;
    }
  };

  return { settings, saveSettings, removeKey, history, addToHistory, removeFromHistory, clearHistory, historyBytes };
}

/** A stable id without a dependency. */
export function makeId(prefix = 's') {
  const random = Math.random().toString(36).slice(2, 8);
  return prefix + '-' + Date.now().toString(36) + '-' + random;
}

/** The line the history list shows, from whatever the solution named itself. */
export function titleOf(solution) {
  const concept = solution && solution.concept;
  if (concept && (concept.en || concept.ar)) return concept;
  const problem = solution && solution.problem;
  if (problem && problem.en) return { en: problem.en.split(/[.\n]/)[0].slice(0, 70), ar: (problem.ar || '').split(/[.\n]/)[0].slice(0, 70) };
  return { en: 'Untitled problem', ar: 'مسألة بلا عنوان' };
}
