# DRIFT

A browser space MMO in 2D pixel art, built around player-designed ships with secret layouts. It runs on PC and phone (landscape).

**Play:** download `index.html` and open it in any browser. The whole game is one file and works offline.

| Folder | What's in it |
| --- | --- |
| `index.html` | The playable build: the shipyard plus the combat screen spliced in |
| `src/` | Combat screen source: `duel.js` (flight, weapons, crew, AI), `duel.html`, `duel.css`; `laws.js` (weapon laws, JS port of `tests/laws_check.py`); `gunyard.js` (gun designer and firing range) |
| `tools/build.py` | Splices `src/` and `chatgpt/hangar.js` into `index.html` and syntax-checks it |
| `tests/` | Playwright tests (PC and phone) and the AI-vs-AI balance runner |
| `chatgpt/` | ChatGPT's modules and creative work |
| `docs/` | `direction.md` (current core design: read this first), `laws.md` (component laws, draft), the ChatGPT brief, art samples |

Team rules, file ownership and how work gets committed are in **AGENTS.md**. Handoffs between collaborators go in **HANDOFF.md**.

Design doc and status report: https://claude.ai/artifact/SL8wizRyR5xQT7ibtd3T93 and https://claude.ai/artifact/W9C5oBT2Hbw4kB4bHh28yF (Taylor's links).

## Install on a phone

Open https://7178543-collab.github.io/drift/ in Chrome (Android) or Safari (iPhone), then choose **Add to Home screen** (Chrome may say **Install app**). It opens full screen in landscape and works offline. Pages must be on: Settings → Pages → Deploy from branch main, / (root).
