# Nice Try

**The daily scam game.** Five calls, messages and emails a day. Some are real, some want your money. Trust them, or stamp them *Nice try*.

Free, no account, works offline, in English, Русский, Español, Türkçe and Қазақша.

## What is inside

- **Today's five.** The same five for everyone in the world, worked out on the device from the date.
- **Practice.** A hundred scenes, fifteen kinds of scam, with real messages mixed in. Trusting nobody is not the goal.
- **Family code.** Two secret words that change every two minutes, against cloned voices. One QR code, read in the same room, and it works without the internet.
- **Message check.** Paste a message and see the warning signs, on your own device.
- **Already paid?** What to do in the first hour, with official contacts for eleven countries.
- **Team drills.** Ten messages for a company, results without names and without a server.

## How it works

A static site. TypeScript, no framework, **no run-time dependencies**, about 30 KB of script for the game. Pages are printed at build time, so they read well before any script runs. See [SECURITY.md](SECURITY.md) for what is protected and what is not.

```
src/core      rules without a screen: schedule, scoring, cryptography, QR, message check
src/content   every word, by language
src/ui        what draws the screen
src/entry     one start file per page
tools         build, local server, icons, content check
test, e2e     tests in Node and in a real Chrome
```

## Working on it

Node 22.18 or newer, and Chrome for the browser tests.

```bash
npm ci
npm run check && npm test
npm run build && npm run serve
npm run e2e
```

`site.config.json` holds the public address, the address of the repository and the e-mail for companies (empty: the link opens an issue).

## Adding scenes

1. Add a line at the **end** of `src/content/scenes.ts`. The order is the daily schedule, so never insert in the middle.
2. Add the words to `src/content/scenes/en.txt` and to every other language. The format is explained at the top of `src/core/parse.ts`.
3. Add a release to `RELEASES` in `src/core/daily.ts` with the first day it counts for. Days already played stay as they were.
4. `npm test` checks that all languages tell the same story and that every address ends in `.example`.

Rules for scenes: only invented companies and people, only addresses ending in `.example`, no real phone numbers, no trick that is not already widely known, and an explanation that helps rather than blames.

## Sources

- *Global State of Scams 2026*, GASA and Outseer
- Roy, G, Mukherjee: *ShieldUp! Inoculating Users Against Online Scams Using A Game Based Intervention*, 2025, arXiv:2503.12341
- FBI, *Criminals Use Generative Artificial Intelligence to Facilitate Financial Fraud*, I-120324-PSA

Pictures and their origins: [public/img/SOURCES.md](public/img/SOURCES.md).

## Rights

See [LICENSE](LICENSE). The typeface Rubik is under the SIL Open Font License 1.1.
