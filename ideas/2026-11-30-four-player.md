# Four-player persistent DRIFT

Taylor: "Are we stuck as a single player game? Is a ten person persistent mmo out of reach" ... "Don't need many players. Let's start with 4"

## Reading taken
Four friends share one persistent world: the same galaxy, the same Taylor's Rest, the same market. Each player keeps their own ships and store. Live co-op and PvP come after the shared world works.

## Routes (Taylor picks)
1. **Artifact, no server, $0.** Shared `db` holds the world and each player's state; `room` carries live flight between players who are online. Players must be signed into Claude and invited to the artifact. There's no authoritative server: the host's browser runs each fight. Fine among friends.
2. **Own server, ~$5–10/month.** Node with websockets and a small database. Anyone can join from a browser with no Claude account, and the server is authoritative. Taylor sets up the hosting; Claude writes the code.

## Plan (either route)
1. Split state into world (shared: stations, sites, market, other players' ships) and local (screen, input, the fight sim).
2. Accounts: who you are, your ships, your store and scrap move from localStorage to the shared store.
3. Shared galaxy: Taylor's Rest plus sites; the world ticks when someone logs in (catch-up, like Farside).
4. See other players: their ships parked or flying, and their stations.
5. Live: fly together, then PvP (one browser hosts the fight and streams state).

## Split
- Claude: all code and tests.
- ChatGPT: world content (sites, ore fields, NPC stations), market prices, and a review of the netcode plan.

## Decided
- Route 2 (own server): the other three have no Claude accounts.
- Taylor on map shape: like Farside, every place is its own small map you warp to (each station, each ore site), not one big open world like RuneScape. "I see why farside does it the way they do as they have 10000s of places."
  - This suits the server: a place is a room. The server only simulates rooms that have players in them, and the rest just sit in the database until someone warps in. The current duel arena is already one such map.
- Build and test the server here first (no cost). Hosting (~$5–10/month, Taylor's account) is only needed when it's time for the four of them to play.

## Done when
Four players log in, see the same Taylor's Rest and each other's ships, trade through one market, and two of them can fight live.

## World shape (Taylor 2026-11-30, 21:03–21:07)
- "you have a warp drive you can go anywhere in the solar system it just takes time you can hop from one ore to another but to go between solar systems you need gates"
- Farside spends about a third of play warping. Target about a tenth.
- Layout (from lore-bible §7, sent to ChatGPT to flesh out): 15 systems in three rings.
  - Centre: Sol Prime (Third Order).
  - Inner cluster of 4: Ledger hub, Bedrock home, Forge home, one contested ruin.
  - Middle belt of 6: Taylor's Rest plus 5 unclaimed ruin systems.
  - Outer edge of 4: Pathfinder Guild plus 3 deep ruins.
- About 6 places per system (station(s), 2–3 ore fields, 1–2 wrecks/ruins, one gate per neighbour), so about 90 small maps.
- Travel: in-system warp takes 10–30 s by distance and drive; a gate jump about 5 s. Taylor's Rest to the Ledger is 2–3 gates; Sol Prime about 5.
- No warp drive means you can't leave your place. Warp drives already have weight limits; now there is one per size:
  - warpS 1×1: 250 t, shuttles. New.
  - warpL 2×2: 600 t, corvettes. Raised from 300.
  - warpM 4×4: 1,500 t.
  - warpH 4×4: 8,000 t.
- Taylor: "you start without one and the first quest is going through the steps of building your first thing. And that is the warp drive." The first quest teaches the loop (fly out, salvage or mine, bring it home, build the part, fit it, first warp).

## 2026-11-30 decisions (Taylor: "All good")
- ChatGPT's world draft 1 names are approved. Draft 2 only varies the layout of each system.
- The first warp drive is built from the salvaged battery + fuel tank + 7 scrap.
- Built so far: server step 1 (rooms, warp, gates, accounts, saves) and the Online panel in the shipyard.
