# DRIFT server (four players)

Plain Node 22, no packages. `node server/server.js` → http://localhost:8787 (WebSocket at `/ws`). It runs on Taylor's Bazzite PC: setup in `docs/server-bazzite.md`.

- World: `server/data/world.json` and `quest_first_warp.json`, made by `python3 tools/world.py` from ChatGPT's drafts in `chatgpt/world/`. Rerun it when those change.
- Each place is a room. The server relays positions and chat to the others in your room. A room with nobody in it costs nothing.
- Leaving a room: `warp` to another place in the same system (needs a fitted warp drive that can carry the ship; 10–30 s by distance), or `gate` while at a gate place (5 s, you arrive at the gate on the other side).
- Accounts: the first `hello` makes a pilot and returns a token; later visits send the token. Saved to `server/save/players.json` (not in git).
- Env: `PORT`, `MAX_ONLINE` (4), `MAX_ACCOUNTS` (8), `TIME_SCALE` (tests), `SAVE`, `FREE_WARP` (1 = warp without finishing the first quest; sandbox and older tests).
- First quest "A Way Out" is tracked here per pilot: step, cut parts, banked parts, workshop scrap, the warpS you built. Warp is locked until your own drive is built and fitted.
- The game page connects with its **Online** button (src/net.js; WebSocket to `/ws` on the same host by default). Each player's own browser runs their fight; the server relays positions, ship designs and chat.
- Not yet: the server trusts the ship mass and design it's told (other players' layouts are sent in full), and there's no shared simulation. Wrecks, salvage and ore are decided in each player's browser, not by the server. ChatGPT's (Phill's) online milestone, Dec 3: one shared wreck whose recovery the server decides, banked once, surviving a reconnect.

Restward contracts (from `chatgpt/world/contracts-rest.txt`, data in `server/data/contracts_rest.json`): after A Way Out, `accept {id}` at the Rest (one at a time), `turnin {id}` for the battery job, `abandon`, `contracts`. Warp jobs pay only for a warp that started after you accepted; the tank job needs a tank cut at the objective place after accepting and banked at the Rest; rewards pay once and the cooldown is saved per pilot. Replies: `contracts`, `paid`.

Messages (JSON): `hello {name|token}` · `ship {name, mass, warpCap}` · `warp {to}` · `gate` · `pos {x,y,a,vx,vy}` · `chat {text}` · `map {system}`.
Replies: `welcome`, `room`, `join`, `leave`, `pos`, `travel`, `quest`, `chat`, `map`, `err`.
Test: `python3 tests/server_test.py`.
