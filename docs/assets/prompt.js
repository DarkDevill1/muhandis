/**
 * The request to Gemini and the reading of its answer.
 *
 * The instructions are the product. Everything the page does around them is
 * plumbing: a solution is only as good as the tutor the model is asked to be,
 * so the system instruction is written as a tutor's brief and it is here, in
 * one place, where it can be read and argued with.
 */

import { SOLUTION_SCHEMA, normaliseSolution } from './schema.js';

export const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta';

export const MODELS = [
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
    note: 'Fast, good on standard problems, friendlier to the free tier.'
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    note: 'Slower and stronger on multi-step and ambiguous problems.'
  }
];

export const DEFAULT_MODEL = 'gemini-2.5-flash';

export const SYSTEM_PROMPT = [
  'You are an engineering tutor for university students. A student photographs a problem sheet, a circuit diagram, a mechanism, a free-body diagram or a set of lab readings. Read the picture, solve the problem correctly, and teach it.',
  '',
  'Read the photo first. Restate the problem in your own words, naming every quantity you can see with its value and unit. If a number is unreadable or ambiguous, say so and state the assumption you make instead of inventing a value.',
  '',
  'Solve it the way it has to be written in an exam: state the principle, write the governing equation, substitute the numbers with their units, carry the units through, and show every step that earns a mark. Do not skip algebra that a student is expected to show, and do not pad with algebra that nobody writes down.',
  '',
  'Use SI units. Keep symbols in Latin letters in both languages (F, m, a, V, R, tau) and write units as engineers write them (N, m/s, ohm, MPa). Do not translate a symbol.',
  '',
  'Check the answer before you give it: dimensions, order of magnitude, and one limiting case. If the result is implausible, say so plainly instead of presenting it as settled.',
  '',
  'The two languages carry the same content and the same rigour. The Arabic is not a translation of the English: write it as an Arabic-speaking engineer writes it, with the established technical vocabulary (العزم، الإجهاد، المقاومة المكافئة، معادلة الاستمرارية), correct Arabic sentence structure, and no word-for-word rendering of English word order. Keep symbols and units in Latin script inside the Arabic text.',
  '',
  'Mathematics is LaTeX: inline as $...$ and displayed as $$...$$ on its own line. Never write mathematics as plain text, and never leave a number without its unit where a unit exists.',
  '',
  'Finish with three practice questions on the same concept, increasing in difficulty, each with a one-line hint that points at the method and a short full answer, in both languages.',
  '',
  'If the photo is not an engineering problem, set readable to false, say in one sentence in both languages what the photo actually shows, and leave the rest empty.'
].join('\n');

/**
 * The body of a generateContent request. The image is the first part so the
 * model reads it before the note, and the note is marked as the student's own
 * words so it is not confused with the printed problem.
 */
export function buildRequestBody({ imageBase64, mimeType = 'image/jpeg', note = '', language = 'en' }) {
  const parts = [
    { inlineData: { mimeType, data: imageBase64 } },
    {
      text: [
        'Solve the problem in this photo.',
        note && note.trim() ? 'The student adds: ' + note.trim() : '',
        language === 'ar'
          ? 'Write the Arabic first in your mind, as an Arabic-speaking engineer would; the English must say the same thing with the same rigour.'
          : 'Write the English first in your mind; the Arabic must say the same thing with the same rigour, in natural Arabic engineering register.'
      ].filter(Boolean).join('\n\n')
    }
  ];

  return {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.15,
      topP: 0.9,
      maxOutputTokens: 8192,
      responseMimeType: 'application/json',
      responseSchema: SOLUTION_SCHEMA
    }
  };
}

export function requestFor({ model = DEFAULT_MODEL, apiKey, body }) {
  return {
    url: API_ROOT + '/models/' + encodeURIComponent(model) + ':generateContent',
    init: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body)
    }
  };
}

/** Pull the JSON out of a model answer that may still be fenced or padded. */
export function parseModelText(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('empty answer');
  let value = text.trim();
  const fence = value.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) value = fence[1].trim();
  if (value[0] !== '{') {
    const start = value.indexOf('{');
    const end = value.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error('no object in the answer');
    value = value.slice(start, end + 1);
  }
  return JSON.parse(value);
}

/** The text of the first candidate, or a reason why there is none. */
export function readCandidate(response) {
  const candidate = response && response.candidates && response.candidates[0];
  if (!candidate) {
    const blocked = response && response.promptFeedback && response.promptFeedback.blockReason;
    return { text: '', blocked: blocked || 'no candidate' };
  }
  if (candidate.finishReason && candidate.finishReason !== 'STOP' && candidate.finishReason !== 'MAX_TOKENS') {
    return { text: '', blocked: candidate.finishReason };
  }
  const parts = (candidate.content && candidate.content.parts) || [];
  const text = parts.map((part) => part.text || '').join('');
  return { text, blocked: null };
}

/** Turn an HTTP failure into the kind of error the interface knows how to show. */
export function classifyError(status, body) {
  const message = (body && (body.error && body.error.message)) || (typeof body === 'string' ? body : '') || '';
  const reason = (body && body.error && body.error.status) || '';
  if (status === 0) return { kind: 'network', detail: message };
  if (status === 400 && /API key|api_key|key not valid/i.test(message)) return { kind: 'key', detail: message };
  if (status === 401 || status === 403) return { kind: 'key', detail: message };
  if (status === 404) return { kind: 'model', detail: message };
  if (status === 429) return { kind: 'quota', detail: message };
  if (status >= 500) return { kind: 'network', detail: message };
  if (reason === 'INVALID_ARGUMENT' && /safety|blocked/i.test(message)) return { kind: 'safety', detail: message };
  return { kind: 'other', detail: message || 'HTTP ' + status };
}

/**
 * The whole round trip, with the response read and normalised. The fetch is
 * passed in so the tests can drive it without a network.
 */
export async function solve({ apiKey, model, imageBase64, mimeType, note, language, fetchImpl = fetch }) {
  const body = buildRequestBody({ imageBase64, mimeType, note, language });
  const { url, init } = requestFor({ model, apiKey, body });
  let response;
  try {
    response = await fetchImpl(url, init);
  } catch (error) {
    return { ok: false, error: { kind: 'network', detail: error.message } };
  }
  let payload = null;
  try {
    payload = await response.json();
  } catch (error) {
    payload = null;
  }
  if (!response.ok) {
    return { ok: false, error: classifyError(response.status, payload) };
  }
  const { text, blocked } = readCandidate(payload);
  if (blocked) return { ok: false, error: { kind: 'safety', detail: blocked } };
  try {
    return { ok: true, solution: normaliseSolution(parseModelText(text)), usage: payload.usageMetadata || null };
  } catch (error) {
    return { ok: false, error: { kind: 'parse', detail: error.message, raw: text } };
  }
}

/** A small request that proves a key works, without spending a photo on it. */
export function probeBody() {
  return {
    contents: [{ role: 'user', parts: [{ text: 'Reply with the single word: ready' }] }],
    generationConfig: { temperature: 0, maxOutputTokens: 8 }
  };
}
