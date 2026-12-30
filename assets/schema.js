/**
 * The shape of an answer, and the code that makes a model's answer fit it.
 *
 * The schema is sent to Gemini as a response schema, so the model writes JSON
 * that matches it instead of prose this page would have to guess at. The
 * normaliser is the second line of defence: a model can still return a string
 * where an object was asked for, an empty array, or a missing field, and none of
 * that should reach the renderer as undefined.
 */

/** One sentence in both languages. */
const bilingual = (description) => ({
  type: 'OBJECT',
  description,
  properties: {
    en: { type: 'STRING', description: 'English, written for an engineering student' },
    ar: { type: 'STRING', description: 'Arabic, written as an Arabic-speaking engineer writes it' }
  },
  required: ['en', 'ar'],
  propertyOrdering: ['en', 'ar']
});

export const SOLUTION_SCHEMA = {
  type: 'OBJECT',
  properties: {
    readable: {
      type: 'BOOLEAN',
      description: 'true when the photo shows an engineering problem that can be solved, false otherwise'
    },
    note: bilingual('One sentence to the student. When readable is false, say what the photo shows instead.'),
    problem: bilingual('The problem restated in your own words, naming every quantity with its value and unit'),
    concept: bilingual('The concept being tested, in a few words'),
    given: {
      type: 'ARRAY',
      description: 'Every quantity the problem gives or that you read from the drawing',
      items: {
        type: 'OBJECT',
        properties: {
          quantity: bilingual('What the quantity is, for example the applied force'),
          symbol: { type: 'STRING', description: 'Latin symbol, for example F' },
          value: { type: 'STRING', description: 'Number as written, for example 12.5 or 3/4' },
          unit: { type: 'STRING', description: 'SI unit symbol, for example N, or empty when there is none' }
        },
        required: ['quantity', 'symbol', 'value', 'unit'],
        propertyOrdering: ['quantity', 'symbol', 'value', 'unit']
      }
    },
    steps: {
      type: 'ARRAY',
      description: 'The solution, one step per element, in the order a student would write it',
      items: {
        type: 'OBJECT',
        properties: {
          title: bilingual('What this step does, a few words'),
          work: bilingual('The equations and the substitution for this step, as LaTeX'),
          why: bilingual('Why this step is allowed and what it means physically')
        },
        required: ['title', 'work', 'why'],
        propertyOrdering: ['title', 'work', 'why']
      }
    },
    answer: bilingual('The final answer with its unit, as LaTeX and as words'),
    checks: bilingual('Dimension check, order of magnitude, and a limiting case'),
    assumptions: bilingual('What had to be assumed because the photo does not show it'),
    practice: {
      type: 'ARRAY',
      description: 'Three practice questions on the same concept, increasing in difficulty',
      items: {
        type: 'OBJECT',
        properties: {
          question: bilingual('The question'),
          hint: bilingual('One line that points at the method without giving the answer'),
          answer: bilingual('The full answer with the working, short'),
          concept: bilingual('The idea this question drills')
        },
        required: ['question', 'hint', 'answer', 'concept'],
        propertyOrdering: ['question', 'hint', 'answer', 'concept']
      }
    }
  },
  required: ['readable', 'problem', 'concept', 'steps', 'answer', 'checks', 'assumptions', 'practice'],
  propertyOrdering: ['readable', 'note', 'problem', 'concept', 'given', 'steps', 'answer', 'checks', 'assumptions', 'practice']
};

/** A string, or an object with both languages, becomes { en, ar }. */
export function bilingualOf(value) {
  if (value && typeof value === 'object') {
    return {
      en: typeof value.en === 'string' ? value.en : '',
      ar: typeof value.ar === 'string' ? value.ar : ''
    };
  }
  if (typeof value === 'string') return { en: value, ar: '' };
  return { en: '', ar: '' };
}

const asArray = (value) => (Array.isArray(value) ? value : []);

/** Make an answer safe to render: every field present, every string a string. */
export function normaliseSolution(raw) {
  const value = raw && typeof raw === 'object' ? raw : {};
  const steps = asArray(value.steps)
    .map((step) => ({
      title: bilingualOf(step && step.title),
      work: bilingualOf(step && step.work),
      why: bilingualOf(step && step.why)
    }))
    .filter((step) => step.title.en || step.title.ar || step.work.en || step.work.ar);

  const given = asArray(value.given)
    .map((row) => ({
      quantity: bilingualOf(row && row.quantity),
      symbol: row && typeof row.symbol === 'string' ? row.symbol : '',
      value: row && row.value !== undefined && row.value !== null ? String(row.value) : '',
      unit: row && typeof row.unit === 'string' ? row.unit : ''
    }))
    .filter((row) => row.symbol || row.quantity.en || row.value);

  const practice = asArray(value.practice)
    .map((item) => ({
      question: bilingualOf(item && item.question),
      hint: bilingualOf(item && item.hint),
      answer: bilingualOf(item && item.answer),
      concept: bilingualOf(item && item.concept)
    }))
    .filter((item) => item.question.en || item.question.ar);

  return {
    readable: value.readable === undefined ? steps.length > 0 : Boolean(value.readable),
    note: bilingualOf(value.note),
    problem: bilingualOf(value.problem),
    concept: bilingualOf(value.concept),
    given,
    steps,
    answer: bilingualOf(value.answer),
    checks: bilingualOf(value.checks),
    assumptions: bilingualOf(value.assumptions),
    practice
  };
}

/** What a solution needs before it is worth showing. */
export function missingParts(solution) {
  const missing = [];
  if (!solution.readable) return missing;
  if (!solution.problem.en && !solution.problem.ar) missing.push('problem');
  if (!solution.steps.length) missing.push('steps');
  if (!solution.answer.en && !solution.answer.ar) missing.push('answer');
  return missing;
}
