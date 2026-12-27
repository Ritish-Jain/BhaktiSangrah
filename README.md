# भक्ति संग्रह · BhaktiSangrah

A mobile-first devotional lyrics website: more than 70 Hindu and Jain aartis, chalisas, bhajans, stotras and mantras in
Hindi and English letters, with the meaning of every verse, a voice that reads along, and full offline reading.

**Live: [mybhaktisangrah.vercel.app](https://mybhaktisangrah.vercel.app)**

| Home | Listen, line by line | Meaning | Saved, in dark theme |
| --- | --- | --- | --- |
| ![Home page with gods listed by picture](docs/home.webp) | ![Hanuman Chalisa with the line being read marked](docs/listen.webp) | ![Each verse with its meaning in Hindi and English](docs/meaning.webp) | ![Saved prayers with handles to reorder them](docs/saved.webp) |

## Why

Most lyrics websites are crowded with advertisements, hard to read on a phone and useless without a signal. This one is built
for someone holding a phone during prayer: large text, nothing in the way, and it works without internet.

## What it does

- **Read** in Hindi, in English letters, or with the meaning below each verse. Text size, line spacing, four themes,
  auto-scroll, full screen, and the screen stays awake.
- **Listen** to a recorded Hindi voice. The line being read is marked, a tap on any line jumps there, and the speed goes
  from 0.6× to 1.6×.
- **Search** titles, gods, lyrics and meanings in either script. Spelling is forgiving: "arti" finds "aarti", "shree" finds "shri".
  A search for "strength wisdom" finds the prayers whose meaning says so, shows that line and opens the Meaning view.
- **Jap counter**: tap a large circle to count, see each mala of 108 (or 54, 27, 21, 11) fill a ring, take one back or reset. A soft bell rings when a mala is complete.
  The count stays on the device, the phone buzzes at each full mala, and the screen stays awake.
- **Save** prayers for a daily routine, drag them into order, and read them one after another.
- **Offline** reading of every prayer opened before, or of all of them at once. It can be added to a phone's home screen.

## How it is built

| Part | Choice |
| --- | --- |
| Website | Static HTML from a Node.js generator, plain JavaScript and CSS, no framework and no npm packages |
| Content | One plain text file per prayer, checked at build time |
| Offline | Service worker, Cache API and web app manifest |
| Voice | Kokoro-82M speech model run on a computer beforehand; the Web Speech API as the fallback |
| Hosting | Vercel, published on every push to `main` |

```
content/*.txt ──► build.mjs ──► dist/ ──► Vercel ──► browser + service worker
voice/*.m4a   ──────▲
```

The website is about 1,000 lines of code. The Hanuman Chalisa page, with every meaning, is a 12 KB download,
and the whole page script is 10 KB (compressed).

## Interesting problems

**Pronouncing Hindi and Sanskrit.** Hindi drops many short "a" sounds that are written (राम is "Ram"), while Sanskrit keeps
them. Standard text-to-speech gets both wrong in old devotional language. The recording tool has its own spelling-to-sound
rules for each language and uses them wherever they disagree with eSpeak NG. Code: [`tools/voice`](tools/voice).

**Keeping voice and text together.** The build compares each recording with the present words. If a line was edited later, that
recording is left out and the phone's own voice takes over, so the site never reads something other than what is on the screen.

**Working on a weak signal.** Pages come from the network first, but a saved copy is shown if the network takes more than three
seconds. If a recording stalls, reading carries on from the same line with the device's voice.

**Mistakes by a non-programmer.** Content is edited by hand, so the build explains problems in plain words, naming the file and
what is wrong. A failed build never replaces the working website.

**Privacy and safety.** The site has no accounts, no trackers and no database, and sets no cookies of its own. Saved prayers and settings stay on the device, and
a strict Content Security Policy blocks outside scripts.

**Prayer requests.** The form in Settings sends only the name and link typed in. `api/ask.js` (a Vercel function) files them as an issue in this public GitHub project, so visitors need no account. It needs `GITHUB_TOKEN` in Vercel: a fine-grained token for this repository only, with "Issues: Read and write". Without it, the form opens GitHub's own issue page instead. Test it with `node tools/ask.test.mjs`.

## Run it

Needs Node.js 22 or newer. There is nothing to install.

```
npm start        # http://localhost:3000, rebuilds when a file changes
npm run build    # writes the website to dist/
```

## Project map

| Path | What is there |
| --- | --- |
| `content/` | The prayers, gods and types |
| `build.mjs`, `views.mjs` | The generator and its page templates |
| `translit.js` | Hindi script to English letters |
| `assets/` | Styles, page script, service worker, fonts |
| `voice/`, `tools/voice/` | The recordings, and the tool that makes them |

More: [adding and editing prayers](GUIDE.md) · [requirements](REQUIREMENTS.md) · [recording the voice](tools/voice/README.md)

## Credits

The prayers are traditional. Pictures of the gods are from old prints marked public domain on Wikimedia Commons, listed in the
[guide](GUIDE.md#gods-and-types). Voice: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0). Fonts: Mukta and
Tiro Devanagari Hindi. Videos are played from YouTube and belong to their channels.

["Sita Ram" by Chantalananda](https://archive.org/details/jamendo-095018), on the Sita Ram Jaap page, is shared under
[CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/): free to use with credit, not for commercial use. Only the file
size was made smaller.
