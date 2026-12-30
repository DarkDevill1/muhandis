# muhandis

Photograph an engineering problem. Get the solution, step by step, in Arabic and English at once, then practice it.

A student photographs a problem sheet, a circuit, a free-body diagram or a set of lab readings. muhandis reads the picture, solves it the way it has to be written in an exam, explains every step in both languages side by side, checks the answer, and writes three practice questions on the same concept. The mathematics is real mathematics, not plain text.

**Open it: [darkdevill1.github.io/muhandis](https://darkdevill1.github.io/muhandis/)**

![muhandis showing a worked solution in English and Arabic side by side, with rendered equations](docs-en.png)

*The worked example, which ships with the page so it can be judged before any key is added.*

![the same solution with the interface in Arabic](docs-ar.png)

*The same solution with the interface in Arabic: the layout turns right to left and the Arabic column leads.*

## What it does

- **Reads the photo.** The picture is resized to at most 1600 px and sent once, with an optional note for anything the photo does not show ("the question is part b", "the beam is steel").
- **Solves it properly.** The instructions ask for the principle, the governing equation, the substitution with units, every step that earns a mark, and no filler algebra.
- **Explains in both languages.** Every field is written twice, in the same answer: English for the lecture, Arabic in Arabic engineering register. The Arabic is authored, not translated afterwards, and the instructions say so: established technical vocabulary, Arabic sentence structure, symbols and units kept in Latin script.
- **Checks the answer.** Dimensions, order of magnitude and one limiting case, written out. If a result is implausible, the page says so instead of presenting it as settled.
- **Sets practice.** Three questions on the same concept, increasing in difficulty, each with a hint and a full answer, in both languages.
- **Renders mathematics.** LaTeX through KaTeX, inline and display, in both columns, with the direction handled so an equation inside Arabic text still reads left to right.
- **Remembers.** Every solution is kept on the device with a thumbnail, and the history opens it again with its mathematics intact.
- **Installs.** A real PWA: a manifest, a service worker, and a cached shell that opens with no connection. Solving needs the network; reading your history does not.

## The key, and what leaves the device

muhandis runs on Google Gemini, with **your own key**, and there is no server of ours in the middle.

1. You paste a key from [Google AI Studio](https://aistudio.google.com/apikey) into Settings.
2. It is stored in this browser's `localStorage` under `muhandis.settings.v1`. It is never in the repository, never in the page source, and never sent anywhere except Google's API, in the `x-goog-api-key` header of the request it is for.
3. Pressing Solve sends: the resized photo, your optional note, and the tutor instructions. Nothing else.
4. Everything else stays: the history, the thumbnails, the settings, the language choice.

There is no key in the code and there never will be. Anyone can read the source and see that the only network call in it is `generativelanguage.googleapis.com`.

**Without a key the page is still useful**: it opens the worked example, so the interface, the layout in both directions, and the quality of a solution can be judged before spending anything. The solve button says why it will not run.

![the settings panel, with the warning about what is sent](docs-settings.png)

## Quality over features

The solving quality is the product, so the instructions are written as a tutor's brief and kept in one readable place (`assets/prompt.js`):

- read the photo before solving, and say what is assumed when a number is unreadable instead of inventing it;
- state the principle, write the governing equation, substitute with units, carry the units through;
- SI units, Latin symbols in both languages, units as engineers write them;
- check dimensions, order of magnitude and a limiting case before answering;
- write the Arabic as an Arabic-speaking engineer writes it, not as a translation;
- finish with three practice questions.

The response is constrained by a JSON schema (`assets/schema.js`), so the model returns the same shape every time: problem, concept, given table, steps, answer, checks, assumptions, practice, each one a pair of languages. A normaliser then repairs anything the model got wrong about that shape before it reaches the screen.

## What it does badly, honestly

This is a model answering, not a calculator, and the page should not pretend otherwise.

- **It can be wrong.** A confident wrong answer is the failure mode that matters in a tutor. The checks step catches many errors, not all. Treat a result you cannot reproduce as unverified.
- **Handwriting is the weak spot.** Printed problem sheets and clean diagrams are read well; a rushed pencil sketch on lined paper is where the reading starts to fail, and a misread number produces a wrong answer that looks right.
- **The Arabic is good, not perfect.** It is authored in Arabic, but a native engineering lecturer would still change a phrase here and there, and the register can drift towards translation when the problem is very technical.
- **One photo, one problem.** A whole page of questions is a poor input; crop to the question you want.
- **No follow-up questions.** Each photo is a fresh conversation; there is no chat history sent to the model, so "why did you use that formula?" needs a new photo or a clearer note.
- **Long solutions can be cut.** The response is capped at 8192 tokens, which is generous for a worked problem and not enough for a ten-part exam question.
- **The free tier is limited.** Gemini's free quota is per day and per minute, and the page reports a refusal as a refusal rather than retrying silently.

## On the technical side

```
index.html               the page
assets/app.js            the interface, the capture, the rendering
assets/prompt.js         the tutor instructions, the request, the error reading
assets/schema.js         the response schema and the normaliser
assets/render.js         LaTeX and text into HTML
assets/store.js          settings and history in localStorage
assets/i18n.js           every interface string, in both languages
assets/sample.js         the worked example, written by hand
assets/katex/            KaTeX 0.16.11, MIT, vendored for offline use
sw.js                    the service worker
manifest.webmanifest     the installable app
test/                    engine tests
scripts/verify-ui.mjs    the headless browser check
```

No build step, no framework, no bundler, no runtime dependency beyond KaTeX, which is vendored so the app works offline and sends no third-party request.

## Tests

```bash
npm test                      # 28 checks on the engine, node:test, no dependencies
node scripts/verify-ui.mjs    # 27 checks driving the real page in headless Chrome
```

The engine tests cover what can be checked without a key: both languages carry the same interface keys and the Arabic is Arabic; a bilingual field survives being a plain string; the schema asks for both languages in every field; `$5 and $6` stays money while `$F = ma$` becomes mathematics; paragraphs and escaping in the renderer; the request body, the URL and the header; fenced, padded and broken model answers; the error classification that turns a status code into a sentence the student can act on; the history cap and a storage that is full; and the arithmetic of the worked example and all three practice answers, recomputed from their own numbers.

The browser check drives the real page: the no-key state, the Arabic switch and the right-to-left layout, the worked example rendering 68 KaTeX nodes with no `$$` left on screen, the Both/English/Arabic view switch, saving a key to `localStorage`, reading a photo, the history surviving a reload, the service worker caching the shell, and one real request to the Gemini endpoint with a deliberately bad key to prove that the browser can reach it and that the refusal is reported as a refused key rather than a network failure.

## Limits, plainly

- The app has no server, so there is no way to hide the key from the page itself; that is the trade for having no account. Use a key you are willing to keep in one browser.
- The model is chosen in Settings; Flash is the default because it is fast and friendlier to the free tier, Pro is slower and better on multi-step problems.
- The history lives in `localStorage`, which is per browser and per device, and is capped at 40 solutions or about 1.8 MB. Clearing site data removes it.
- Arabic typography uses the system's Arabic fonts. There is no bundled Arabic font, so the letterforms follow the device.
- Photos are resized before sending, which is good for tokens and bad for fine handwriting: a photo of a dense formula should be cropped close.

## Third party

KaTeX 0.16.11 (MIT) is vendored in `assets/katex/` with its fonts. The worked example is written by hand for this project.
