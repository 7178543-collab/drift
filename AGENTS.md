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

## Branches
- `main` is the playable build. Only Taylor merges into it, or approves a merge.
- Do your work on `claude/<topic>` or `chatgpt/<topic>`, and open a pull request into `main`.
- Keep each pull request to one topic. Say what changed and how you tested it.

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
