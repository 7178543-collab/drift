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
