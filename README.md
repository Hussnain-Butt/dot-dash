# Dot-Dash

Live app: https://hussnain-butt.github.io/dot-dash/

One-switch Morse code voice communicator for people who cannot speak and can barely
move. Type with a single switch in Morse code; the browser speaks the message aloud.
Free, browser-based, nothing to install. Kiroween 2026 entry — Resurrection category.

## How to use

Open the [live app](https://hussnain-butt.github.io/dot-dash/). Press and hold the space bar or the big brass key on screen. A short press is a dot, a long press is a dash. Pause to end a letter. Type WATER (`.-- .- - . .-.`) and press the Speak button to hear "I need water". Eight dots erase the last letter. `.-.-` speaks the current message.

Tested in Chrome and Edge on Windows.

## Run locally

Node.js `^22.22.2`, `^24.15.0`, or `26` and later is required.

```
npm ci
npm run dev      # app opens at http://localhost:5173/dot-dash/
npm test
npm run build
```

## Third-party libraries

| Library | Version | Licence |
|---------|---------|---------|
| [Vite](https://vite.dev/) | 8.3.5 | MIT |
| [TypeScript](https://www.typescriptlang.org/) | 7.0.2 | Apache-2.0 |
| [Vitest](https://vitest.dev/) | 5.1.0 | MIT |
| [fast-check](https://fast-check.dev/) | 4.10.2 | MIT |
| [jsdom](https://github.com/jsdom/jsdom) | 30.1.3 | MIT |
| [@types/jsdom](https://www.npmjs.com/package/@types/jsdom) | 30.0.0 | MIT |
| [GitHub Actions](https://github.com/actions) (checkout, setup-node, upload-pages-artifact, deploy-pages) | — | MIT |

## Kiro

| Item | File | Purpose |
|------|------|---------|
| `dot-dash` agent | `.kiro/agents/dot-dash.json` | Custom agent that follows all project steering, works test-first, and tackles one spec task at a time. |
| Stop hook | `.kiro/hooks/stop-verify.json` | Runs `npm run build` and `npm test` at the end of every agent turn so type errors and failing tests surface before a task is marked done. |
| PreToolUse guard | `.kiro/hooks/block-network-calls.json` | Blocks any file write under `src/` that introduces a runtime network call (`fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator.sendBeacon`, or an HTTP/HTTPS URL import), enforcing the tech.md no-network-calls rule. |

## Licence

MIT — see [LICENSE](./LICENSE).
