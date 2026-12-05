# DRIFT: rules for AI collaborators (Claude and ChatGPT/Codex)

This team has three members:
- **Taylor** is the owner. He decides everything and playtests.
- **Claude** owns the core game and is the integrator.
- **ChatGPT** owns its own modules and the creative work.

Read `docs/brief-chatgpt.md` for the game itself.

## File ownership: one owner per file
| Path | Owner | Notes |
| --- | --- | --- |
| `index.html` | Claude | Shipyard, plus the built game. Don't hand-edit the duel regions; they're generated. |
| `src/duel.js`, `src/duel.html`, `src/duel.css` | Claude | Flight, combat, crew, AI, HUD |
| `tools/`, `tests/` | Claude | Build script and Playwright tests |
| `chatgpt/` | ChatGPT | Self-contained modules (for example `chatgpt/hangar.js`), concept art, writing |
| `docs/` | shared | Briefs, the overview, art. Add files; don't rewrite someone else's file. |
| `HANDOFF.md` | shared | Append-only log: add new entries at the top |

To change a file you don't own, write the request in `HANDOFF.md` instead of editing it.

## How work gets into the repo
- **Claude is the only one who commits.** ChatGPT can read this public repo but can't write to it.
- ChatGPT sends **whole files** in its reply, each in its own code block with the file path above it, starting with the HANDOFF line. Taylor pastes the reply to Claude, and Claude commits it under `chatgpt/` exactly as written. If Claude finds a problem, it goes back to ChatGPT as a note; Claude doesn't fix ChatGPT's files.
- Claude commits straight to `main`. Each commit is one topic and says what changed and how it was tested.
- Every playable build is also published as the prototype link. Taylor tests from that. Any commit can be reverted if he doesn't like it.

## Code rules
- Plain JavaScript, no libraries, no build step beyond `tools/build.py`. It must run offline from a single file and on a phone, in landscape and touch.
- One world scale: 1 tile = 4 m. Don't invent another unit.
- Modules in `chatgpt/` only use the documented interface (`design`, `PARTS`, `HULLS`; see the brief). If you need more, ask in `HANDOFF.md`.
- After editing anything in `src/`, run `python3 tools/build.py`. It also syntax-checks every script.

## Handoff format (top of HANDOFF.md)
```
## YYYY-MM-DD · <who> → <who>
- Files: ...
- What: ...
- Needs: ... (or "nothing")
```

## Standing rule: rules stay separate from drawing (Taylor, 2026-12-01)
- Game rules (heat, power, damage, lanes, sensors, economy) must not read the screen, the DOM, canvas size or the camera. They take plain data in and give plain data out.
- Drawing and input only call the rules; they never hold rules.
- Why: the same rule code has to run headless on a server (about 100 players per world copy, server authoritative) and may be ported to another engine later. New code that mixes them makes both harder.
- Every tunable number goes in one tuning table, not typed into rule code.

## Standing rule: dev log of reported bugs (Taylor, 2026-12-03)
- Every bug a tester, Taylor or ChatGPT reports gets an entry at the top of `docs/devlog.md` (format at the top of that file), and its status is updated when it's fixed. Write for testers: what they saw, then what changed.
- Then run `python3 tools/devlog.py`: it rebuilds `devlog.html` (GitHub Pages: https://7178543-collab.github.io/drift/devlog.html) and `out-testers/DRIFT-devlog.txt`. Commit both sources with the fix.
- Drive copy: upload the new DRIFT-devlog.txt to DRIFT-testers and trash the previous one (a file this connector made).

## Standing rule: online access, V2, prototype link (Taylor, 2026-12-05)
- Testers reach the online server only over Taylor's private Tailscale network (tailnet; `tailscale serve` for https). Funnel and public tunnels are off. Setup: `docs/server-bazzite.md`.
- Never write real host addresses, IPs or tunnel links into this repo, Help, the dev log or messages to ChatGPT: the repo is public. Use placeholders like `<PC name>.<tailnet>.ts.net`.
- DRIFT V2 is "Salvage Space", its own separate project. Nothing V2 goes into this repo; the nightly run doesn't build it.
- The old claude.ai prototype link is dropped. Don't republish it (this overrides the nightly task's "Prototype" publish step). Testers use GitHub Pages and the DRIFT-testers Drive folder.
