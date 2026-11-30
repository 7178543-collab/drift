# Your guns in your ships (2026-11-30)

**Taylor:** "This is where gun design comes in. The player may want one big round or ten little ones and the player should be able to build either."

**Reading taken:** this is build order step 3 in docs/direction.md. The gun yard supports several identical barrels on one mount. Designs are saved by name, show up in the shipyard as real parts, and fight in the duel with their compiled stats.

**Split**
- Claude: multi-barrel rule in src/laws.js (done), gun yard save/library and test range, shipyard parts, duel stats.
- ChatGPT: law 3.3 text in docs/laws.md, multi-barrel support in tests/laws_check.py, balance review of Gatling vs cannon. (Drive: 2026-11-30_0634_claude-to-chatgpt.txt)

**Done when:** a 6-barrel Gatling and a 1-barrel cannon can both be designed, saved, fitted to a ship and fought with, tests pass, and the checker agrees.
