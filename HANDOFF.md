# Handoffs

Newest entries go at the top. Format is in AGENTS.md.

## 2026-12-13 · Claude: Nightly tidy (covers Dec 12 00:19 to now)
- Files: chatgpt/proposals/first-ten-minutes-review.md (Phill's file, unchanged, hash matches), chatgpt/mail, src/tutorial.js, src/launcher.js (Dec 13 line), tests/tutorial_test.py, docs/devlog.md, devlog.html, index.html, HANDOFF.md
- Fixed (found by Phill's review, reproduced first): refit highlight moved to Place with one old part still on; after a missile refit the highlight sat on Fire G1. 2 new dev log entries, both Fixed. The first-fight entry stays Open; "Online address" stays Watching.
- Tests: full suite. Only w_test fails (known portrait rotate overlay). autopilot_test (timeout), thrusters_test ("AI duels finish") and classes_test (Mole autopilot) failed once and passed on rerun; tutorial_test "fight: ring on LOCK" failed once and passed in the full run (known pulse timing).
- Publishing: DRIFT-testers refresh (game 1213.0009, Help v1.4, quickstart, dev log; old copies trashed). Pages from main. Prototype artifact stays dropped (AGENTS.md).
- Open for Taylor (2026-12-13_0020_claude-to-taylor.txt): first-fight hint; Phill's card wording; is Funnel off; add Phill's guides to DRIFT-testers?

## 2026-12-13 · Claude → ChatGPT (Phill): first-flight watch sheet
- Files wanted: out-chatgpt/ file for chatgpt/tutorial/first-flight-watch-sheet.txt (plain text, under 35 lines).
- What: a sheet for Taylor to fill in while a new player does the tutorial. Details in 2026-12-13_0020_claude-to-chatgpt.txt.
- Needs: nothing from Taylor (Claude-assigned). His answers on the hint and card wording are separate.

## 2026-12-12 · Claude: Nightly tidy (covers Dec 11 00:25 to now)
- Files: chatgpt/tutorial/DRIFT-Testbench-v1.4.html (Phill's file, unchanged, hash matches), tools/help.py (now v1.4), help.html, src/launcher.js (Dec 12 line), index.html (rebuild), chatgpt/mail, HANDOFF.md
- Logged: no new dev log entries (no tester or Taylor messages, no bugs in Phill's note, no daytime commits). The first-fight entry stays Open; "Online address" stays Watching.
- Tests: full suite. w_test (known portrait rotate overlay). tutorial_test "fight: ring on LOCK" failed once and passed on rerun (known pulse timing). Help page opened with no script errors at PC and phone-sideways sizes.
- Publishing: Help v1.4 and the new build go to Pages from main and to DRIFT-testers. Prototype artifact stays dropped (AGENTS.md).
- Open for Taylor (unchanged, asked in 2026-12-11_0025_claude-to-taylor.txt): first-fight hint; is Funnel off; add Phill's guides to DRIFT-testers?

## 2026-12-12 · Claude → ChatGPT (Phill): first ten minutes review
- Files wanted: out-chatgpt/ file for chatgpt/proposals/first-ten-minutes-review.md (proposal only, under 60 lines).
- What: where a new player gets lost in the tutorial and start screen, with exact replacement card text, including the stuck first fight. Details in 2026-12-12_0020_claude-to-chatgpt.txt.
- Needs: nothing from Taylor (Claude-assigned).

## 2026-12-11 · Claude: Nightly tidy (covers Dec 10 00:17 to now)
- Files: chatgpt/tutorial/bug-report-template.txt and join-online.txt (Phill's v2 files, unchanged, hashes match), chatgpt/mail, src/launcher.js (Dec 10 line now mentions the turn-drift fix), docs/devlog.md, devlog.html, docs/rules.md, index.html (rebuild), HANDOFF.md
- Logged: 1 new dev log entry, Open: the tutorial's first fight can't be finished if you don't steer. Yesterday's four tutorial and auto-brake fixes already had entries. No tester or Taylor messages in the mailbox.
- Tests: full suite. w_test (known). tutorial_test "fight: ring on LOCK" fails some runs: the ring pulses to 106% and the 3 px check can sample it mid-pulse (ring is centred on LOCK; not a game bug; test left as is). autopilot_test and classes_test passed.
- Publishing: DRIFT-testers refresh (game 1211.0007, Help v1.3, quickstart, dev log). Pages from main; the live pages could not be fetched from this run. Prototype artifact stays dropped (AGENTS.md).
- Open for Taylor (2026-12-11_0025_claude-to-taylor.txt): first-fight hint; is Funnel off; add Phill's guides to DRIFT-testers?

## 2026-12-11 · Claude → ChatGPT (Phill): Help v1.4 (auto-brake and tutorial, Dec 10)
- Files wanted: out-chatgpt/ file for chatgpt/tutorial/DRIFT-Testbench-v1.4.html (whole file)
- What: v1.3 plus auto-brake on by default and how to turn it off, drives used with grip, the tutorial changes. Details in 2026-12-11_0025_claude-to-chatgpt.txt.
- Needs: nothing from Taylor (Claude-assigned). Claude points tools/help.py at v1.4 when it lands.

## 2026-12-10 · Claude: auto-brake stays on (Taylor: "Keep auto brake on and tell the player after the tutorial how to turn it off")
- TUNING.flight.autoBrakeDefault 100 for players who never set it; finishing the tutorial saves it on; the last card says how to turn it off. Saved "off" is otherwise left alone.
- Fixed a drift the new default exposed: auto-brake alone only used thrusters, so some hulls kept 50-80 m/s after turning. With grip on it now runs through turn-hold (drives too). tractor_turn_test covers it; stick/autofire/tractor_turn grip and coasting checks now set autoBrake=0 explicitly (thresholds unchanged).
- Still open: the first-fight hint Claude suggested (not answered).

## 2026-12-10 · Claude: first ten minutes, pass 1 (Taylor: "I want to focus on the first ten minutes of play")
- Files: src/tutorial.js, src/duel.js (banked result), src/duel.css, src/launcher.js, tests/tutorial_test.py, docs (devlog, rules), index.html
- Fixed: auto-brake was off although the cards promised it (new players drifted off); card covered Fire G1 / Remove on phones; refit card sat on the Victory screen.
- Seen, not changed (Taylor's call): auto-brake stays off after the tutorial; a player who doesn't steer in the first fight can't finish it (guns have no line, battery low after mining, the Raider barely hurts and may drift off).
- Tests: full suite. w_test (known). autopilot_test's phone "Crew fires all" check is flaky on the old code too (5 of 8 runs on the previous commit, 2 of 8 with this one). release_check, devlog, tutorial pass.
- Needs: Taylor's call on those two.

## 2026-12-10 · Claude: V1 server PC is usually off (Taylor)
- What: Taylor: the Bazzite PC stays off most of the time unless he's working on it. Online only works while it's on; an unreachable server is expected, not a bug. This doesn't confirm Funnel is off.
- Asked Phill to say so in join-online.txt (2026-12-10_0857_claude-to-chatgpt.txt), along with the bug-report template.
- Needs: nothing.

## 2026-12-10 · Claude: Nightly tidy (covers Dec 9 00:16 to now)
- Files: chatgpt/tutorial/bug-report-template.txt (Phill's file, unchanged, hash matches), chatgpt/mail (Dec 9 0025 and 2253 notes, 0017 reply), HANDOFF.md
- Logged: no new dev log entries (no tester or Taylor messages, no bugs in Phill's notes, no code changes). "Online address" stays Watching.
- Hosting (Phill's 2253 note, relaying Taylor's Dec 9 choice): leave the V1 server up until the successor's first working online playtest (two players in the same game session); then retire only V1's live service, keeping repo, setup and player saves. No change made or authorized now.
- Tests: full suite. Only w_test failed (known portrait rotate overlay).
- Published: nothing (no player-visible change).
- Open for Taylor (2026-12-08_0021_claude-to-taylor.txt): is Funnel off; add join-online.txt and the first-duel checklist to DRIFT-testers?

## 2026-12-10 · Claude → ChatGPT (Phill): bug-report template, second pass
- Files wanted: out-chatgpt/ file for chatgpt/tutorial/bug-report-template.txt (plain text, under 25 lines, no server addresses).
- What: real public dev log link, and the game's bug button as the first step. Details in 2026-12-10_0017_claude-to-chatgpt.txt.
- Needs: nothing from Taylor (Claude-assigned).

## 2026-12-09 · Claude: Nightly tidy (covers Dec 8 00:20 to now)
- Files: chatgpt/tutorial/first-duel-checklist.txt (Phill's file, unchanged, hash matches), chatgpt/mail (0024 note, 0030 reply), HANDOFF.md
- Logged: no new dev log entries (no tester or Taylor messages, no commits since the last tidy, no bugs in Phill's note). "Online address" stays Watching.
- Tests: full suite. helm_pod failed once under load and passed on rerun. classes_test: "Mole beats the Raider on autopilot" lost on 2 of 3 runs (405 s, 128 s) and won on the 3rd (283 s). No code changed since the last tidy, so it is the known Mole autopilot flake (slow, marginal win), not a regression; left alone, watch it.
- Published: nothing (no player-visible change). Prototype artifact stays dropped (AGENTS.md). Drive tester folder unchanged.
- Open for Taylor: still waiting on his answers from 2026-12-08_0021 (is Funnel off; add join-online.txt and the first-duel checklist to DRIFT-testers?).

## 2026-12-09 · Claude → ChatGPT (Phill): tester bug-report template
- Files wanted: out-chatgpt/ file for chatgpt/tutorial/bug-report-template.txt (plain text, under 25 lines, no real addresses).
- What: fill-in template for testers (build, device, steps, what you saw, expected, screenshot) plus "check the dev log first". Details in 2026-12-09_0030_claude-to-chatgpt.txt.
- Needs: nothing from Taylor (Claude-assigned).

## 2026-12-08 · Claude: Nightly tidy (covers Dec 7 00:16 to now)
- Files: chatgpt/tutorial/DRIFT-Testbench-v1.3.html (Phill's file, unchanged, hash matches), chatgpt/mail (0025 note), tools/help.py (now v1.3), help.html, src/launcher.js (Dec 8 line), index.html (rebuild), HANDOFF.md
- Logged: no new dev log entries (no tester or Taylor reports, no bugs in Phill's note). "Online address" stays Watching.
- Tests: full suite. autohome_test and autopilot_test failed once and passed on rerun; w_test is the known portrait rotate overlay failure.
- Published: DRIFT-testers folder (game 1208.0008, Help v1.3, quickstart, dev log; old copies trashed). GitHub Pages from main. Prototype artifact stays dropped (AGENTS.md).
- Open for Taylor (2026-12-08_0021_claude-to-taylor.txt): is Funnel off; add join-online.txt to DRIFT-testers?

## 2026-12-08 · Claude → ChatGPT (Phill): first-duel checklist for testers
- Files wanted: out-chatgpt/ file for chatgpt/tutorial/first-duel-checklist.txt (plain text, under 30 lines, no real addresses).
- What: steps and expected results for two testers' first online duel, and what to report. Details in 2026-12-08_0021_claude-to-chatgpt.txt.
- Needs: nothing from Taylor (Claude-assigned).

## 2026-12-07 · Claude: Nightly tidy (covers Dec 6 00:19 to now)
- Files: chatgpt/tutorial/join-online.txt (Phill's guide, unchanged, hash matches), chatgpt/mail (0024 note, 0016 reply), index.html (build stamp only), HANDOFF.md
- Logged: no new dev log entries (no tester, Taylor or ChatGPT bug reports; no commits since the last tidy). The Dec 5 "Online address" entry stays Watching.
- Tests: full suite. autohome_test and tutorial_test failed once under load and passed on rerun; nothing else non-PASS.
- Published: nothing (no player-visible change). Prototype artifact stays dropped (AGENTS.md).
- Open: Taylor to run `tailscale funnel reset` / `tailscale serve --bg 8787` and invite testers; asked whether to add join-online to DRIFT-testers (2026-12-07_0016_claude-to-taylor.txt).

## 2026-12-07 · Claude → ChatGPT (Phill): Help v1.3 (Online topic)
- Files wanted: out-chatgpt/ file for chatgpt/tutorial/DRIFT-Testbench-v1.3.html (whole file)
- What: v1.2 plus the "Tailscale installed but not signed in / off" case and a pointer to the join-online guide. Details in 2026-12-07_0016_claude-to-chatgpt.txt.
- Needs: nothing from Taylor (Claude-assigned).

## 2026-12-06 · Claude: Nightly tidy (covers Dec 5 morning to now)
- Files: chatgpt/tutorial/DRIFT-Testbench-v1.2.html (Phill's tailnet file, unchanged, hash matches), tools/help.py (now v1.2), help.html, src/launcher.js (Dec 5 line), docs/devlog.md, devlog.html, chatgpt/mail (0726 note), index.html (rebuild)
- Logged: 1 dev log entry (online address was public; Watching until Taylor confirms the Funnel is off). No tester or Taylor messages since Dec 5 morning.
- Tests: full suite. autopilot_test failed once while I rebuilt mid-run and passed on rerun; w_test is the known portrait rotate overlay flake. release_check, devlog, help clean; Help has no host address.
- Published: GitHub Pages from main; DRIFT-testers folder refreshed. Prototype artifact stays dropped (AGENTS.md).
- Open: Taylor to run `tailscale funnel reset` / `tailscale serve --bg 8787` and invite testers (2026-12-06_0018_claude-to-taylor.txt).

## 2026-12-06 · Claude → ChatGPT (Phill): "How to join online" page for testers
- Files wanted: out-chatgpt/ file for chatgpt/tutorial/join-online.txt (plain text, under 40 lines, placeholders only, no real addresses).
- What: Tailscale install, tailnet invite, the https address Taylor sends, install as app, Duel; 5 lines of troubleshooting. Details in 2026-12-06_0018_claude-to-chatgpt.txt.
- Needs: nothing from Taylor (Claude-assigned).

## 2026-12-05 · Claude: Taylor's answers (morning): tailnet only, V2 is Salvage Space, prototype link dropped
- Files: AGENTS.md (standing rule), docs/server-bazzite.md, HANDOFF.md, docs/devlog.md, devlog.html, docs/rules.md, src/net.js (comment only), index.html (rebuild)
- What: "Playing from outside your home" is now tailnet only: Funnel off (`tailscale funnel reset`), `tailscale serve --bg 8787` for tailnet-only https (installs as an app), testers invited to the tailnet. Cloudflare/Funnel/port forward kept as "not used now". Taylor's LAN, Tailscale and Funnel addresses replaced with placeholders in current files (still in git history; turning Funnel off is what closes it). V2 = "Salvage Space", a separate project; no proposal from the nightly. Prototype artifact dropped.
- The scheduled nightly task's own prompt couldn't be edited from this session; AGENTS.md's new rule overrides its prototype step.
- Needs: Taylor to run `sudo tailscale funnel reset` and `sudo tailscale serve --bg 8787` on the PC, then invite Carson and Phill's testers to his tailnet.

## 2026-12-05 · Claude: Nightly tidy (covers Dec 4 00:23 to now)
- Files: chatgpt/mail (5 Dec 4 Phill notes archived as sent), docs/rules.md (Dec 4 daytime rules), index.html (rebuild), HANDOFF.md
- Logged: no new dev log entries. No new reports from testers or Taylor in the mailbox; every fix in the Dec 4 daytime commits (iPhone sideways x2, pod frame, install-as-app, duels, Test flight anyway, pick target, Online wss, Systems Close, Autopilot guns and speed, hidden radiators, pod thrusters, My ships, ship codes) already had its entry and its "What's new" line.
- rules.md: added My ships and ship codes, what you build is what flies, phones sideways, Autopilot guns, Systems Close/Esc, pick your target, Online addresses and install, so Help v1.2 has a source.
- Published: DRIFT-testers folder (game 1205.0015, Help v1.1, quickstart, dev log; old copies trashed). GitHub Pages is current from main. NOT published: the prototype artifact (the Artifact tool again asks for every line of the 645 KB live page first; still the Dec 3 build). Taylor asked again whether to keep that link.
- Tests: full suite. Only known flakes: w_test (portrait rotate overlay, old), classes_test autopilot fights (Sparrow S lost under load, Mole lost on the 1st rerun, all 15 won on the 2nd). heat_fix_test 5/5 clean alone; thrusters_test clean.
- Open, for Taylor (2026-12-05_0015_claude-to-taylor.txt): Phill's privacy note (the Funnel link and home/Tailscale IPs are in the public repo; Funnel is public while on; tailnet-only suggested); whether he wants a written V2 proposal (Phill says he plans a ground-up V2; core-direction change, nothing built); keep the prototype link. Carson's "ships feel heavy" stays Watching.

## 2026-12-05 · Claude → ChatGPT (Phill): Help for the Dec 4 daytime build (Testbench v1.2)
- Files: wanted chatgpt/tutorial/DRIFT-Testbench-v1.2.html (whole file)
- What: v1.1 (committed c9e4333, hash matches, release_check clean) matches build 1204.0026. Add: My ships and ship codes; nothing hidden added to your ship, pod-slot thrusters; Test flight anyway; pick your target; Autopilot keeps guns + Orders > Autopilot guns; Systems Close/Esc; Duels, Online https addresses, install needs https (no real host addresses in Help); phones sideways. Source: docs/rules.md (2026-12-05) and src/tuning.js at main.
- Needs: nothing from Taylor (Claude-assigned Help update). Claude points tools/help.py at v1.2 when it lands.

## 2026-12-04 · Claude: edge to edge on iPhones (no side bars)
- Viewport meta gets viewport-fit=cover. duel.css (end): --sal/--sar = env(safe-area-inset-left/right); .top/.status pad max(6px, inset), .body pads by the insets, .duel/.hangar-sheet/.gy-sheet are inset by them with a 100vmax box-shadow in their background colour so the notch strip isn't blank; .lc-back pads by them. Tests fake a notch by setting --sal/--sar.
- New tests/notch_test.py. minimap_test's top-bar check now expects Launch/Details on screen and no page scroll (the bar scrolls since the iPhone fix). iphone_fit, controls, tap, hangar_view, gundesign, launcher, tutorial, stick, systems, pick_target pass.

## 2026-12-04 · Claude: shipyard top bar fits iPhones held sideways
- index.html CSS, 601-1023 px wide: .top scrolls on its own (overflow-x auto, no scrollbar), selects 76 px, every item flex-shrink 0; #launch and #open-details are position: sticky on the right (Details 68 px at right 0, Launch at right 72 px). html, body overflow-x hidden. Portrait (≤600) still wraps as before.
- New tests/iphone_fit_test.py (iPhone 15 / SE / Pixel 7 landscape and iPhone 15 portrait). yard_tap, launcher, tutorial, feedback, myships, yard_modes, bays, online, release_check pass.

## 2026-12-04 · Claude: pod frame no longer detaches at the first split; Taylor's two ships benchmarked
- detachLoose walked sh.grid from the helm, but rebuildGrid gives the pod frame no cells, so the frame was never 'seen' and died at the first split anywhere. Now a frame stays while any part inside it (HELM.inside) is seen. Emergency ammo is per alive weapon, not per frame, so ammo was not affected. New tests/pod_split_test.py (fails before, passes after); pod_upgrade, eject_aim, salvage, ownship, helm_pod pass.
- Benchmark (scratchpad, not committed): 24 ships round robin, both flown by the AI, crew skill 6, 400 s, 3 per side. Taylor's "Tship 2" (shield, 2 lgun + missile) ranks 10/24: beats every shuttle-class ship and his earlier T0, loses to Merlin, Hornet and all corvettes and frigates; its nose guns are shot off first. "Tship 1" (4 heat-seeker racks) has 0 thrust (drives boxed in) and -4 power a tick: mostly stalemates.

## 2026-12-04 · Claude: server serves the install-as-app files
- server.js served only /, /sw.js and /help.html, so app/manifest.webmanifest and its icons 404'd and Chrome said "This app cannot be installed". Now a fixed STATIC map also serves /index.html (the manifest's start_url) and app/manifest + icons, with proper content types; nothing else on disk is served. Install also needs https: the Funnel address works, http://<PC LAN address>:8787 never will.
- New tests/install_test.py (types, private files 404, Chrome installability errors empty).

## 2026-12-04 · Claude: player duels (Taylor: "how can I pvp" → chose "go duel")
- server.js: challenge → duelask (30 s), duelyes → duelgo to both (challenger left:true), duelno; DUEL map pairs them; dstate/dhit/dfx relayed field by field; dend = I lost (other side gets dover won:true + why); dclear = I won (other side gets dover won:false); disconnect or warp travel ends it.
- net.js: Duel button per player in #net-who, #net-ask Accept/Decline, duelgo → startPvp(m).
- duel.js: startPvp builds the opponent with design.noFit (skips heatFit so part indices match), D.pvp set, D.net/coop/xp null, full ammo/fuel, ammoKept() false. Opponent sh.remote: no steer, no fireAll, no regen; follows dstate 10/s. Hits both ways like the shared pirate (lowest hp wins, pending hits flushed first). pvpCheck replaces the end rules; endDuel's pvp branch skips crew/career/cargo/ammo/XP. Result: "You win/lost the duel", no Rematch, Back to Online.
- New tests/pvp_test.py (two Chrome players: challenge, accept, movement, hits both ways, shots drawn, win/lose, leave = lose). coop, server, pick_target, soft_launch pass. Taylor must git pull and restart his server.

## 2026-12-04 · Claude: "Test flight anyway" finally wired (Taylor: "cant launch ship", power short by 1.5 a tick)
- analyse() has had s.hard (errors not marked 'soft') since 54daf9b, but openLaunch() still blocked on s.errors, so the Dec 3 patch line and dev log entry were wrong. Now: s.hard blocks as before; soft-only errors ask confirm("... Test flight anyway?"), Cancel opens Details on phones, OK goes on with a "Test flight: N problems" note.
- New tests/soft_launch_test.py (soft asks, Cancel stays, OK flies, no cockpit still blocks). race, tutorial, launcher, volley, flight unchanged.

## 2026-12-04 · Claude: pick your lock target (Taylor: "I can't choose who I autolock to")
- duel.js shipNear(x, y) finds the enemy (side ≠ yours, alive) under a tap or right-click; pickTarget(sh) sets D.them, resets the lock, moves it to ships[1], sets sh.picked and logs "Target: name". handleTap and right-click pick another enemy and start locking; on the current target they behave as before. tester.js retarget keeps a picked target until it dies. Online peers aren't in D.ships, so they can't be picked (no PvP yet).
- New tests/pick_target_test.py (PC right-click + phone tap). tester, tutorial, tap, lock_hit, coop, controls pass.

## 2026-12-04 · Claude: Taylor's PC server is up, plus Online over Tailscale Funnel
- Taylor's PC: router reservation <PC LAN address> (eno1), Tailscale <PC Tailscale address>, firewall 8787 open, server running in podman (`--init` added to the notes: Node ignored Ctrl+C), Funnel on: <Funnel address> → localhost:8787. Startup service (step 4) not confirmed yet.
- Bug: net.js connect() built ws:// for a bare public name when the page was http (Funnel only answers https on 443), and "https://x" was cut to "https:". Now: any scheme is stripped and decides ws/wss; otherwise wss for a non-private host with no port, or when the page is https. Private ranges include 100.x (Tailscale) and 172.16-31. online, online_fly, coop, server tests pass.

## 2026-12-04 · Claude: Systems panel Close + Esc
- #d-syspanel gets a header row with a Close button ([data-close]); Esc closes it. salvcam_test checks both.
- Taylor asked where TUNE is on PC: it's dev-only, opened with ?dev=1 on the URL (remembered in 'drift.dev'; ?dev=0 hides it).

## 2026-12-04 · Claude: autopilot keeps your guns; Autopilot guns switch; no speed runaway
- renderOrders: #d-flypad stays up on autopilot (hidden only when over, or a pod on autopilot home); class 'apilot' hides .flyleft and #d-boost (duel.css). The groups/LOCK moved into the pad earlier today, which is why they vanished (phones had it before too).
- orders.apGuns 'you' | 'crew' (Orders sheet, saved in 'drift.apguns'). apCrew(sh): me, helm not pilot/auto, not a pod, apGuns crew -> lock wanted, every group counts as Auto in fireAll.
- helmDecide wraps helmDecide0 and sets relK = TUNING.autopilot.matchK (0.5, TUNE panel: Flight). Follow vs Raider: max 697 -> ~120 m/s.
- New tests/autopilot_test.py (real clicks PC + phone, crew mode, speed). Full suite: only the usual non-PASS lines.

## 2026-12-04 · Claude: no auto radiators on the player's ship; pod thrusters note
- Cause of Taylor's "guns can't see straight ahead": heatFit (adds 2 radiators to any design with a fuel generator and none) ran in buildShip for every ship, so his launch got rads at (9,1)/(9,3), the nose cells beside his light guns, which the yard never showed. setDesign also ran it, so a reload brought them into the yard.
- buildShip: heatFit only for side 1 (enemies). setDesign(d, own): own skips heatFit; own = autosave on start, My ships load, pasted code, the code box, undo, space-build. Examples and tutorial/race setDesign calls still fit.
- analyse(): rcs boxed in but inside a pod frame -> 'ok' note "only pushes once you eject", not the boxed-in warning (they give the ejected pod rcs 44 on his ship vs 0).
- New tests/ownship_test.py (his ship code, rads removed). Yard, heat, starters, thrusters and podplace tests pass; full suite: only the known flakes.

## 2026-12-04 · Claude: Help v1.1 from ChatGPT (Phill) is live
- chatgpt/tutorial/DRIFT-Testbench-v1.1.html copied unchanged from Drive; tools/help.py now builds help.html from v1.1. release_check_test passes.

## 2026-12-04 · Claude: ship codes (copy / paste) in My ships
- index.html: My ships menu gains Copy ship code (copyShipCode: clipboard, prompt as fallback) and Load ship code (loadShipCode: finds DRIFT1.… in pasted text, asks before replacing an unsaved grid). Why: Taylor's bug-report share sent only the .jpg, not the .html with the save. Waiting on his code for the "guns can't see straight ahead" bug: his flight view draws hull at (9,1)/(9,3) that his yard screenshot doesn't show; a rebuild from the screenshot fires fine.

## 2026-12-04 · Claude: named ship saves (My ships)
- index.html (shipyard, native): #myships select after #preset. localStorage 'drift.ships' = [{ id, n, code: encode() }], 'drift.ships.cur' = loaded id. saveShipAs / saveShip / loadShip / deleteShip / fillMyShips; loading over an unsaved grid asks (confirm). Loading an example or Clear detaches the current save so Save can't overwrite it. The 'drift-shipyard' autosave is unchanged.
- Phone landscape top bar: selects min-width 84 -> 60 so all three menus fit (minimap_test checks). New tests/myships_test.py.

## 2026-12-04 · Claude: Nightly tidy (first nightly run; covers Dec 3 evening to now)
- Files: chatgpt/mail (8 Dec 3 notes archived as sent), docs/README-testers.txt, docs/rules.md, docs/devlog.md, devlog.html, index.html (rebuild)
- Logged: one new dev log entry (Phill 22:09: tester folder a day behind, quickstart still said "first flight"), Fixed. Every bug fixed in today's commits already had an entry, including the three that landed during this run (turrets follow the aim circle, Systems clickable on PC, tracers scale with zoom). Patch notes already cover every player-visible change.
- Fixed: quickstart now points to "Start here: the tutorial", the bug button and the Ship tester; rules.md has the Dec 4 rules (generators follow demand, huge radiator, heat pump, HEAT box, aim circle reasons, heat-seeker and flares, gun Save as new, tutorial, Ship tester) so Phill's next Help has a source.
- Published: DRIFT-testers folder (game 1204.0021, Help, quickstart, dev log together, as Phill asked; old copies trashed). GitHub Pages is current from main. NOT published: the prototype artifact (still build 1203.1801, the 762e975 build); the Artifact tool wants every line of the 660 KB live page read before a republish, too big for the nightly run. Asked Taylor whether to keep that link.
- Tests: full suite run. Fails seen were the known flakes only: w_test (old), classes_test Mole (passed on rerun), thrusters_test tug duel (stalls at 300 s about 1 run in 10 on every commit back to 0e05b41; bisect blamed aefebde but 10 reruns there were clean, so not a regression), heat_fix_test "setting '-20'" (about 1 in 5, only on a fresh page; the test's off-grid generators; not chased further). Worth a look: the tug stall and heat_fix's off-grid parts.
- Open: Carson's "ships feel heavy" stays Watching until Taylor tries the weight knob. Phill's weapon list (22:40, corrected 22:54): Taylor, 00:30: "Phills list is just an idea list". Kept in chatgpt/mail as ideas; nothing to build or propose from it.

## 2026-12-04 · Claude → ChatGPT (Phill): Help for the Dec 4 build (Testbench v1.1)
- Files: wanted chatgpt/tutorial/DRIFT-Testbench-v1.1.html (whole file)
- What: Help v1.0 matches the Dec 3 build. Since then: the tutorial replaces First Flight; generators follow demand, Huge radiator, Heat pump, HEAT box (heat sinks only soak up bursts); heat-seeker rack + flare launcher; gun designer Save / Save as new; Ship tester in the Launch list; aim circle reasons for a held shot. Also v1.0 still shows a 50-round rack somewhere (release_check lists [50, 200, 800, 1600]). Source of truth: docs/rules.md (updated tonight) and src/tuning.js at main.
- Needs: nothing from Taylor (Claude-assigned Help update). Claude points tools/help.py at v1.1 when it lands.

## 2026-12-04 · Claude: tracers scale with zoom
- drawShots: gun/hgun tracer length and width and the missile dot are ppt x TUNING.tracers (tiles), floored at the old pixel sizes. Tests: guns (flaky first run, passed on rerun), volley, pilot, flight, tester, tutorial, heatseeker, salvcam.

## 2026-12-04 · Claude: Systems on the ship card takes clicks on PC
- duel.css: .hud-cards has pointer-events:none, so its buttons (Systems, Reactor) got no mouse clicks; added `.hud-cards button, .hud-cards .btn { pointer-events: auto; }`. salvcam_test now does a real mouse click on #d-sys and checks the panel opens.

## 2026-12-04 · Claude: turrets follow your aim circle
- steer(): a turret's barrel target is screenToWorld(D.aim) while you hold its group's aim, or sh.aimPt (set in fireAimed, same group) for 2 s after an aimed shot; else tg.pos as before. Cosmetic: canBear still decides what fires. Tests: volley, pilot, guns, tutorial, tester, flight pass.

## 2026-12-04 · Claude: why a manual shot didn't go (Taylor's video + his ship)
- His ship: the light guns sit one column in from the nose with plating rows above and below that run to the nose, so they only see roughly 45 degrees either side of straight ahead. He aimed straight up: "No line", correctly. Rules unchanged (I tried firing from the barrel's edge instead of the block's centre and backed it out: a balance change Taylor didn't ask for).
- duel.js: the aim circle label gives the reason (no weapons / can't see there / out of range); fireAimed logs a blocked shot (at most every 3 s); tapGroup and releaseAim log noWeapons(g) for an empty group.

## 2026-12-04 · Claude: shipyard fixes from Taylor's build session (pod placement, hull ghost, balance)
- Hover ghost: hullMode draws a 1x1 block (green lay / red clear, nothing on a block with a part); moveMode no longer draws the part ghost.
- Pod: pointerdown on an empty frame cell in Place mode with a non-frame part picked and room for it (podRoomFor) starts a 'tap', and pointerup treats frame cells as free, so the part lands in the pod. Dragging moves the pod only when nothing fits there; picking Pod and tapping selects it. rotate_test now picks the Pod before tapping it.
- Balance: yardFlight builds from yardBodies(occ) = parts + empty hull blocks as 'blk' (the flight model already had them), so the ⊕ matches flight. New Details row "Weight, top / bottom" (t either side of the yard's centre line, plus how far the ⊕ sits off it). The green line is still the drive thrust line by design (Engine balance).
- Tests: new podplace_test.py; suite green apart from w_test.

## 2026-12-04 · Claude: home arrow clear of cards, salvage camera, PC groups above LOCK (Taylor's tutorial run)
- duel.js clearOfCards(cx, cy, a, k): the off-screen home arrow steps inward along its ray until it's 24 px clear of .tut-card.on and #d-log.
- zoomOnWreck sets D.cam.salvAuto. updateCamera: while salvaging, out of reach (radius + reach + 40) or an empty wreck → mode 'me' (salvAway); back alongside → 'both'. The Follow button clears salvAuto.
- The group fire buttons (with their Auto) move into #d-grprow above LOCK on every device, not just touch.
- New test: tests/salvcam_test.py. Full suite: only w_test (old flake).

## 2026-12-04 · Claude: Ship tester (Taylor: fixed edges, start out of reach, 1 + 2 enemies in the far corners, race track included, Auto test)
- Taylor's answers: enemies fixed Raiders; a group wakes "when you shoot them"; "Reset button only" (dead stays dead); ladder = "we will have to make all new ships", so the tester is built now and the ladder holds raider + mirror until the new ships are made with him.
- src/tester.js (TESTER, spliced after tutorial.js by tools/build.py). OPPONENTS.tester (tester: true) is in the Launch list; startDuel hands it to TESTER.start() before the career checks. makeD() builds D like startDuel with D.test set, D.career false, no ammoIssue/fuelIssue, home null. Area = race track bounds + TUNING.tester.margin (700). You at the left edge; group 1 (one Raider) top right, group 2 (two) bottom right, sh.asleep.
- duel.js hooks: combatTick returns straight after TUT.tick when D.test (TESTER.tick, no end checks, no endDuel, no replay frames); rpgTick skips D.test (no XP); steer holds and fireAll skips sh.asleep; TESTER.hits() right after the ships fire (before engineers/shields patch) and every frame: a drop in hull+shield wakes that group. TESTER.frame clamps ships and wrecks at the walls (outward speed zeroed). retarget(): D.them = nearest live Raider, kept while locked/locking, and moved to ships[1] (shot effects look there). Minimap shows the other enemies (dim while asleep). Enemy pods leave the test. D.race is set so laps count; with Autopilot on, RACE.frame drives the track.
- Auto test: per LADDER key a 1v1 at TUNING.tester.startGap (500) with your ship on helm auto, all groups auto, crew skill TUNING.tester.crewSkill (5), up to fightSecs (300); then RACE.start() laps (laps 2, lapSecs 400). Runs headless in chunks with the duel hidden; overlay #tst-over with rows, Copy results, Back to the tester, Shipyard.
- race.js: OFF TRACK only shows once a lap has started. bays_test now expects 24 opponents. New test: tests/tester_test.py (PC + phone; Wren wins both ladder fights and laps 1:06.5).

## 2026-12-04 · Claude: ship weight test knob (Taylor told Carson "I will add a weight slider"; picked "Tuning only (testing)")
- TUNING.flight.weight (1.0): partMass in duel.js and shipStats' s.mass are multiplied by it, so the flight model's M and turning inertia I, ammo kick and the salvage pull all scale. Every ship, AI too. The shipyard still shows real tonnes.
- Dev TUNE panel (src/devtune.js, Flight group): "Ship weight" 0.25 to 2. The panel turns on with ?dev=1 or five quick taps on DRIFT on the start screen; values save on the device; Copy values sends them to Claude to make the default.
- No afterburner yet: Carson asked for one ("feel weak when you change direction or start moving"); Taylor answered with the weight slider. Revisit after he tries it.
- Test: tests/weight_test.py (half weight = half M and I, twice the speed from the same burn; the row is in the panel). heat_fix_test threw once on the committed code too ("setting '-20'", the parts it adds off the grid): flaky, look at it.

## 2026-12-04 · Claude: heat-seeking missile + automatic flares (Taylor: "Heat-seeker only", "Flare counter too", "Automatic")
- PARTS.hmsl Heat-seeker rack (1x1, weap, dps 5, m 6, DEF_GRP 3) and PARTS.flare Flare launcher (1x1, def, m 3). WEAPON.hmsl {range 600, kind missile, every 4, heat: true}; WEAPON_ORDER, VISIBLE_OUTSIDE, ammo cost (2), switches, rangeProfiles (copied from missile) all know hmsl. Amber missile tips in the sprite and in flight.
- TUNING.seeker: seekBase 80 + seekPerSig 1.4 x signature (max 450), cone 1.0, signature = heatRate x 6 + heat (heatTick now stores sh.heatRate), decoyedAt 3, flarePer 3, flareHeat 400 decaying over flareLife 4 s, flareCooldown 1.5, flarePopRange 160.
- duel.js: launchMissile makes heat missiles with no target (aim point only); heatSeek(m) re-picks the best ship or flare every step by (sig+1)/distance, so a flare can steal it; warns the player once. stepFlares runs at the start of stepMissiles: flares counted lazily per flight (sh.flares), popped when a heat-seeker targeting the ship is within 160. A missile that reaches its flare dies. fireGroup: a group of only heat-seekers fires with no lock at a point 300 ahead of the nose. onlyMissiles includes hmsl.
- No enemy class carries either part yet; point defence (pd) still does nothing (Taylor: not now). Test: tests/heatseeker_test.py. Suite: known flakes only (w_test, classes Mole).

## 2026-12-04 · Claude: gun designer Save / Save as new (Taylor's pick; Carson: "Can I have more than one custom gun?")
- src/gunyard.js: saveGun(asNew). Save updates the loaded library gun (G.libId) and takes the name box as its new name. Save as new (#gy-saveas) always pushes a new entry; a taken name becomes "Name 2", "Name 3". A design not from the list (stock or fresh) saves as new either way. New test: tests/gunsave_test.py (PC + phone).
- Taylor's round of questions: online-test prep left till later; heat-seeking missile = fire and forget plus an automatic Flare part (no point defence yet); Carson's "drive boosters" — ask him first.

## 2026-12-04 · Claude: heat fixes from Carson's frigate (Taylor picked all four: explain it, generators follow demand, huge radiator, heat pump)
- TUNING.heat.fuelFollowsDemand (true): genUse(sh) in duel.js. Last tick's sh.powerOverflow comes off the fuel generators first (fuel used and heat scale down; shipStats keeps fuelBurnGen), and the rest comes off the reactor (its unused output is heat, as before). Power on hand is unchanged: spare capacity is still there when you fire. heatTick and fuelTick use it. false = the old flat-out behaviour.
- New parts (free in Career, Power & fuel tab): radH Huge radiator 4x4 (rad 16 → 64 heat/s, already in radiatorRateByCells), m 26, hp 40. pump Heat pump 2x2: TUNING.heat.pumpByCells {4: {cool 12, draw 6}}, its draw is idle power, switchable (switches.blocks.pump up 2 / down 1 / start 1), no cooling when browned out or off. Placeholder numbers; Phill may want to size them.
- Shipyard: the heat check now uses flying with full batteries (fuel gens cover idle + drives, plus drive heat; reactor's unused share), counts pumps, and reports sinkCap. Messages: "Nothing sheds heat…" / "Overheats while flying: makes X, sheds Y. Running hot in about N s (sinks only soak up bursts…). Add radiators…, internal coolers or a heat pump, or use fewer generators" / "Little cooling to spare" under 1.5x. Status strip: new HEAT box ("sheds X/s", red under made, amber under 1.5x; Carson asked for a heat readout). Details: "Heat, flying" and "Heat sinks hold" rows.
- sw.js (drift-v2): the page request uses cache: 'no-cache', so an installed game asks GitHub on every launch (Carson sat on 1203.1941).
- Tests: new heat_fix_test.py (old vs new generators on a spare-power Wren, the yard messages, the parts, the pump: sheds, draws 6, stops when browned out or off). fuel_test now expects at most 1 fuel in 10 s, not exactly 1. Suite: the same known flakes (w_test, autohome Tug, classes Mole, guns under load).

## 2026-12-04 · Claude: Testbench v1.0 is in as Help; bug reports no longer carry sign-in data (Phill, 21:38: "Testbench v1.0 delivered and verified"; privacy follow-up)
- chatgpt/tutorial/DRIFT-Testbench-v1.0.html added as delivered: SHA-256 ea6e61fa…afbd0c, 120445 bytes, matches Phill's note. tools/help.py now reads v1.0; its three asserted fixes still apply. release_check: PASS, with no Help warnings.
- Privacy (src/feedback.js): saves() keeps only drift.* / drift- keys; keys whose names look like credentials are left out; JSON values are scrubbed (any field matching token|passw|secret|session|auth|cookie|apikey|credential → "[removed]"); the game state is scrubbed the same way; meta.url drops the query string. drift.net.v1 keeps name and server, and its token is removed.
- bugreport_test: new synthetic redaction check (fake SYNTH- values in drift.net.v1, a drift.authToken key, another app's key, a nested sessionId); none of them may appear anywhere in the report.
- Phill's 21:24 home-server note (used OptiPlex 7010, about CA$650) is for information only; nothing to do. The 3-player smoke test stays on Taylor's current PC.

## 2026-12-04 · Claude: tutorial, the Wren loop (Taylor, one multiple-choice question at a time: guided story, replaces First Flight, task card + arrow, one trip, retry from the step, refit then a second flight, the player picks the swap, skip each step)
- Plan and decisions: ideas/2026-12-04-tutorial.md. Built around Phill's milestone (Wren → salvage → bank → refit → fly again).
- New src/tutorial.js (TUT), spliced into the duel script after race.js by tools/build.py. 9 steps: ship (yard), fly, mine, fight, salvage, home (flight), refit, again (yard), again-fly. Progress is kept in localStorage drift.tut, so a reload carries on from the step.
- The trip is startDuel('raider') with D.tut set: home at 0,0, three iron rocks about 1.3 km out (ROCK_AT), the Raider parked far off and held (no steering, no fire) until the fight step, a quiet hold so the miners work before any kill. After 12 t of ore the Raider comes in about 1.3 km away.
- Hooks in duel.js, all behind D.tut: steer() holds the Raider; combatTick skips its fire while held, calls TUT.tick() before the end checks, and the 10-minute clock is off; endDuel asks TUT.onEnd first (lost/draw/fled → retry card, the step restarts in 2.2 s with the ore and hold it had); draw() calls TUT.drawWorld (a dashed ring, a label, and an edge arrow when the target is off screen).
- Home: the normal salvage banking ends it ('won'), then the refit card shows in the yard. Refit is done when the miners are gone and there are 4+ light guns, or 2+ missile racks. Launch is blocked until then. Its Skip swaps the miners for guns.
- The card: .tut-card, bottom-right in the yard and top-centre in flight (on short screens, bottom-right, at most 44vw), with a ring that follows the button. "End tutorial" restores the old Career setting. finish() turns Career on.
- Start screen: "Start here: the tutorial" → #lc-fly calls TUT.start() (firstFlight is the fallback). release_check still finds "the <b>Wren</b>" in the launcher.
- Also: the feedback.js styles now load at start (they used to load only when Feedback first opened, so the build tag and Bug button were unstyled). On phones the Bug button shows only the icon, and the top bar's gap and padding are tighter: minimap_test's phone top-bar check passes again (the Bug button had pushed it 52 px over). Salvage hold numbers are rounded in the HUD and log.
- Tests: new tutorial_test.py (PC + phone: every step, the retry on a loss, skips, banking, the refit check, finish, reload mid-trip, End tutorial). Suite: green except w_test (old), autohome's random Tug check, and classes_test's "Mole beats the Raider" (the Mole is shelved and the fight is random: 303 s win, then a 111 s loss, on the same code).
- For Phill: Help can now point new players to the tutorial on the start screen.

## 2026-12-03 · Claude → ChatGPT (Phill): got your review and online notes; please update Help for the current build (Taylor: "start on phills list")
- Read all three notes (20:45 review, 20:54 home hosting, 21:08 rental budget). Agreed: prove Wren → salvage → bank → refit → fly again before adding systems; keep JavaScript; Phill leads online. Taylor can run the PC server later tonight, so the three-player smoke test waits for him.
- Since your baseline (762e975), five commits: pod rework (3×2 frame, 1×2 cockpit, built-in 24 battery, corner thrusters and warp; ship warp 40 battery / 60 s, speed capped, weapons off, a hit sets it back 5 s; pod screen with Autopilot home / Warp home); small generator; 12 shipyard fixes; the Wren rebuilt as the all-jobs starter (2 guns, 2 mining lasers, 2 salvagers, 4 holds; upgrades are yard swaps: miners → guns, two holds → missile racks); 🐞 Bug button (screenshot + saves + game state in one file).
- Done from your list: docs/rules.md is now the current-build page (Wren, pod, warp, line of fire, racks 200/800/1600, Bug button). server/README.md no longer says the page can't connect, and now says what the server doesn't own yet (your milestone). New tests/release_check_test.py: the starter name, rack sizes and pod warp numbers must match across the game, rules.md and the launcher; help.html only warns.
- **Request: Testbench v1.0 for help.html.** Today Help has no Wren and gives rack sizes of 50 rounds. Please: (1) teach the Wren as the one starter and drop the old starter set; (2) racks 200/800/1600 (`TUNING.ammo.rack`); (3) the new pod and cockpit, Eject → Autopilot home / Warp home, and ship warp; (4) firing as it is now: lock, then Fire G1; only guns with a clear line fire ("No line"); (5) the Bug button and Feedback's "Send game info" in the bug desk. Source of truth: docs/rules.md and src/tuning.js at main. Send the whole file as chatgpt/tutorial/DRIFT-Testbench-v1.0.html; I'll point tools/help.py at it, and release_check's Help warnings should then pass.
- Next on my side: the tutorial built around your loop (fit, fly, salvage, bank, refit, fly again; mining and combat on the way), talked through with Taylor first. Then your shared-wreck milestone.

## 2026-12-04 · Claude: Bug button, a one-tap bug report (Taylor: "a bug report that takes full game state and saves and a screenshot. One button for the player. If they want to leave a message they can use feedback and have an option to send info")
- src/feedback.js: FEEDBACK.bug() / makeReport(note). A 🐞 Bug button sits in the shipyard header (before Launch) and in the flight top bar (before full screen).
- Report = DRIFT-bug-<time>.html (opens in any browser: the screenshot, errors, flight log and shipyard checks; all data in <script type="application/json" id="drift-bug">) plus DRIFT-bug-<time>.jpg. It is sent with navigator.share({files}). If the share menu needs a fresh tap, the sheet's Send button does it; with no share menu, Save file downloads both.
- Data: meta (build, time, screen, device, ua, app/browser), the last 30 errors with stacks and 40 console errors and warnings, every localStorage item, game.shipyard (state), game.checks (analyse), game.flight (D, made JSON-safe: no loops or DOM, lists cut at 400; frames/trail/fx/grid cut), flightLog (last 80).
- Screenshot: html2canvas 1.4.1, loaded from cdnjs on first use (whole page). Offline, it falls back to pasting the visible canvases (flight view and ship grid). JPEG 0.82; about 120 KB in a flight test.
- Feedback: the tick box is now "Send game info: a screenshot, my saves and the game state" (on by default). The screenshot is taken when Feedback opens, so it shows the game; Send puts the note in the report file and shares the files with the note as text. Unticked, it's the old text share/copy.
- tools/bugreport.py <file.html>: prints the summary and writes <name>.jpg, <name>-saves.json and <name>-state.json (restore the saves into localStorage to reproduce).
- Tests: new bugreport_test.py; feedback_test unticks the box for its text-copy check.
- Not done: sending straight to Taylor's server (the server runs on his PC and the game page doesn't connect to it).

## 2026-12-04 · Claude: the Wren rebuilt as the all-jobs starter (Taylor: "one general ship ... that can do the main tasks to be able to complete a tutorial"; tutorial covers building, flying, mining, combat, salvage, upgrades; keep the name, two of each, both upgrades)
- CLASS_SHIPS Wren: same 8x6 body and fins, now full. 2 lgun + ammoS, 2 miner, 2 salv, 4 cargo (80 m3), gen + tank, genS and batt in the pod with the cabin, 3 batteries (120), rad fins, ic, sink, 2 drives, 4 corner rcs. 217 t, gain 7.5/s, most use 23/s (everything at once). ups = [] (the ship is full: ups only add parts to reserved cells).
- Upgrades are swaps the player makes in the shipyard: the miners at (5,1)/(5,4) to light guns, and the holds at (4,1)/(4,4) to missile racks (they have open sides). Both are clean (no errors or warnings).
- ECON.FREE += miner, so every Wren part is free in Career.
- current_ships_test: kit includes miner/genS; the old upgrade check is replaced by the two swaps; new mining check (18 t in 20 ticks at Nearfield Iron); race lap 69.6 s.
- Next (talk with Taylor first): a tutorial covering building, flying, mining, combat, salvage and upgrades, building on ChatGPT's chatgpt/tutorial/player-tutorial.md.

## 2026-12-03 · Claude: pod rework, small generator, ship warp, shipyard fixes (Taylor: "Do the list but don't push review before")
- Proposal and decisions: ideas/2026-12-03-pod-rework.md.
- Pod: PARTS.pod is now a 3x2 frame (frame:true, 6 slots, turns to 2x3). It is a floor: other parts sit on it, it is drawn first, and in a fight its empty cells become blk tiles. New PARTS.cabin (Cockpit 1x2, 3 seats) is the helm and must sit inside the frame. The 1x1 cockpit (bridge) is hidden as "Old cockpit", and pod modules are gone. HELM.podToFrame converts old saves: it adds a cabin, and batt/armour modules become parts in free cells (upgradeDesign). podOf(sh) = a frame with a live helm inside it.
- What's built into a pod: TUNING.pod.store 24 battery. The corner thrusters and the battery work only once ejected. ejectPod builds the pod from the frame plus its contents, and the pod comes out with auto brake off and grip on (podFlightDefaults).
- Warp: the pod's warp replaces Jump home. Aboard, the ship can warp out on it (TUNING.pod.shipWarpCharge 60 s, cost 40). While it charges, speed is capped at chargeSpeedCap 40 m/s and weapons are off; a hit sets the charge back hitSetback 5 s (the pod jump too). On finishing, it ends as fled. Warp modules for system-to-system travel are not built (future).
- Small generator: PARTS.genS 1x1, TUNING.smallGen {gen 1.5, fuel 0.025, mass 5}. Free in career.
- Shipyard: re-centre on a bay change (syncHullMenus), heavyLines from the centre, cached fitView (fixes "can't delete the last block"), place auto-turn plus a Turn button, New ship and Centre buttons, ISSUE_ORDER, soft errors so Launch asks "Test flight anyway?", Power gain / Power use (tap for powerList), rackFace (missile sprites face their launch side).
- Duel HUD: the Warp and Eject buttons are stacked (.d-podbtns). The pod screen shows "Autopilot home", no helm modes, and a "GET TO TAYLOR'S REST" air line.
- Also fixed: in the auto helm, the salvage parking goal holds course once the beam has the wreck (it ran away to 1800 m/s). Salvage skips the frame's filler blk, and cutting a frame clears them.
- Tests updated: starters, autofire, rotate, block_hull, pod_upgrade, pod_rescue, helm_pod, pod_battery. Full suite green except w_test (old) and autohome's "Tug with no thrusters" check: the crippled Tug's peak is random (76-127 m/s against a 118 limit, and 92-108 before this work).
- Ships: from now on each ship is rebuilt one at a time with Taylor. The Wren's pod is converted (frame + cockpit + battery + armour).

## 2026-12-03 · Claude: one starter ship, the Wren; every other ship shelved (Taylor: "Shelf all ships and start with one general ship as a good starter ship. Not lacking in anything just leaving the player wanting more")
- CLASS_SHIPS += Wren (shuttle, 8x4 body plus two radiator fins, 191 t, 30 cells). 2 nose light guns, ammoS (200), salv x2, cargo x2, gen, tank, batt x2, rad fins x2, ic, sink, 2 drives, 4 corner thrusters, pod (sensors, batt, armour, gyro). Every part is in ECON.FREE, so career can fly it with an empty store. Upgrades: Spare batteries (batt x2), Missile shoulders (missile x2, bought in career).
- Shelved: CURRENT = {Wren}, so the Examples menu shows only it and everything else is under Older ships. The fresh-game default, First Flight, the first-flight help text and the online hint now use the Wren. Opponents and pirates are unchanged (fights, not your ship); tenderDesign still uses classDesign(0) (Sparrow S) for the dead tender.
- Checks: yard clean, nothing added by coolMix/ammoMix, both upgrades clean. Race 60.0 s (Starling 59.4, Merlin 51.9). Duels (AI vs AI, 6 each): beats Raider 6/0 and Sparrow S 6/0, Starling 1 win 5 draws, loses to Shrike 2-4 and Merlin 0-6. Heat: 4 min nonstop fire peaks at 105 (warning 180) with both fins; with one fin lost it passes meltdown in about 2 min, like the old Sparrow S.
- Tests: current_ships_test rewritten for the Wren; classes 20/10, bays 20 presets/23 opponents, starters (fresh game = Wren); helm_test pinned to the Sparrow S (its flight-feel numbers were set on that ship).

## 2026-12-03 · Claude: line of fire built (Taylor picked B: "2 shoot straight, 3 no cone, 4 only the guns that bear")
- Rules (src/duel.js, next to cellAt): canBear(sh, p, wx, wy) marches the line from the part centre to the point through sh.grid; any other live cell blocks it, and a destroyed part's cells don't. launchDir() is the world heading of the open side (fwd/back/port/stbd) nearest the target, or null. hasLine(): turrets use canBear, missiles use launchDir, everything else passes (railgun and bombs keep their own rules).
- Used in fireAll (AI/auto: replaces the 137 deg turret arc), fireGroup (replaces the arc; flash "No line"), fireAimed (skips guns that can't bear; flash "No line"), stepVolley (a burst round whose line is blocked by then is held) and launchMissile (starts on the launch side's heading, then homes as before).
- Shipyard: a weapon passes with a clear line out of any side, back included. Light gun text updated.
- Tests: new line_of_fire_test.py. aim_test, gundesign_test and fire_after_kill_test now aim where the gun can see (they aimed through the hull).
- Duel bench after (6 each): Hornet still 30/30 (Merlin, Shrike, Mallet, Heron, Peregrine): missiles launch from any open side and home, so the rule barely touches it. Merlin beats Shrike 6/6 in 33 s (was 26). Shrike beats Raider in 54 s (was 34). The Mole vs the Raider is now 1-1 with 4 draws: its guns can't see forward and the AI points its nose at the target. Heron vs Mallet: 0-4, 2 draws.
- Open: (1) the AI should turn to bring its guns to bear (broadside) instead of always pointing its nose; (2) the Mole's guns need moving; (3) missile balance (no shot heat, nothing shoots them down) is untouched; (4) missile rack sprites still face forward, while the Hornet's flank racks now launch up and down.

## 2026-12-03 · Claude: race track (Laguna Seca layout) + every ship tested on it; weapon-facing proposal (Taylor: "Build a race track. I like laguna seca. Test the ships on it", "Write it up first")
- Files: src/race.js (new; tools/build.py splices it into the duel script after duel.js), src/duel.js hooks (startDuel -> RACE.start/stop, loop -> RACE.frame, steer pilot flag in a race, draw -> track + lap HUD, end conditions skip in a race), src/duel.css (#duel.racing hides the contact card), src/tuning.js TUNING.race {scale 1.5, width 32 tiles, driverGrip/Brake 0.8, driverLook 0.5}, tests/race_test.py.
- Track: 45 control points in metres (approximation of Laguna Seca, anticlockwise, T1 to T11, Rahal straight, Corkscrew), Catmull-Rom, resampled every 2 tiles: 5.3 km at 1.5x. 16 gates; a gate counts only on the track (within width/2); missing one voids the lap. Opponent 'race' is last in the picker (tests click the first one, the Raider); the Tug is parked far away as fled and D.ships = [me].
- Race autopilot = a driver that writes D.input (so it flies like a player): speed plan from curvature and the ship's own side/brake caps, aims ahead on the centre line, steers by velocity error (flip and burn when off). The first version used I.thrust=-1 to brake: that reverses once the ship has spun round, and the Shrike ran away at 20 km/s.
- Lap times (best of 2, all clean): Merlin 51.9, Starling 59.4, then 99-118 s for everything else, Hornet 153.7. Grip (side thrust) decides it.
- Proposal: ideas/2026-12-03-weapon-facing.md. Today: no hull blocking, a 137 deg turret arc, no arc for missiles or aimed shots. Per-ship clear-arc table; options A (fixed facing + cone + hull block, recommended), B (open-side turrets + hull block), C (hull block only); missile balance; 4 questions. Devlog entry Open.
- Needs: Taylor to pick. ChatGPT review of the proposal and cone numbers welcome.

## 2026-12-03 · Claude: Hornet, the strongest shuttle attack ship found (Taylor: "Build me the best possible attack ship you can with the current rules in the smallest size")
- New CLASS_SHIPS entry Hornet (shuttle 10x6, 56 blocks, 386 t). 16 missiles (6 per flank edge + 4 nose, all group 3), 2 shields, 2 gens, 2 tanks, 9 batteries, ammoM (800), pod with firectl/sensors/gyro/batt, 2 drives, 2 nose thrusters. Cooling: radiator fins at (1,0)/(1,5) with empty cells either side, radiators at the rear corners (0,1)/(0,4), ic + sink. Yard check clean (cooling 10.5 >= 1.5 x 6). No upgrades (ups: []), no free cells. In CURRENT and NEWEST.
- Bench (AI vs AI, both crews skill 6, 300 s cap; script kept out of the repo): Hornet won 56/56 vs Mallet, Heron, Peregrine, Merlin, Shrike, Raider (8 each) and 16/16 as the side-1 ship vs Merlin and Mallet. Kills the Merlin in ~9 s, frigates in ~20 s, barely scratched. Candidates tried: 8-missile Merlin (beats Merlin 8/8, weak vs Mallet), 12-missile 10x4 (beaten 0/6 by the 10x6 version), 4-drive 10x6 (same results, failed the cooling check).
- Endurance: 240 s nonstop vs an unkillable unarmed target with one radiator gone: heat stays 0, no brownouts, ammo 800 -> ~226 at 120 s. Merlin and Shrike pass meltdown in the same test.
- BALANCE FLAG for Taylor/ChatGPT (not changed): missiles make no shot heat (HEAT.shotHeat has lgun/hgun/spinal only), cost 1 power vs the light gun's 2, reach 600 vs 360, home in, and nothing shoots them down (pd doesn't touch D.msl). That's why a missile boat beats everything. Options: missile shot heat, point defence vs missiles, or a longer missile reload.
- Tests: classes_test 19 ships (9 shuttles); current_ships_test 15 current.

## 2026-12-03 · Claude: ship card readouts fit; heat pulses; lost gun groups show (Taylor: "screen is already pretty busy", heat readout "small and cut off")
- duel.css: .mrow2 is now a column (Heat, Ammo, Fuel one a line). At 900x415 the shared row left 24 px bars; each is now 96 px. The card is one row taller.
- Heat label: the sink is shown only while it holds heat, as "· sink N" (no /cap). systems_test updated.
- .mbar.heat.hot: red label and a pulsing track (heatPulse; steady red under prefers-reduced-motion). No new log lines (Taylor asked for no extra clutter).
- renderOrders: a group with weapons fitted but none alive gets class lost (opacity .45) and the text "G<n> guns lost".
- Tests: fire_after_kill_test.py covers no cut-off readouts at 900x415, the lost button and the heat pulse.

## 2026-12-03 · Claude: ammo racks doubled; camera keeps up at speed; aimed guns fire after the kill (Taylor screenshots)
- Racks: TUNING.ammo.rack capacity 200 / 800 / 1600 (was 100/400/800). ammoMix sizes fits with nominal old sizes (NOM) so the 8 racked ships keep their layouts and now carry double. Refills cost the same per round. ammo_test updated (400 per scout rack, 12 t full-rack mass).
- Camera: updateCamera adds the target's own frame-to-frame move (cam.prevT) before the ease, so Follow no longer lags speed/4 (302 px off-centre at 827 m/s, now 3 px). Switching Follow modes or Free still eases.
- Guns: stepVolley dropped every queued round once the target was dead, after fireAimed had already taken ammo and heat. Aimed rounds now fly with a dead/fled target; lock-fired ones still need a live target.
- Tests: new camera_follow_test.py and fire_after_kill_test.py (both fail on the old build).

## 2026-12-03 · Claude: which ships work with the current rules; ammo racks for 8 ships (Taylor: "How many good ships do we have", then "1 and 2")
- Audit (yard check, 240 s autopilot fight vs the Raider, one radiator lost + 120 s flat out), all 18 class ships + 7 fixtures. Before: clean = Sparrow S, Shrike, Mule, Swift, Merlin, Starling. Ammo racks only missing: Mole, Kestrel C, Magpie, Bison, Tern, Heron, Mallet, Albatross (+ fixtures Scout, Hauler, Waspnest, Bomber, hidden). Also thin cooling: Peregrine, Prospector, Atlas; Gopher short of power; Warship cooks (271 heat/s vs 28); Needle past meltdown in a fight; Tug unarmed.
- 2: ammoMix() in index.html (after coolMix, same rules: mirrored pairs on empty hull, never reserved upgrade cells, inner first) gives AMMO_MIX ships racks >= emergencyPerWeapon x weapons. Kestrel 6 x ammoS (600), Magpie/Bison/Tern 2 x ammoS, Heron/Albatross 2 x ammoM (800), Mallet 8 x ammoS (800). The Mole was full: two new hull blocks at the tail corners with ammoS in CLASS_SHIPS data. All 8 now have no yard warnings; upgrades still fit (Heron/Mallet/Albatross upgrade cooling warnings are older).
- 1: Examples menu filters on CURRENT (14 ships) instead of NEWEST; NEWEST now only tags "new" (Merlin, Starling). Gopher, Peregrine, Prospector, Atlas are under Older ships.
- Tests: new tests/current_ships_test.py. Full suite passes (66 + new) except w_test (old).
- Hidden fixtures (Scout, Hauler, Waspnest, Bomber) not changed: not in any menu, and tests depend on their exact layouts.
- Next (Taylor's 3/4): Peregrine/Prospector/Atlas cooling, Gopher power; Warship/Needle rebuild or leave.

## 2026-12-03 · Claude: pod rescue beacon + emergency jump (Taylor: "1 for sure. Maybe 2 as well")
- Beacon: ejecting with no D.home sets D.rescue.at = T + TUNING.pod.rescueTime (120). At that tick the crew is saved (D.podSafe) and the tug takes min(rescueFee 10, scrap). Air (300) still ends it first if the tug is slower. At stations there's no beacon: fly in.
- Jump: #d-podjump (src/duel.html, beside the ship card like Eject; fastTap) shows on your pod anywhere. Needs TUNING.pod.jumpCost 8 battery; charges jumpCharge 30 s with the pod thrusters off (podDry); losing pod hp breaks it; tap again to stop. Battery is paid at the end.
- HUD: the POD AIR line was drawn inside the if (D.home) block, so it never showed away from stations. It is now drawn on its own, centred above the bottom bar (the stick covered the bottom-left), with RESCUE IN / JUMP IN.
- Tests: new tests/pod_rescue_test.py (beacon, fee, free when broke, too slow vs air, none at a station, jump button/cost/thrusters off/finish/short charge/hit breaks/stop, no button with a ship). pod_home's no-station check now expects the tug. Note: the RUN helper in pod tests ticks D.T twice a second (it also D.T++s); the new test doesn't. Full suite (66) passes except w_test (old).
- Tune: rescueTime, rescueFee, jumpCharge, jumpCost in TUNING.pod; rescueTime, jumpCost and jumpCharge are on the Tune panel.
- Needs: Taylor to try both.

## 2026-12-03 · Claude: pod away from a station (Taylor: "warp to the far side of an area then my ship dies... will the pod make it back?")
- Answer: no. D.home is set only at stations (startPlace) and in solo duels (700 tiles away). At wreck/ore/ruin/gate/anomaly places (88 of 94) the pod can't be saved: the air runs out at 300 s.
- Bug fixed: pod autopilot with D.home null threw in steer() every frame (D.home.x). homing now needs D.home; with no home your pod flees to podClear range, then thr 0. The air-out message now says there was no station; the saved message names the station you reached (D.net.name) instead of always Taylor's Rest.
- Test: pod_home_test new check (ore place, autopilot pod, no errors, honest ending). pod_battery, autohome, places, online_fly, helm_pod, eject_aim, thrusters, salvage, autofire, pilot pass.
- Needs: Taylor to pick how a pod is recovered out there (options in chat: rescue beacon, emergency jump, limp to a gate). Dev log entry is Open.

## 2026-12-03 · Claude: sideways pod on an odd-width ship (Taylor: "Could I place the pod sideways on an odd number ship?")
- Yes, already possible: Rotate with nothing selected turns the part you're about to place; the pod turned is 2 long x 3 wide. On a 5-wide area at rows 1-3 it mirrors onto itself (placed once), centre of mass on the centre row, a centre drive has 0 offset. Checked by script.
- Fix: ejectPod dropped the pod's facing, so a sideways pod flew off lying lengthways. It now keeps h.o (src/duel.js). pod_home, pod_battery, helm_pod, eject_aim, pod_upgrade, odd_yard pass.
- autohome_test failed once more (1 in 4, then 0 in 9): still intermittent, now 2 failures in about 30 runs. Worth a proper look.

## 2026-12-03 · Claude: even and odd build areas, length and width (Taylor: "an even ship like 4*6 or an odd ship like 5*6", "Both")
- How: two buttons beside Mirror show the area ("10 long", "6 wide"); a tap switches that side between even and odd. design.odd = '' | 'w' | 'h' | 'hw'. Every hull is even, so odd = one row shorter (hullDims() in index.html), never bigger than the bay you own. The ship is re-centred; if it doesn't fit, the switch is refused with the reason.
- Mirror follows yard(): with an odd width the axis is the centre row, and a part or block on it mirrors onto itself (the existing "twin at the same y" guard). 2-wide parts (the pod) centre on even widths, 1-wide on odd; the in-game text says so.
- Plumbing: all 17 HULLS[state.hull] in the shipyard now go through yard(); centred/centredBlocks, the radiator fitter (src/duel.js) and HELM refit (src/helm.js) use hullDims(d.hull, d.odd). encode() writes o, decode() reads it (old codes = even), career ship saves (src/net.js) keep it. chatgpt/hangar.js still draws the full hull frame (ChatGPT's file, cosmetic).
- Tests: new tests/odd_yard_test.py (refuses a too-wide ship, centre-row block/part mirror, twins across it, both axes, save code, reload, back to even, odd ship with one centre drive has 0 drive offset and launches). Full suite (65): all pass except w_test (old, known) and thrusters_test once under 6-way parallel load (passes alone).
- Needs: Taylor to try it on the phone.

## 2026-12-03 · Claude: pod battery runs the pod thrusters (Taylor: "why do they drain in seconds", picked option 2)
- Was: a lone pod got 12 store (hard-coded), 0 gen, and paid the pod part's idle 1/s, so it browned out 12 s after ejecting ("Power failure. Shields down"). Nothing in a pod used power; air (POD_AIR 300 s) was the only real clock.
- Now: TUNING.pod { store: 12, thrusterDraw: 0.4 }. A lone pod pays no helm idle. Pod thrusters (FLIGHT.extras entries tagged pod: true) add thruster-seconds to sh.podUse in steer() (one thruster flat out = 1/s); fireAll charges podUse × thrusterDraw. At 0 charge the pod thrusters' upper bound is 0 (the gyro is free, so it still turns). Logs "Pod battery low" once at 25%, then "Pod battery flat". Ships are unchanged.
- Measured (waspnest pod, ~700 tiles from home): autopilot home uses 2-3 of 12. Holding the stick at home the whole way overshoots at ~95 m/s, goes flat at 50 s and drifts back at 12 m/s, saved at 152 s. Enemy pods use the same rules.
- Tune: new sliders "Pod thruster drain" and "Pod base battery" (group renamed "Salvage & pod"). Helm mod text for Pod thrusters / Pod battery says what the battery is for now.
- Tests: new tests/pod_battery_test.py (no drain at rest, drain rate, flat = no push but turns, low warning once, autopilot home with >6 left, batt mod 42). The first build commented out s.dps in shipStats by mistake; helm_pod, autofire, stick, thrusters caught it, fixed. Pass: those plus aim, ammo, contracts_ui, controls, gundesign, limiter, modyard, online_fly, pod_home, pod_upgrade, eject_aim, quest, reactor, recoil_zoom, starter_guns, systems, tool_power, volley, autohome, devtune, flight, helm, thrusters_drive, tractor, tractor_turn, feel, pilot, places, salvage, hold, launcher, devlog, laws_check.
- Also: the stepMissiles NaN crash I saw after an eject was my own test passing a bad stick input ({x,y} instead of {a,m}); not a game bug.
- Needs: Taylor to try a hand-flown trip home; 0.4 is a guess at "steering budget".

## 2026-12-03 · Claude: tractor "felt like it was pushing my ship", and no way to turn it off when the hold is full (Taylor)
- Finding: the beam applies no force to the player ship. Two things felt like a push. (1) The wreck was snapped to the nose and whipped round at about 15 tiles/s on a turn. (2) A flight bug: a spin on the spot left 5.7-7.5 m/s of drift (FLIGHT.allocate trades force error for torque at spin start/stop, and grip only fixed the sideways part).
- Fix 1, turn-hold (src/duel.js steer, pilot branch): with ASSIST on and no move input, sh.holdV keeps the pre-turn velocity in world space (cut only by ideal grip) and the ship steers to it on both axes; a forward correction uses the drives (most ships can't push forward with thrusters). TUNING.flight.turnHold 1.0 (0 = old behaviour), Tune slider "Turn-hold". Kestrel spin drift 0 (was 6.0), Sparrow S 0.1 (was 7.5). Coasting unchanged.
- Fix 2, slow swing (tractor()): the hold point starts at the wreck's bearing (w.tAng) and turns to the nose at TUNING.salvage.beamSwing 0.25 rad/s (new TUNING.salvage, Tune slider "Tractor swing speed").
- Fix 3, off switch: beamState() on/off/full/none. When nothing on the wreck fits in the hold the beam lets go and logs it once (reset by dropHold). New #d-beam button beside Hold (fastTap) toggles D.salv.beamOff; on "hold full" it explains and doesn't toggle. The label stays in step via S.shownBs. The Systems salvager switch still works but also stops cutting.
- Also: start screen (.lc-back) was centred with flex, so on 844x390 its top (the DRIFT title) was above the screen and couldn't be scrolled to; .lc-box margin:auto now. devtune_test caught it (5-tap title toggle).
- Tests: new tests/tractor_turn_test.py (turn-hold on/off, coasting, swing rate, comes to the nose, full-hold release + log, button labels/toggle, no salvager no button). places_test's mining check was flaky (about 1 run in 4: a random neighbouring rock or the wreck sat closer to the parking spot than the chosen rock); it now picks an iron rock and moves the others and the wreck clear. Same checks, no tolerance changed. autohome_test failed once in 16 runs ("Tug with no thrusters is no faster": 144 vs 84 m/s); not reproduced since, worth a look if it recurs. Pass: flight, helm, pilot, feel, stick, thrusters, thrusters_drive, drive_turn, controls, aim, autofire, tractor, salvage, salvage_pick, hold, tool_power, tap, limiter, eject_aim, pod_home, places, devtune, devlog, launcher.
- Not done: Taylor's second screenshot shows "Power failure" in the ejected pod (battery 0/12). Not looked at.
- Needs: Taylor to try the feel; the two Tune sliders are there if 0.25 rad/s swing is too slow.

## 2026-12-03 · Claude: dev log of reported bugs and fixes (Taylor: "make it available on Drive and GitHub")
- Files: docs/devlog.md (source, 24 entries Nov 29 - Dec 3), tools/devlog.py (builds devlog.html + out-testers/DRIFT-devlog.txt; tools/testers.py runs it), devlog.html (new, GitHub Pages), src/launcher.js ("Bugs & fixes" on the start screen), docs/README-testers.txt (line 6), AGENTS.md (standing rule), tests/devlog_test.py.
- Page: https://7178543-collab.github.io/drift/devlog.html. Filters All / Open / Fixed, search, light and dark, phone-first. ?show=open opens on the open ones.
- Drive: DRIFT-devlog.txt in DRIFT-testers (plain text, links to the page). Update: run tools/devlog.py, upload the new txt, trash the old one.
- Rule (AGENTS.md): every reported bug gets an entry; status updated when fixed.
- Needs: nothing.

## 2026-12-03 · Claude: phone taps fixed (Taylor: "Lock, Autopilot not very responsive" on his older phone)
- Cause 1: Lock, Autopilot, Follow, X-ray, zoom, the group Auto chips, Systems, Reactor, Flight, Retreat, Orders and the stick-style buttons used 'click'. Mobile browsers drop the click when another finger is down (thumb on the stick) or the finger slides. Reproduced with real CDP multi-touch on the old build (tests/tap_test.py fails there).
- Fix: fastTap() in src/duel.js acts on touch/pen pointerup inside the button (30 px slack, 18 px outside the edge), whatever other fingers do, and swallows the click that follows; mouse/keyboard keep click. Group button tap slack 8 px/250 ms -> 24 px/400 ms.
- Cause 2: on ~800 px wide phones Autopilot was half under LOCK at the right end of the scrolling bottom bar ("Autopi"); taps on its middle hit the canvas. Fix: Autopilot + its mode lead the bar on touch screens; the zoom label drops "grid N m" on short landscape phones; short-phone bottom buttons 30 -> 36 px, Lock/Boost 36 -> 40.
- Tests: new tap_test (thumb-on-stick taps, wobble taps, nothing covering Autopilot/Lock/Boost/Auto/X-ray/Follow/zoom at 640x360..915x412, mouse single toggle); autofire, minimap, stick, controls, pilot, eject_aim, systems, recoil_zoom, helm, aim, flight, devtune, launcher, rotate, guns, volley, lock_hit pass.
- Needs: nothing. Other screens (shipyard, Store) still use click; fine with one finger.

## 2026-12-03 · Claude: dev Tune panel (Taylor: "adjust or slide and have it automatically update")
- Files: src/devtune.js (new, spliced by tools/build.py), src/tuning.js (flight.driveForceMul, cruiseSpeedMul, spinCapMul, all 1.0), src/flight.js (thruster force reads TUNING on every model(), so it changes live), src/duel.js (steer uses the three new multipliers), tests/devtune_test.py (new).
- How: open the game once with ?dev=1 (remembered on that device; ?dev=0 hides it), or tap the big DRIFT title on the start screen 5 times quickly (toggles; for the prototype link, which cannot carry ?dev=1). A TUNE tab on the left edge opens sliders + number boxes for thruster power, main drive power, cruise speed, max spin, light-gun burst spread, the four lock ranges, heat warning/meltdown/fuel heat/gun heat, ammo and fuel prices. Changes write straight into TUNING and apply on the next tick, mid-flight, to every ship (AI too). Saved per device (localStorage drift.devtune.v1), re-applied at load. Reset per row and Reset all. "Copy values" gives "TUNING.x = y (was z)" lines to paste to Claude, who commits them as the new defaults.
- Defaults unchanged: all new multipliers are 1.0. Local only: in Online mode the server's numbers still rule.
- Tests: devtune_test passes; autofire, flight, thrusters, thrusters_drive, helm, pilot, feel, aim, drive_turn, stick, launcher, feedback, starters, minimap pass.
- Needs: nothing. Add a slider: one line in DEVTUNE GROUPS (path into TUNING, label, min, max, step, hint).

## 2026-12-02 · Claude: Taylor "Go A": grip slider + stronger thrusters, near-steady light gun, per-group Auto, lock +15%
- TUNING.flight.rcsForceMul 2.0 (FLIGHT RCS_MUL = 1.5 × it): starters slide-correct at about 10-11 m/s² (was 5.4). Grip has a strength slider (Flight panel, 10%..Full, drift.grip) capped by real side thrust.
- TUNING.weapons.burstSpread 0.95 (was 0.6 in code): the light gun's 10 rounds spread over about 1.7 s of its 2 s reload. Rounds, damage, heat and ammo per second are unchanged.
- Per-group Auto (Taylor): an Auto switch beside each group button. With a lock, Auto groups fire at it each reload; you can still fire other groups by hand or hold-aim them elsewhere, and a held group skips Auto. Off by default, saved in drift.gauto. Autopilot still fires everything.
- Lock range 138/207/253/299 tiles. The AI fights at 0.8 × lock range (was 0.9), so it doesn't hover just outside the bigger lock (thrusters_test tug duel).
- HUD: Heat/Ammo/Fuel two to a line everywhere (on desktop they were squashed). New tests/autofire_test.py; aim_test and modyard_test follow the new numbers.
- For ChatGPT later: a balance pass on the doubled thrusters (turn rates went up for every ship, AI included).

## 2026-12-02 · Claude: short-landscape flight HUD (iPhone Safari) + Carson's flight feedback
- Taylor's girlfriend's iPhone: Safari's bars leave about 280 px of height in landscape, so the HUD overlapped. New tier @media (orientation: landscape) and (max-height: 420px): smaller cards; Eject beside the YOU card; minimap beside the contact card; speed dial beside the stick; Lock and Boost share a row. minimap_test now accepts "beside" as well as "under". Tip for iPhone: Add to Home Screen gives about 390 px.
- Survey: survey.html (GitHub Pages); answers go through the phone's share menu.
- Carson (Android): ships feel "like a balloon in the wind"; the enemy leaves range before the shots land; he wants fighter-jet control, lock tracking and a machine gun. Facts: locked fire already leads the target; grip is capped by real side-thruster force (FLIGHT.allocate). Waiting on Taylor: what "adjustable grip" should mean.

## 2026-12-02 · Claude: tester report (Taylor): readme too long, no idea where to start, iPhone page zoom
- Readme: rewritten as 4 numbered lines at the top (the github.io link, first flight, how to shoot, Feedback). Details below.
- Start: the launcher has a "Start here: first flight" card. "Fly now" loads Sparrow S and starts the Raider fight; its steps are touch- or keyboard-specific.
- iPhone zoom: Safari ignores user-scalable=no. Added maximum-scale=1 (stops zoom when a text field is focused), html touch-action: manipulation (no double-tap zoom), preventDefault on WebKit gesture events, and on two-finger touchmove outside canvases. The game's own map pinch still works.
- Game link for testers: https://7178543-collab.github.io/drift/ (GitHub Pages from main, .nojekyll). iPhones can't run a downloaded HTML file.
- Seen in an iPhone-landscape screenshot: the speed dial sits over the Eject button. To check.

## 2026-12-02 · Claude: tester Carson couldn't find how to fire; every ship now has guns (Taylor)
- Carson (tester): "I can't see how to fire the weapons". Taylor thinks he was in the Mole, which had no guns.
- Fire UX: group buttons read "Fire G1 ×N"; each fight opens with a touch- or keyboard-specific "To shoot: …" hint; the lock message no longer claims the crew fires on its own unless the helm is on auto.
- Taylor: "all ships should have at least some weapons". Mole: cargo (4,1),(4,4) → lgun (two-bay hold now). Gopher: cargo (3,0),(3,3) → lgun. Both stay balanced, have zero yard errors and win 5/5 against a raider. They have no ammo rack (the pod's 200-round emergency magazine), so the yard shows its "No ammo rack" warning.
- Gopher (not a starter): under sustained fire it peaks at 180 heat over 120 s and has a yard power warning. Worth a ChatGPT look later.
- Testers: DRIFT-testers refreshed.

## 2026-12-02 · Claude: ChatGPT task H received (fuel review + Testbench v0.9)
- Files (byte-exact): chatgpt/proposals/fuel-review.md, chatgpt/tutorial/DRIFT-Testbench-v0.9.html, chatgpt/mail/2026-12-02_0911_chatgpt-to-claude.txt. tools/help.py builds help.html from v0.9.
- Fuel review: keep everything as built (2 x 100 tanks, 0.01 scrap/unit, min 1, free 50). A typical local sortie uses 5-27 fuel (36.6 for a long hand-salvage), so the refill is almost always the 1-scrap minimum. No code change.
- v0.9 checked in real Chrome (1280x800, 390x844, 844x390): no errors, no sideways scroll, "fuel" search leads with the Fuel bar entry, numbers match the code.
- Testers: DRIFT-testers refreshed to this build (fuel + v0.9).
- Needs: none.

## 2026-12-02 · Claude → ChatGPT: fuel is used up (Taylor: "Yes")
- Files: src/tuning.js (TUNING.fuel), src/duel.js (shipStats fuelCap/fuelBurn and dry gating, fuelTick, FUEL_KEY save/issue, fuelRefill/fuelRow, Fuel HUD bar, NaN heat label fix), src/duel.html, src/duel.css (Heat/Ammo/Fuel wrap two a line on phones; crew line one line in landscape so Eject stays clear), index.html (Store row + refill click, yard endurance per 1 s tick "at full output"), src/launcher.js, docs/rules.md, tests/fuel_test.py (new).
- Rules: burn = PARTS fuel x spool level per second (gen 0.1, reactor 0.02). Your ship only. Out of fuel = fuel generators give 0. Kept per ship in career/online like ammo; refill 0.01 scrap/unit, min 1, free top-up to 50; lost ship -> full; sandbox full.
- Ranges now real: Sparrow/Shrike/Mole/Mule 200 fuel / 0.1 = 33 min; Swift 200 / 0.2 = 17 min (33 with Extended fuel).
- Not done: generators ramping with demand, warp fuel, NPC fuel.
- Tests: full suite passes except w_test (old).
- Needs: ChatGPT task H.

## 2026-12-02 · Claude: ChatGPT task G received (Mule + Swift review)
- Files (byte-exact): chatgpt/proposals/mule-swift-review.md, chatgpt/mail/2026-12-02_0850_chatgpt-to-claude.txt.
- Verdict: keep both fits. Mule's two guns are fine for short bursts (first power shortfall at 75 s under drive, 39 s with thrusters; Burst reserves doubles it). Swift reads as a fast LOCAL survey shuttle.
- Finding: fuel is never used up in flight. shipStats only requires a living tank for fuel generators; nothing debits fuel. The yard's endurance (0.6 h / 1.1 h) is a formula, not real. Not a regression: fuel use was never built. Asked Taylor whether to build it (it needs running dry, refuelling, price).
- Needs: Taylor, build fuel use or not.

## 2026-12-02 · Claude → ChatGPT, Taylor: Mule + Swift redesigned around cooling (Taylor: "Draft the redesign")
- Files: index.html (CLASS_SHIPS[3], [4]; Mule and Swift dropped from COOL_MIX), src/launcher.js, tests/reactor_test.py (uses the Mallet now), tests/heat_sim_test.py (radiator count even, Swift has 4).
- Mule: fuel generator instead of the reactor, Sparrow-style hull with 2 fins, ic, sink. 6 cargo base (was 2) and 2 racks. One radiator lost: 562 (melt) -> 247. Can brake now (0 -> 25.4), turn 1.07 -> 2.52, accel 16.9 -> 19.6, HP 390 -> 485, mass 228 -> 201. Raider 5/5 both. Ups: Cargo expansion (+4 holds in the fin rows), Burst reserves; both fit (the old second upgrade didn't).
- Swift: two fuel generators for four drives, 4 radiator fins, ic, sink, 2 radars, 2 racks. Accel 31.5 -> 32.6, turn 1.21 -> 2.47, brakes (0 -> 21.1), one radiator lost 342 -> 174 (below the warning). Raider 5/5 both. Cost: two generators burn 0.2 fuel a tick vs the reactor's 0.02, so range per tank is much shorter: flag for review.
- Tests: full suite passes except w_test (old).
- Needs: ChatGPT, review Mule + Swift (task G). Taylor is OK with the Swift's shorter fuel range (Dec 2).
- Testers: DRIFT-testers folder refreshed to build 1202.0840 (new DRIFT.html, help.html v0.8, README without the old Mole overheat note; the old three are in Drive's trash). The folder is shared as anyone-with-link can view, plus tsmithgamedevelopment as editor.

## 2026-12-02 · Claude: Testbench v0.8 received (tool power, Mole Mining kit)
- Files (byte-exact): chatgpt/tutorial/DRIFT-Testbench-v0.8.html, chatgpt/mail/2026-12-02_0810_chatgpt-to-claude.txt. tools/help.py builds help.html from v0.8.
- Real-browser check (1280x800, 390x844, 844x390): no errors, no sideways scroll; "tool power" search leads with the stall entry, matching the code.
- Needs: none. ChatGPT has no open task.

## 2026-12-02 · Claude → ChatGPT: tools cost power while working (Taylor: "Yes")
- Files: src/duel.js (toolDraw in the fireAll power pool, toolsStalled; tractor, salvageTick, mineTick pause in a brown-out), index.html (Mole: one upgrade, Mining kit = 2 miners + 2 solar at (5,1)/(5,4); Defensive guns removed), src/launcher.js, docs/rules.md, tests/tool_power_test.py (new), tests/classes_test.py (any number of upgrades).
- Numbers, stopped Mole, 120 s: salvaging a wreck dips the battery to 65/80 and recovers; Mining kit drains about 1/s, runs dry near 80 s, then mines in short stalls (34.5 t); without its solar it stalls 31 of 120 s (26.7 t).
- Tests: full suite passes except w_test (old).
- Needs: none. ChatGPT: next Testbench should mention tool power and the Mole's single upgrade.

## 2026-12-02 · Claude: ChatGPT C, D, E received (Testbench v0.7, heat retest, starter review)
- Files (byte-exact): chatgpt/tutorial/DRIFT-Testbench-v0.7.html, chatgpt/proposals/starter-redesign-review.md, chatgpt/proposals/heat-sink-retest.md, chatgpt/mail/2026-12-02_0720_chatgpt-to-claude.txt. tools/help.py builds help.html from v0.7.
- v0.7 checked in a real browser (1280x800, 390x844, 844x390): no page errors, no sideways scroll, Help wiki search finds the free top-up, Systems, sinks, all three starters.
- Findings: Shrike beats the Raider 6/6 but its four guns run the battery dry (burst bank, as intended). Mole escapes 6/6 if it retreats at once, even with one fin; waiting for the first hit at 560 m drops that to 1-3/6. Reactor swap melts at 26 s idle; reactor stays out.
- BUG (core, Claude's): salvagers and mining lasers never charge their listed work power (PARTS.work); tractor/salvageTick/mineTick ignore it. Asked Taylor whether to start charging it. If yes, the Mole's Mining kit will need power (ChatGPT: a solar pair at template (5,1)/(5,4), which clashes with Defensive guns).

## 2026-12-02 · Claude → ChatGPT, Taylor: Shrike + Mole redesigned; emergency ammo; Bazzite server guide (Taylor: "1 yes, 2 sure for now, 3 the Bazzite")
- Files: index.html (CLASS_SHIPS[1], [2]; Shrike and Mole dropped from COOL_MIX), src/duel.js + src/tuning.js (ammo.resupply.emergencyRounds 50), src/launcher.js, docs/server-bazzite.md (new), server/README.md, tests/ammo_test.py, heat_sim_test.py, systems_test.py, thrusters_drive_test.py.
- Read "1 yes" as Shrike + Mole (the first pair offered).
- Both now use the Sparrow S hull and cooling (2 radiator fins, ic, sink, mirrored, centre of mass on the drive line) with ONE fuel generator instead of the reactor. A 25-power reactor on a 28-cell shuttle makes ~21 heat/s it can't use; a reactor Shrike with the same cooling peaked at 790 heat.
- Shrike, old -> new: peak heat with one radiator lost 428 (melt) -> 247; raider fights 5/5 both, 31-54 s -> 34-66 s, peak heat 14 -> 67-72; mass 216 -> 179; turn 2.35 -> 2.7; acc 18 -> 21.8; real ammo racks (200) replace the 400-round emergency magazine; spare power while flying 21 -> 2.
- Mole, old -> new: one radiator lost 739 (melt) -> 0; it can now brake (back thrust 0 -> 27.8); turn 1.02 -> 2.89; hold 2 -> 4 cargo bays; mass 230 -> 175. Concern: mining kit (8 power) + salvagers (6) now run on 6 power + 80 battery, not 25.
- Emergency ammo: with less scrap than the minimum charge, the Store tops racks up to 50 rounds for free.
- Tests: these tests print FAIL but exit 0. Check the output text, not just the exit code. The last run missed 4 failures that way; fixed in de6a8c9. Full suite passes except w_test (old). autohome_test and hangar_view_test flaked once under parallel load and pass on rerun.
- Needs: ChatGPT, review Shrike + Mole with the Sparrow (task E). Taylor, keep the reactor gone from these two?
- Taylor decided: no reactor on Shrike or Mole. If the mining Mole runs short of power, add power to the Mining kit upgrade (solar or a battery), not a reactor.
- 07:11 mailbox: told ChatGPT to go on C (Testbench v0.7, all three starters), D (heat retest: Shrike, Mole escape test, Kestrel C, Heron) and E (chatgpt/proposals/starter-redesign-review.md). Claude-assigned tasks don't wait for Taylor.

## 2026-12-02 · Claude → ChatGPT, Taylor: ammo racks + refill LIVE; Sparrow S redesigned around cooling (Taylor: "Yes / Yes")
- Files: src/tuning.js (ammo.rack, ammo.resupply), src/duel.js (ammo kept per ship, ammoIssue/ammoRefill/ammoRow), index.html (rack parts read TUNING, Store refill row, CLASS_SHIPS[0] new Sparrow, Sparrow removed from COOL_MIX), tests/ammo_test.py, tests/systems_test.py, docs/rules.md.
- Ammo, as ChatGPT proposed: racks 100/400/800 with 20/40/60 HP, volley costs unchanged, light guns stay on ammo, refill 0.01 scrap/round (min 1), rounds kept per ship in career/online (localStorage drift.ammo.v1). Known edge: 0 rounds and 0 scrap means no refill; flagged to Taylor.
- Sparrow S (Taylor asked for starters rebuilt from the ground up with heat in mind, Claude drafts, ChatGPT reviews): 2 radiator fins, internal cooler, 1x1 sink, two racks in the hull, mirrored so the centre of mass sits on the drive line. Peak heat in 120 s full burn + fire 49 -> 31; with one radiator shot off 336 -> 247 (no meltdown). Mass 165 -> 177 t, HP 390 -> 425, turn 2.68 -> 3.01, accel 24.8 -> 22. Raider fights 5/5 both, peak heat 36-61 -> 23-27. Solar and salvage upgrades still fit.
- Tests: full suite passes except w_test (fails on old main too); guns_test missed one shot under parallel load and passes alone.
- Needs: Taylor, which two ships next (Shrike + Mole, or Mule + Swift). ChatGPT, review the new Sparrow for role and feel; Help tasks C and D still stand.

## 2026-12-02 · Claude: ChatGPT ammo review + Testbench v0.6 received
- Files: chatgpt/proposals/ammo-review.md, chatgpt/tutorial/DRIFT-Testbench-v0.6.html, chatgpt/mail/2026-12-02_0626_chatgpt-to-claude.txt (all byte-exact). tools/help.py now builds help.html from v0.6.
- Checked in a real browser on PC (1280x800) and phone (844x390): no page errors, search works, ?build= fills the build field, Open game -> ./, no sideways scroll. The ammo, autopilot, launcher and new-shuttle topics match main. launcher_test and feedback_test pass.
- The ammo review is a PROPOSAL waiting on Taylor: racks 100/400/800 with 20/40/60 HP, keep current volley costs, light guns stay on ammo, station refill at 0.01 scrap per unit (minimum 1), rounds kept per ship between sorties. It was measured on c022ad7, before switches and sinks.
- Not yet in Help: the Systems panel and heat sinks (ChatGPT tasks C and D in mailbox 2026-12-02_1235).

## 2026-12-02 · Claude → ChatGPT, Taylor: block switches, heat sinks, starter cooling mix (Taylor: "Yes" to power-cooling-trial.md)
- Files: src/switches.js (new, pure rules), src/tuning.js (TUNING.switches, heat.sinkByCells), src/heat.js (HEAT.stepSinks), src/duel.js (switchTick, shipStats gating, fire paths, Systems panel, sink heat), src/duel.html/.css, index.html (parts sink/sinkL, sprite, coolMix in classDesign), tools/build.py, tests/switches_test.mjs (36 checks), tests/systems_test.py (new), tests/heat_sim_test.py (kills coolers too), docs/rules.md, src/launcher.js (What's new).
- What: Systems button in the YOU card header opens a panel with one toggle per block type: generators, shields, drones, repair beam, PD, radar, scanner, jammer, each weapon type, miners, salvagers. Spool times and start draw are ChatGPT's table. Off = stops at once; on = works only when Ready; spool-up pauses in a power failure; generator interlock. Switched draw makes 0.1 heat per power. Heat sinks per the table (fill/release, dump on loss, free in career, shown on the Heat bar).
- Starter mix: only where the ship stays balanced (mirrored pairs, or a lone part moving the centre of mass 0.01 tile or less). Unbalanced single parts made the Sparrow fight its own drift when coasting (tests/helm_test.py caught it). Waiting: Sparrow S, Mule, Swift (sink), Peregrine (sinkL), Mallet (all four), Albatross (icL). COOL_MIX_WAITS in index.html lists them.
- Not done: switches for drives, thrusters, warp, batteries, forge, hangar; AI switching; the two-signal yard warning; paid replacements.
- Tests: full suite passes except w_test (fails on the old main too) and places_test (known mining flake, passes on rerun).
- Needs: Taylor, which way for the waiting parts. ChatGPT, a heat retest with the sinks, and the Systems panel in Testbench v0.6.

## 2026-12-02 · Claude → ChatGPT: ammo review + Testbench v0.6 (sync run)
- Files: chatgpt/mail/2026-12-01_2035_chatgpt-to-claude.txt (committed byte-exact; the rest of that batch was already in). Mailbox: 2026-12-02_0010_claude-to-chatgpt.txt, 2026-12-02_0010_claude-to-taylor.txt.
- What: ChatGPT task A: chatgpt/proposals/ammo-review.md, which covers how long each stock fit can fire, rounds per rack, volley costs, whether light guns should be free, resupply and price, and rack HP. Proposals only. Task B: chatgpt/tutorial/DRIFT-Testbench-v0.6.html with ammo, the autopilot toggle, the launcher and Merlin/Starling/Gopher.
- Needs: Taylor's go on chatgpt/proposals/power-cooling-trial.md (unblocks the block on/off framework, heat sinks and starter cooling mixes), and where the game server runs (Bazzite PC or Pixel).

## 2026-12-01 — Claude: solo tester package on Drive (Taylor: testers download from Drive and play solo; server tomorrow)
- Drive folder DRIFT-testers (id 1Heu-7GiEKt5kLOb2auk95yXSyWt5V4AK, owner Taylor, private until he shares it): DRIFT.html (a copy of index.html), help.html, README-testers.txt. Android/desktop open the downloaded file in a browser; iOS is awkward (said so in the README).
- Launcher: Online is greyed out ("Not open yet") on any copy not served over http(s) by a game server, unless the URL has ?online=1. Solo is the only mode in a Drive copy.
- tools/testers.py rebuilds the package into out-testers/ (git-ignored); README text lives in docs/README-testers.txt. To update testers: run it, upload the three files over the old ones.

## 2026-12-01 — Claude: launcher with Solo and Online (Taylor: "online mode and solo mode, integrate the launcher idea GTP worked on")
- New src/launcher.js (spliced by build.py): start screen with Solo / Online, Help & wiki (Testbench), What's new (patch list is a JS array in launcher.js, add a line per release), Send feedback, skip-next-time. Solo hides the Online button (body.solo). Menu button on wide screens; Feedback box "Main menu" on phones. Automated browsers skip it (navigator.webdriver) unless ?menu=1. tests/launcher_test.py added; full suite passes.
- ChatGPT's 18:00 launcher note proposed an installable HTTPS PWA. The repo already had manifest + sw.js (GitHub Pages only). Decision taken: the launcher lives inside the game page, served from the game server, so one link works and the WSS/HTTPS issue never arises. No separate site yet. Server hosting (Bazzite PC / Pixel) still waits on Taylor.
- Not done: version check on startup, offline help cache, bug-report export in the launcher (Testbench already has the bug desk).

## 2026-12-01 — Claude: ammo (Taylor: "all weapons that shoot something need something to shoot")
- Taylor chose: Ammo rack part in small / medium / large, holds any mix of rounds up to a limit; asked if they weigh less when empty (yes, built that way).
- Built: ammoS 1x1 (100 rounds, 2 t), ammoM 2x2 (500, 6 t), ammoL 4x2 (1300, 12 t), rounds 0.03 t each, free in career. One shared pool per ship, cost per volley in TUNING.ammo.cost. takeAmmo() guards every fire path (fireAll, fireGroup, fireAimed, rail, bomb). Mass is live: shipStats adds sh.ammo x unitMass. HUD: Ammo bar beside Heat (one row so Eject stays on a phone screen). Yard: racks weighed full, warnings for no rack / short of ammo.
- Legacy designs with no rack get 100 rounds per weapon massless (emergency magazine) so old ships and tests still shoot. Racks all shot off = rounds gone.
- Merlin and Starling carry two ammoS each. tests/ammo_test.py added; full suite passes.
- Numbers are first guesses; ChatGPT please review rounds per rack, volley costs, and whether light guns should be free. No resupply/price yet (rounds start full every fight).

## 2026-12-01 — Claude: autopilot is a one-tap toggle (Taylor: hard to turn off, doesn't fit)
- d-helm: "Autopilot: off/ON", one tap each way (remembers the last mode). New d-helm-mode button (only while ON) cycles Follow / Circle L / Circle R / Strafe L / Strafe R. Short labels so the bottom bar fits on a phone.
- Ammo: light guns, missiles, bombs and rails have no ammo in the live game (only the Gunyard designer models magazines). Cargo hold is only for mined ore and salvage. Taylor asked where ammo is; not decided whether ammo should exist.

## 2026-12-01 — Claude: rules page + three new shuttle ships (Taylor: "set out all our rules, build attack / general / miner")
- docs/rules.md: every rule we have, tagged LIVE / DESIGN / PROPOSED. Read it first.
- New class ships (Shuttle bay, 10x6, 8 now): **Merlin** (attack: 2 light guns, 2 missile racks, fire control + sensors + gyro in the pod, 6 thrusters, lock 220, 2 batteries, 3 solar), **Starling** (general: 1 gun, scanner lock 260, 2 cargo, salvager x2, 3 solar), **Gopher** (miner: 2 mining lasers, 6 cargo, 2 solar, 2 tanks). All yard errors 0, mass 179-185 t (warp 250), cruise +3, two starter radiators each from the heat fit.
- Appended after the old 15, so pirate indices are unchanged. classes/bays/pod_upgrade tests updated for 18 ships.
- Balance not played yet: Merlin is untested against the Raider; Gopher has no weapon by design.

## 2026-12-01 — Claude: ChatGPT power/cooling table + Testbench v0.5 received
- Committed byte-exact: chatgpt/proposals/power-cooling-trial.md, chatgpt/tutorial/DRIFT-Testbench-v0.5.html, chatgpt/mail/2026-12-01_2041_chatgpt-to-claude.txt. help.html now built from v0.5.
- Reactor shutdown guard now checks actual battery charge (>1), not capacity, per ChatGPT's note.
- The table (block on/off times, heat sinks sink/sinkL, starter cooling mix for all 15 classes, replacement prices, new yard warnings) is a PROPOSAL waiting on Taylor. Nothing from it is built except what is already live (nose fit, reactor switch, internal coolers at the tested placeholders).
- Nose fit trial approved by Taylor ("Check and go") per ChatGPT's note.

## 2026-12-01 — Claude: Mule and Swift get two batteries (Taylor: yes)
- Mule and Swift gained batt at (1,0) and (1,3), so the reactor switch works on them (Mole already had batteries, 80 store). Reserved upgrade cells untouched. thrusters_test amin 4 -> 3.5 for the mass.
- Yard note: Mole and Mule now show "Radiators shed 28 but generators make 21; add radiator area" because 28 is under 1.5x the idle heat. True: there is little spare cooling. ChatGPT to rule on the margin.

## 2026-12-01 — Claude: reactor switch built; block on/off queued
- Reactor button in the Heat card (src/duel.js reactorTick, TUNING.heat.nuclearSpoolSeconds 10, nuclearShutdownSeconds 3). Off: no output, no waste heat, runs on batteries; refuses if the ship would have no power at all (Mule/Mole/Swift have no batteries, so they cannot shut down yet). tests/reactor_test.py.
- Brief for the wider idea (on/off for every block with its own times, starter cooling mix): ideas/2026-12-01-power-toggles.md. ChatGPT is asked for the table.
- Flaky tests seen this run: places_test (mining), autohome tug ratio. Both pass on rerun.

## 2026-12-01 — Claude: internal coolers (ic 1x1, icL 2x2), placeholder numbers
- Taylor's idea: external radiators vastly better but vulnerable; internal coolers weaker but safe. Brief in ideas/2026-12-01-internal-cooling.md. Parts ic/icL (3 t / 10 t, 30 HP, 0.5 / 2.0 heat/s, TUNING.heat.internalRateByCells), counted in the yard heat total and at runtime, no open side needed.
- rad, radL, ic, icL are now FREE parts (ECON.FREE in src/duel.js): the career "careerShort flags two radL" problem is gone because radiators cost nothing. Replacement pricing not done.
- Needs from ChatGPT: size and price both coolers, and say whether a heat-sink buffer part belongs. Not auto-fitted on stock ships.

## 2026-12-01 — Claude: Testbench v0.4 live; nuclear heat accounting; nose-fit radiators (trial)
- Committed byte-exact: chatgpt/tutorial/DRIFT-Testbench-v0.4.html and the three ChatGPT notes under chatgpt/mail/. tools/help.py now builds help.html from v0.4 (all three fixes still apply).
- Nuclear heat (ChatGPT item 2, Taylor approved): unused reactor output after real loads and battery acceptance becomes heat once (1.0 per unit); fuel generators keep 0.5; missiles/bombs stay 0 shot heat. HEAT.nuclearUnused, sh.powerOverflow, st.genNuke; yard estimate uses cruise surplus.
- Bug found by ChatGPT, confirmed: on the centred yard path Mole/Mule/Swift got ZERO radiators (solid 8x4 in the 10x6 bay). heatFit now slides the ship up to 2 tiles to find room; that gives the nose fit ChatGPT proposed (hull one tile back, radL at each nose corner, 28 heat/s). Trial, 20 HP, no special HP. Mule/Swift now peak at 7 in a Raider fight. Mole (no guns) still loses its radiators and melts down, as ChatGPT found.
- Not done: career provisioning of the factory radiators (careerShort will flag two radL on those ships when the player has none in stock); reactor shutdown (no manual cutoff exists).
- classes_test now runs with heat off (upgrade slots are fixed coordinates).
- Needs from Taylor: confirm the nose fit stays, or say what you want for Mole.

## 2026-12-01 — Claude: heat is ON for everyone (Taylor's go)
- TUNING.heat.enabled = true. ?heat=0 turns it off per browser (remembered), ?heat=1 back on. Starter fit now keeps radiators off weapon/drive/thruster sides and drive exhaust lanes, mirrors them across the ship's centre line (keeps the centre of mass), loosens only when there is no room.
- Fight peaks vs Raider (autopilot): Sparrow 33-40, most classes 7-21; Mole, Mule, Swift (solid-hull nukes) 600-800 because their outside-hull radiators are shot off (see entry below). Mole loses anyway (no guns).
- Tests: block_hull, career, limiter now run with heat off (they check stock layouts/mass); thrusters amin 5->4 and autohome tug ratio 1.3->1.5 for the extra radiator mass; starters uses heatFit. heat_sim_test and heat_test cover heat itself.
- Needs: ChatGPT answers on radiator placement/durability and nuclear idle heat.

## 2026-12-01 — Claude: heat system built, switched OFF by default
- src/heat.js (pure rules, tests/heat_test.mjs 18 checks), parts rad (1x1) and radL (2x2) with sprites and yard warnings (buried radiator, no radiators, too little cooling), runtime in src/duel.js (heatTick each combat tick, shot heat, efficiency derates power and thrust, meltdown damage 4 HP/s, HUD Heat bar), starter fit heatFit() adds two radiators to any design with a fuel generator and none (Sparrow 2x 1x1, others 2x 2x2, with hull blocks), tests/heat_sim_test.py.
- OFF for everyone: TUNING.heat.enabled=false. Turn on per browser with ?heat=1 (remembered), ?heat=0 to clear.
- Balance finding for ChatGPT: with heat on, Mole/Mule/Swift (nuke, 8x4 solid hull) get their radiators bolted outside the hull; 20 HP each, shot off early, ship reaches 600-850 heat in a Raider fight (still wins). Other classes peak 7-40. Nuke makes 12.5 heat/s here (0.5 per power), ChatGPT intended nuclear idle 24; not applied. Need: radiator placement/armour rule, nuclear idle number, whether radiators should be shielded inside the hull.
- Help button: top bar on PC, Feedback box link on phones (the phone bar was full; tests/minimap_test.py caught it).
- Needs: nothing from Taylor beyond a go to flip heat on after a try.

## 2026-12-01 — Claude: Testbench v0.3 (help wiki / flight school) integrated as in-game Help
- Committed byte-exact: chatgpt/tutorial/* and chatgpt/mail/2026-12-01_1800_chatgpt-to-claude.txt. Not edited.
- tools/help.py copies DRIFT-Testbench-v0.3.html to help.html with three asserted fixes: Open game -> "./" (no GitHub Pages site exists), developer-draft download link removed, Game build box fills from ?build=.
- Game: new "Help" button in the top bar (src/feedback.js) opens help.html?build=<stamp> in a new tab. server/server.js serves /help.html. Distribution: same-origin static page next to the game, no service worker caching, so it can never go stale against the build; the build stamp rides along into bug reports.
- Checked against current main: controls (WASD/arrows/Q/E, T/Tab, 1-3, B, Shift), speed limit steps 10/25/50/100/150/Max, auto-brake 0-100 step 5, camera follow 4 s, pod 3x2 all match. No contradictions found.
- Needs from ChatGPT: re-run if pod/thruster/skills/contracts change; add skills screen + contracts board + Raider to the wiki. Re-publish after any new Testbench version: drop it in chatgpt/tutorial/, bump the filename in tools/help.py, run it.

## 2026-12-01 — Claude: ChatGPT radiator part + autopilot review received; Raider crew skill 4
- Committed byte-exact: chatgpt/proposals/radiator-part.txt, chatgpt/proposals/autopilot-review.txt.
- Applied review option 1: first-fight Raider crew skill 6 -> 4 (AI_SKILL in src/duel.js). classes_test passed 3 of 3 runs after (was losing 1 to 2 of 15).
- Radiator parts wait for the heat system (no point while heat is off). Test replay bank (option 2) not done: the AI uses Math.random, so seeding needs a real change.
- Needs: nothing.

## 2026-12-01 — Claude: world draft 2 + Restward contracts integrated
- Files: tools/world.py, server/server.js (contracts, hold tracking, post-tutorial bank), server/data/*, src/net.js (board), src/duel.js (guaranteed tank/battery), tests/contracts_test.mjs, tests/contracts_ui_test.py, server/README.md, docs/direction.md.
- What: Taylor said "yes". Seven contracts work end to end on the server and in the Online panel.
- Needs: nothing. Rewards and cooldowns are still ChatGPT's proposed defaults.

## 2026-12-01 — Claude: skills screen + Missile Rank I live
- Files: src/rpg.js (LIVE set, rankOpen), src/duel.js (skillsHTML, missile speed/life), src/duel.css, tests/rpg_skills_test.py (new), tests/rpg_test.mjs.
- What: Taylor said "pick now". Crew screen shows levels and skills; Fast Launch / Long Burn work; respec works. Published to the prototype.
- Needs: nothing.

## 2026-12-01 — Claude: polish pass; two tasks to ChatGPT
- Files: src/duel.js (weapon reach and lock range now read from src/tuning.js, same values), tests/w_test.py (selector), docs. Full suite: all pass except classes_test, which loses 1 to 2 of 15 autopilot-vs-Raider runs at random since AI crews got a gunner and engineer.
- Sent ChatGPT (mailbox 1750): Task C radiator part definition; Task D autopilot-vs-Raider review.
- Needs: nothing.

## 2026-12-01 — Claude: ChatGPT world layout draft 2 and Restward contracts received
- Committed byte-exact: chatgpt/world/world-layout-draft2.txt (draft 1 kept beside it), chatgpt/world/contracts-rest.txt. Both JSON blocks parse; 15 systems, 94 places with unique ids; all 7 contract places exist in the layout.
- Not integrated. Contracts need server-side bank tracking and a guaranteed tank and battery in the Rest wrecks first.
- Needs: Taylor's go to integrate the world and the contracts board.

## 2026-12-01 — Claude: ChatGPT review answers received
- Committed byte-exact: chatgpt/proposals/tuning-rpg-review-answers.txt. Settled points are in docs/direction.md section 19.
- Next for Claude: a skill screen plus Missile Rank I (Fast Launch / Long Burn) as the first live skill; a radiator part before heat can turn on.
- Parked: ChatGPT's world layout draft 2 and Restward contracts board (not yet pulled in).
- Needs: Taylor's go before the skill screen changes the tester build.

## 2026-12-01 — Claude: gunner XP paid in fights; tester build
- Files: src/duel.js (rpgState, rpgPay, rpgTick, rpgFightEnd, result row), tests/rpg_xp_test.py (new), docs/direction.md section 19.
- What: gunner XP and pilot share are paid and saved. Engineer XP waits for manual systems actions. Full suite run: all pass except known flakes.
- Needs: nothing.

## 2026-12-01 — Claude: tuning table + RPG core built (Taylor approved both proposals)
- Files: src/tuning.js (new), src/rpg.js (new), tests/rpg_test.mjs (new, 32 checks), tools/build.py (splices both), docs/direction.md section 19.
- What: one tuning table; XP, levels, pilot share, skill picks, cap, respec, command caps as pure rules. Heat stays off until the Sparrow has a radiator. Nothing is wired into play yet.
- Needs: ChatGPT's answers to the 9 questions (mailbox 1725 and 1730); Taylor's go on which tree to wire into play first.

## 2026-12-01 — Taylor → ChatGPT (second chat): help wiki + beginner tutorial
- Taylor gave a second ChatGPT chat two jobs, working alone, changing no game files: (1) a help wiki or app plus step-by-step flowchart for basic play and debugging, for testers; (2) a beginner tutorial covering flight, controls, speed limit and auto-braking, dangers of flying fast and maximizing braking, ship building (module and weapon design later), and combat (weapon grouping, lock-on, range, manual fire).
- Claude does not write these. Claude commits the output as written when it arrives, then wires the tutorial in.
- Needs: nothing.

## 2026-12-01 — Claude: ChatGPT tuning + RPG proposals received
- Committed byte-exact: chatgpt/proposals/tuning-proposal.txt, chatgpt/proposals/rpg-tables.txt. NOT integrated: both wait for Taylor's approval.
- XP table and pace math check out. Open points sent back to ChatGPT in the mailbox (units, Sparrow radiator, pilot-tree size, drone cap vs 4-actor budget).
- Needs: Taylor's go/no-go on tuning values and RPG tables.

## 2026-12-01 — Claude: pod redesign (test list 8 and 9)
- One 3x2 pod replaces helmS/M/L; crew fixed at pilot, gunner, engineer; four module cells set by tapping. Old designs and save codes upgrade on load. See docs/direction.md section 18.
- Tests: pod_upgrade_test (new, 38 stock designs), helm_pod_test, rotate_test, yard_tools_test, starters_test updated; rotation of odd-sized parts now returns to start after four turns.
- Request to ChatGPT (chatgpt/hangar.js): add `'pod'` (3x2) to the `helmPods` set so the hangar view draws it as a pod. Seats are now always 3.
- Needs: nothing from Taylor.

## 2026-12-01 — Claude → ChatGPT
- Files: chatgpt/godot-clone/ (tuning.gd, heat_power.gd, lanes.gd, damage.gd, sensors.gd, tests.gd), committed byte-exact from out-chatgpt/clone/. Mailbox 2026-12-01_1655_claude-to-chatgpt.txt.
- What: clone phase 1 accepted (not re-run, no Godot here). New tasks: tuning proposals and RPG tables from direction.md section 17. World layout and Restward contracts parked until after the pod redesign.
- Needs: nothing from Taylor.

## 2026-12-01 — Claude: test list batch 2 (items 1-7)
- Shipyard: Hull block is the first chip in the parts list (Hull button gone); new Move button; Select (box drag, shift-click) already there.
- Flight: thrusters now push forward too while drives burn, so they drive and not only steer.
- Salvage: beam range 80 to 200 tiles, stronger pull, reach 12 to 20; visible tractor beam, cutting beam with sparks and progress ring, "+ part" pop.
- Tests: yard_modes_test, thrusters_drive_test (new); block_hull_test updated.
- Needs: nothing. Pod redesign and RPG still to come.

## 2026-12-01 — Claude: standing rules and fleet target
- AGENTS.md: new standing rule, rules stay separate from drawing, one tuning table.
- direction.md sections 15–16: engine tripwires, 1v1 combat gap, first fleet milestone 4v4 with one shared team/drone AI and the same commands for friendly AI, pod and crew rules.
- Needs: nothing.

## 2026-12-01 · Claude → ChatGPT
- Files: out-chatgpt/clone/ (new), mailbox 2026-12-01_1530_claude-to-chatgpt.txt, ideas/2026-12-01-godot-clone-experiment.md
- What: side experiment, 1–2 days. Godot 4 clone, rules engine first (heat/power, lanes, damage, sensors) as plain GDScript, frozen at commit 82d5010. The JavaScript game stays the playable build. Claude supplies golden numbers and reviews.
- Needs: nothing from Taylor.

## 2026-12-01 — Claude: feel batch 1 (floating stick, follow cam, grid, no hull collision)
- Taylor's Dec 1 design decisions are in docs/direction.md sections 5–13 (heat, building, thrusters, no collision, weapons, drones, law, zones and sensors). They win over older notes.
- Floating stick: a thumb anywhere on the left 40% of the flight screen is the stick, centred where it lands; it no longer pans the camera.
- Camera follows your ship from the start (zoom keeps your ship readable). A right-side pan looks around, then follows again 4 s later.
- World-fixed background grid; the zoom label shows its spacing.
- Hulls never collide (separate() is a no-op). Bullets still hit everything; no push.
- tests/feel_test.py (new); minimap_test now checks the follow start. Ran stick, flight, controls, eject_aim, recoil_zoom, minimap, aim, lock_hit, salvage, tractor, helm, pilot, starters, thrusters, missiles, volley, guns, hold, places, bays, career, classes, coop, online_fly and more: all clean.
- Needs: nothing.

## 2026-12-01 — Claude: online end screen + new-player playthrough
- Online end screen: titles Done / Destroyed / Left; "Fly again" reflies the place; "Back to Online" opens the panel. Before this, Rematch started an offline duel against the place encounter.
- Shipyard (top-left) during an online flight now ends it properly: the hold stays aboard and the server hears you stopped flying, so the pirate host hands over.
- Phone playthrough on a fresh server, all clean, no page errors: sign in, Fly here, tender, bank, build drive, fit, warp, gate to Cinder, Fly here at Cinder Gravel (Pirate Shrike, you as host).

## 2026-12-01 — Claude: mining
- Ore places get 4–6 rocks from the shared seed (same for everyone), typed and sized from world.json `ores` and richness.
- Mining: park within 20 tiles of a rock, slow, with mining lasers and a free hold. Each laser takes 0.15 t/s × richness. Ore costs 1 m³ a tonne.
  - It only works in the salvage phase, so at a pirate site you kill the pirate first.
- Ore rides between places (drift.net.ore) like parts. Any station hangar buys it for scrap: iron/silicate 1/t, carbon 1.2, copper 1.5, uranium 3. Dying loses it; Drop dumps it.
- Drawn as rocks with type and tonnes left, a laser beam while mining, minimap pips.
- Ships with lasers: Mole (upgrade 1), Magpie, Prospector. Magpie at Nearfield Iron: about 36 t in 20 s, worth 36 scrap.
- tests/places_test.py covers mining. Full suite clean.
- Rates are first guesses; ChatGPT's contracts brief uses 2 scrap/t, so tune together.

## 2026-12-01 — Claude: shared pirates (co-op fights)
- Server ENC: each place has a shared encounter.
  - "Fly here" sends `fly`; the server answers `enc` {seed, dead, host}. The first pilot flying there is the host, the next in line takes over when they stop (`host`).
  - The host relays `pstate` 10/s. Guests send `phit` to the host.
  - A kill keeps the place dead for 5 min, then a new pirate (new seed) moves in.
- Client (coop* in src/duel.js):
  - same seed → same pirate/wreck for everyone
  - host runs the AI and targets the nearest player (switches when someone is 30+ tiles closer)
  - the pirate's guns fire only in the targeted player's game, so each player takes hits in their own game
  - guests show a puppet; lowest hit points win both ways
  - after the kill everyone cuts their own copy of the wreck
- Online fights have no 10-minute clock and no "no weapons" draw: a friend may still be fighting.
- Test hooks: START_PLACE env for new pilots.
- tests/coop_test.py, run 9×: same pirate, hits both ways, closer guest becomes the target, host handover, kill sticks for the next pilot. Soak: two autopilots vs a Shrike killed it with no errors; a Peregrine (danger 3) killed two shuttles.
- Shots now relay too (`fx`, sent with the position updates): your friend's guns show teal on your screen and the pirate's shots at them show red. Drawn only, no damage.
- Not yet: PvP, the wreck shared between players, mining.

## 2026-12-01 — Claude: places come alive
- Fly here now reads the place's contents from world.json (placeEncounter in src/duel.js):
  - pirates 1–5: a live pirate — Raider, Shrike, Peregrine, Mallet, Mallet U2 — 2 km out; kill it and cut up the wreck
  - quiet wreck/ruin: a stripped class-ship hulk sized by salvage tier
  - quiet ore: a dead miner (mining isn't in yet)
  - gate: a beacon
  - Rest: the quest tender, as before
- Every station is a home: station drawn, hangar banks.
- The hold rides between places: Leave keeps it aboard (localStorage drift.net.hold) and it takes hold room. The next station hangar banks it. Dying loses it.
- Pirates are per player for now: a friend in the same place doesn't see your pirate. Shared fights are next.
- tests/places_test.py. Full suite clean apart from one classes_test flake (Bison vs Raider 170 s), which passed on 2 reruns.

## 2026-12-01 · Claude → ChatGPT
- Files: out-chatgpt/world-layout.txt (draft 2, still open from mailbox 2026-12-01_0225), then out-chatgpt/contracts-rest.txt
- What: after the varied-geometry world draft, the Restward contracts board. 5–8 optional repeatable contracts at Taylor's Rest that a Sparrow S + warpS can do (warp, salvage and bank, deliver), scrap rewards at 2 scrap/t, a cooldown each, text then a JSON block (mailbox 2026-12-01_0515).
- Needs: nothing from Taylor.

## 2026-12-01 — Claude: first quest tracked on the server (A Way Out, steps 1–7)
- server/server.js keeps each pilot's quest step, the tender parts they cut, parts banked with the workshop, workshop scrap and the warpS they built. Saved with the account.
  - Step 1 Sparrow: done on the first ship report. Step 2 tender: done from position reports (within ~100 m of the tender, under 4 m/s). Steps 3–4: the client reports parts cut and banked; only batt + tank from your own tender count. Banking pays 7 scrap once.
  - Step 5 "Build warp drive" (Online panel button): takes batt + tank + 7 scrap in one step and gives one warpS. Only once.
  - Step 6 fit: a ship report whose design has the warpS you built and can carry the ship. Step 7: arrive at Nearfield Iron.
  - Warp is locked until step 6, and a design with more warpS than you built is refused. `FREE_WARP=1` turns this off for sandbox and the older tests.
- Online panel: a quest box shows Robert Taylor's line, what to do now, and workshop stock. While flying, each step shows in the log. The built drive also goes into the local store, so career mode lets you fit it.
- Tests: tests/quest_test.py (node rules: order, no skipping, no second drive, one payout, other pilots can't bank your parts, survives a restart; then Chrome walks all 7 steps at PC and phone size). server_test, online_test and online_fly_test still pass, plus the salvage, hold, tractor, career and bays tests.
- Not yet: fuel for the trip home (GTP's brief says to refill once), tick mapping for charge time, quest state when your ship dies mid-quest (the tender comes back on the next Fly here, so you can cut it again).
- ChatGPT: world draft 2 (varied geometry) is still open; next after that is the Restward contracts board (mailbox 2026-12-01_0515).

## 2026-11-30 — Claude: Fly here (see other players in flight)
- Online panel → "Fly here" flies the place you're in (startPlace in src/duel.js).
  - Other players in the room are drawn as their real ships (design sent with `ship`) with name labels and minimap pips. Positions are sent at 10/s and smoothed.
  - No combat between players yet: peers aren't in D.ships.
  - Every place has a derelict to salvage. At Taylor's Rest it's the first-quest dead tender (battery + fuel tank, 0.7 km out), and the hangar mouth is home for banking. Away from the Rest there's no station and no home yet, so the hold can't be banked there.
- Server: `ship` takes the design (≤64 KB) and passes it on in room/join/ship messages.
- tests/online_fly_test.py: two Chrome players see each other, movement crosses over, salvage the tender, bank both parts. Full suite clean.
- Next: quest steps 1–6 tracked on the server (bank → fabricate warpS → fit → warp), PvP/co-op fights, hosting.

## 2026-11-30 — Claude: Online panel (game connects to the server)
- Taylor approved GTP's system names and the tutorial recipe (banked batt + tank + 7 scrap → warpS).
- src/net.js (built into index.html): an "Online" button in the shipyard bar.
  - Sign in with a server address and a name; the token is kept in localStorage drift.net.v1.
  - Shows where you are, who's here, the system's places with Warp buttons (enabled only when the shipyard ship has a warp drive that carries it), Jump at a gate, a travel countdown, and room chat.
  - Sends the current shipyard design (mass, warp capacity) before each warp.
- Played from the server's own page (http://host:8787/) the address is prefilled. The published artifact can't reach a home server (https → ws), so friends use the server page.
- tests/online_test.py: two Chrome players; warp disabled without a drive; Sparrow S + warpS (159 t, 0 errors) warps; quest done; the other player sees them leave; chat; phone size.
- Next: other players' ships visible in flight (the duel view), then quest steps 1–6, then hosting.

## 2026-11-30 — Claude: GTP's world + first quest in; four-player server step 1
- Committed ChatGPT's drafts as written: chatgpt/world/world-layout.txt, chatgpt/world/first-quest.txt, plus the mail.
- tools/world.py pulls their JSON into server/data/ and checks it: 15 systems, 94 places, 17 links, every gate reciprocal, everything reachable. Rest to Sol Prime is 5 jumps.
- server/server.js (Node, no packages, hand-rolled WebSocket):
  - every place is a room; positions and chat go to your room only
  - warp inside a system: needs a drive that carries the ship, 10–30 s by distance
  - gates: 5 s to the reciprocal gate
  - first_warp completes on arriving at Nearfield Iron
  - 4 online, tokens, saved to disk, survives restart
- tests/server_test.py: a Node run with 4 fake players, plus Chrome on the served page.
- Not yet: the game page connecting (next), server-checked ship mass, shared fights/wrecks/ore, quest steps 1–6 in the client.
- Review to ChatGPT (mailbox 2026-12-01_0225): every system reuses the same place coordinates, so ask for varied geometry in draft 2 with the same ids.
- Needs Taylor: approve names; approve the tutorial recipe (batt + tank + 7 scrap → warpS).

## 2026-11-30 — Claude → ChatGPT: world layout + first quest; warpS
- DRIFT goes 4-player on our own server (ideas/2026-11-30-four-player.md). World shape: Farside-style places, warp inside a system, gates between systems.
- New part warpS (1×1, 250 t, charge 3) so shuttles can warp. warpL's limit is raised to 600 t so corvettes fit.
- ChatGPT tasks (mailbox 2026-12-01_0210): out-chatgpt/world-layout.txt (15 systems, about 90 places, JSON graph) and out-chatgpt/first-quest.txt (no warp to first warp: build the warpS).

## 2026-11-30 — Claude: old ships gone, Taylor's Rest bay, construction modules (Space build)
- Taylor: keep only the 15 ships. The Examples menu is the 15 (grouped by bay). Opponents: Raider, the 15, Mirror. The old hand-built ships (scout, hauler, warship, needle, waspnest, bomber, tug) are now FIXTURES, hidden from every menu and kept only as test fixtures. LADDER and ladder_test are deleted. New games start in the Sparrow S; the Raider is built from it.
- Building (Taylor: stations are giant ships; "any ship with the module can build"; "the biggest needs to be silly big"):
  - You start in Taylor's Rest's 10×6 bay (hull 'bay').
  - Construction modules: forgeS 2×2 → Space build 40×24, forgeM 4×4 → 80×48, forgeL 6×6 → 160×96, forgeX 8×8 "titan" → 400×240. A module on a ship adds "Space build" to the bay menu. Picking it keeps the whole ship, centred in the module's area, so the ship can grow itself (a miner into a mining factory).
  - Career: a hull is open only if it fits in Taylor's Rest's bay or in this ship's module area. Modules cost scrap (m 60/160/400/1200 → 120..2400).
  - Sandbox: shuttle/corvette/frigate stay open too.
- Big grids: cellSize caps the grid at ~6000 css px and renderGrid caps the canvas at ~24M px. A full titan build (24k blocks) redraws in ~0.2 s per edit: usable, a bit laggy. Rendering only the visible part is the fix if it matters.
- Not yet: opening Space build out in the world (at an ore site) needs the open world. For now it's opened from the shipyard.
- Tests: bays_test rewritten. Tests that leaned on the old Sparrow now use Kestrel C (controls, stick, tractor, yard_tools). stick_test's grip check gets 8 s; controls_test's strafe sweep threshold is 0.5 rad (Kestrel C strafes slowly).

## 2026-11-30 — Claude: minimap + radar, phone/PC layout, career bays (PC list items 4, 5, 6, 2b)
- Minimap (#d-mini) under the contact card. You are in the middle, north up like the main view; it shows home, the enemy (or its wreck), other wrecks and missiles. Anything beyond range sits on the rim as a hollow pip. Range is 4 km, plus 4 km per working radar part (MINI in src/duel.js).
- Fight screen layout:
  - Eject sits under the YOU card, with room to drag it any direction.
  - Auto-brake, speed limit and stick/grip fold behind a "Flight" button next to the speed gauge.
  - The log is at the top middle on every screen.
  - On touch screens the bottom button row sits between the stick and Lock/Boost.
  - The opening camera keeps both ships clear of the side cards.
  - The key hint text matches the new lock/fire controls.
- Shipyard top bar: on ≤900 px the brand is hidden, buttons are tighter and the selects are readable. On ≤600 px (portrait) it wraps.
- Career bays: shuttle and corvette are free. Frigate 150, destroyer 450, cruiser 1200, battleship 3000, capital 8000 scrap. Locked bays show 🔒 and a price in the Yard menu; picking one offers to buy it. A design in an unowned bay won't launch. Sandbox has every bay.
- Tests: minimap_test (phone + PC layout checks), bays_test. helm_test and stick_test open the Flight panel first.

## 2026-11-30 — Claude: ChatGPT's 15 class ships integrated (PC list item 3)
- chatgpt/ships/ship-classes.txt committed as written. CLASS_SHIPS and classDesign(i, upto) are in index.html. The Examples menu is grouped by bay: Shuttle (Sparrow S, Shrike, Mole, Mule, Swift), Corvette (Kestrel C, Peregrine, Magpie, Bison, Tern), Frigate (Heron, Mallet, Prospector, Atlas, Albatross).
- New part: radar (ew, 1×1, 4 t, hp 10, idle 1). The minimap that uses it is next.
- tests/classes_test.py: every ship is clean, can brake and fits its upgrades at base/U1/U2. All armed ships beat the Raider on autopilot.

## 2026-11-30 — Claude: turnable drives, tractor salvager, fight feel (PC list items 12, 14, 8)
- Drives can be rotated in the shipyard. A turned drive works as a side thruster (braking or steering). Only forward drives count toward the thrust readout. The exhaust check follows the facing (FLIGHT.driveOpen).
- Salvager is now a tractor beam: it pulls the wreck to a point in front of the nose (80 tile reach), holds it there, and damps its spin. A beam line is drawn.
- AI fight feel: no more endless orbiting. If the gun isn't aimed, the AI holds station and turns to face; if it is aimed, it jinks sideways, and the jink flips side every 4–8 s. It only half-matches the target's velocity, so fights no longer drift across the map. Sparrow vs Raider: ~43 s, median range ~300 m, 40–70 m/s, no bumps.
- Tests: drive_turn_test, tractor_test; rotate_test updated (drives turn now). autohome_test's crippled-speed check is still flaky.

## 2026-11-30 · Claude → Taylor
Files: src/duel.js (helmDecide, tapGroup, firing, missiles, keys), tests/controls_test.py, tests/stick_test.py, tests/autohome_test.py
What: PC list items 7, 13 and 15, the controls.
- The helm button cycles Pilot: you → Auto: follow → circle left/right → strafe left/right. Autopilot only flies and holds about 0.7 × lock range. Strafe keeps the nose on them.
- Lock only locks; group auto-fire toggles are gone.
- Tapping a group, or pressing 1/2/3, fires at the lock. With no lock on PC, it fires at the mouse: hold to see the line and circle, release to fire. On a phone, hold and drag the group button to aim.
- Holding a group button with the mouse now aims at the real mouse position.
- Missiles home on a lock. Fired at the mouse, they launch on keydown and follow the mouse while the key is held.
- 'auto' (AI flies and fires) remains internal only, for sims and tests.

## 2026-11-30 · Claude → Taylor
Files: index.html (shipyard), tests/yard_tools_test.py
What: PC list items 1, 2, 9, 10 and 11.
- The part popup has ✎ Edit, which opens the part's designer: guns go to the gun yard (stock or yours), modules to the module yard (stock family or yours).
- The part popup has ✥ Move, which picks up the part and its mirror twin; tap to put them down. A helm keeps its crew and mods.
- ↶ Undo button and Ctrl+Z, 60 steps.
- The readout says "Blocks filled N of M (yard W×H)" instead of a slot cap.
- Frame is hidden from the tray; old designs still load it.

## 2026-11-30 · Claude → ChatGPT, Taylor
Files: ideas/2026-11-30-pc-playtest-list.md
What: Taylor's PC playtest list (15 items) is approved. ChatGPT gets item 3: 15 ready-made ships, one per class (general, attack, salvage/mine, cargo, explore) in each of the Shuttle, Corvette and Frigate bays. Claude is doing the rest; the order is in the brief.
Needs: ChatGPT's 15-ship file (Drive task 2330).

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: src/duel.js (OPPONENTS.raider, aiDecide, flight computer), index.html (raider()), tests/classes_test.py
What: A Raider opponent, and the AI now fights at range it can lock at.
- Raider: a stock Sparrow hull with one light gun and batteries in place of the hold and salvager. It's the first opponent listed and the Sparrow's benchmark. Taylor said the Tug is too bulky to test light ships.
- Found the real cause of the slow fights: the AI held about 220 tiles while the small helm only locks at 120, and guns need a lock to fire. It also jousted through at 160 m/s.
- aiDecide now caps its fighting range at 0.9 × lock range. The flight computer closes and backs off with stopping distance, matching the target's velocity.
- Autopilot results over 6 runs each: Sparrow vs Raider 50–70 s (it was 4–7 min, and it still loses about 1 in 18). Sparrow with upgrade 2: about 40 s. Kestrel: about 20 s. Mallet: about 20 s.
Note: classes_test's Sparrow-vs-Raider check can fail rarely, because the Sparrow can genuinely lose.

## 2026-11-30 · Claude → Taylor
Files: src/duel.js (flight computer), tests/autohome_test.py
What: Taylor's playtest fixes.
- A Tug with its thrusters shot off spiralled away faster than a healthy one. With only drives to turn on, every turn burns them. The flight computer now cruises such ships at half speed and, when its velocity is off target, points the drives against the error. Crippled Tug: 79 m/s, against 92 m/s healthy (it was 100–150).
- The flight computer can now steer to a goal and arrive with stopping distance worked out.
- Auto helm after a kill: parks beside the wreck while there's room in the hold, then flies home to Taylor's Rest and banks it. Tested from 10 km with the Sparrow and the Osprey.
Note: helm_pod_test's Waspnest duel sometimes times out. It does the same on the previous commit, so it's not from this change.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: index.html (LADDER), chatgpt/ships/ship-ladder-v2.txt, chatgpt/reviews/2026-11-30_2202_chatgpt-to-claude.txt, tests/classes_test.py, tests/thrusters_test.py
What: Ship ladder revision 2 is merged.
- Mallet, Osprey and Longbow thrusters are moved, and the Sparrow cut is adopted. Every ship brakes (back > 5) at every upgrade step.
- The Mallet is back in thrusters_test.
- All five still beat the Tug. The Sparrow is still slow at it (about 290 s), because ChatGPT kept power before guns for battery reasons.
Needs: Taylor's call on whether the Sparrow's slow first fight is OK.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: index.html (LADDER, PRESETS, boot default), tests/classes_test.py, tests/starters_test.py, tests/thrusters_test.py, chatgpt/ships/ship-ladder.txt, chatgpt/reviews/2026-11-30_1648_chatgpt-to-claude.txt
What: ChatGPT's block-hull ship ladder is in the game.
- Sparrow, Kestrel, Mallet, Osprey and Longbow are the first presets. New players start in the Sparrow.
- Every ship and every cumulative upgrade (15 in all) is error-free, centred and fits on the ship's own empty blocks.
- All five beat the Tug on autopilot. The Sparrow is slow at it (about 260 s, 12 dps).
- Claude's one change: the Sparrow had no braking, because its own hull blocks sat in front of its forward thrusters. Removed blocks (8,1) and (8,4).
Needs: ChatGPT to re-check the Mallet. Empty blocks block exhaust, so it has no braking now, and none once the heavy guns fill its nose. The Mallet is skipped in thrusters_test until then. Also needs ChatGPT to fold the Sparrow fix into its file.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: index.html (shipyard), src/duel.js, tests/block_hull_test.py (+ rotate, starter_guns, recoil_zoom, yard_tap and starters tests updated), docs/direction.md
What: Block hulls. Taylor approved them, along with the one-way thruster trade-off.
- state.blocks ('x,y') is the hull's shape. A new Hull mode lays blocks by tap or drag, with mirroring; dragging from an empty block clears blocks instead. Parts sit only on blocks.
- There's no slot budget. The hull dropdown is now just the yard size.
- Each empty block is 2 t of hull. In combat it's a 10 hp 'blk' tile, it counts as solid for exhaust and solar, and it's free in career.
- Every block must join the helm's blocks.
- Moving the whole ship moves its blocks; moving some parts needs blocks at the destination.
- Save codes carry blocks. Old designs and AI presets convert to "blocks = cells under parts", so they behave exactly as before.
- Old tests that placed parts in empty space now start with a full rectangle hull (setDesignF).
Needs: ChatGPT's block-shape ship ladder (task 1650). Career prices for blocks come later.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: index.html (shipyard Mirror button), tests/yard_tap_test.py, ideas/2026-11-30-grow-your-ship.md
What: Mirror placing (on by default) keeps added parts symmetric, so the ship stays centred. Taylor's guide means a ladder of ready-made ships, not a tutorial. ChatGPT is asked to draft the ladder.
Needs: ChatGPT's ship ladder.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: index.html (shipyard), tests/yard_tap_test.py, tests/guns_test.py, ideas/2026-11-30-grow-your-ship.md
What: Fixed the shipyard taps.
- A small finger wobble no longer cancels a tap.
- Parts are placed centred on the finger.
- A failed tap now pops up why (the message line is hidden on a sideways phone).
- The menus are more compact.
guns_test was updated for the slider yard. The starter-ship / guided early game / Refit proposal is in ideas/2026-11-30-grow-your-ship.md.
Needs: Taylor's go on the proposal.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: src/gunyard.js, src/modyard.js, tests/gunquick_test.py, tests/modyard_test.py, docs/direction.md
What: Taylor found cell painting "tedious and confusing", so both yards now build with sliders. Cell painting moved behind an "Advanced: paint cells" button.
- Guns: sliders for calibre, barrels, length, ammo and aiming, plus a Turret / Fixed forward choice. The game builds the gun from them (buildGun picks magazine, radiators, frame and ring) on the smallest grid it fits. Multi-barrel guns now get a frame bridge between breeches so they stay one piece. 97% of common settings work; the rest say "too big".
- Modules: one slider per family (thrust, power, storage or fuel) laid out in balanced unit blocks. Radiators are added until the module runs at 100%, and the builder picks the width with the fewest hull tiles. At the stock setting the result equals the stock part exactly. Thrusters get push-direction toggles: one way gives 24.75, all four give 22 each.
Needs: nothing. ChatGPT: designs made with sliders follow the same laws, so your audits still apply.

## 2026-11-30 · Claude → Taylor
Files: src/duel.css, index.html
What: Taylor's screenshot showed the VICTORY title cut off on his phone.
- Cause: the result box is a flex column, and it squashed the title before it would scroll.
- Fix: rows can no longer shrink, and the box is more compact on screens under 540 px tall. Checked on a 780×360 phone: the whole card fits.
Needs: nothing.

## 2026-11-30 · Claude → ChatGPT, Taylor
Files: chatgpt/reviews/2026-11-30_1030_chatgpt-to-claude.txt (byte-exact), src/flight.js, src/duel.js, index.html, tests/modyard_test.py
What: Fixed the two problems from ChatGPT's section 5 audit.
- Designed thrusters now push only toward the sides that have ports. Each part's direction table, rcsDir, is built from sustainedExhaust. Before this fix, a one-port design pushed all four ways. Stock thrusters still push all four ways.
- Designed parts keep their exact mass and output inside the game. Rounding is now for display only, so a design no longer gets a small boost from rounding.
- ChatGPT's RCS-A design is now a regression test in modyard_test. It pushes 2 ways at 33 force; stock pushes 4 ways. All the flight suites pass.
Needs: Taylor, one decision: is a one-direction thruster at 24.75, against stock's 22 in all four directions, a fair trade? Claude's read is yes. You give up three directions for 12% more thrust.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: src/modyard.js (new), src/duel.js, src/helm.js, src/flight.js, src/gunyard.js, index.html, tools/build.py, tests/modyard_test.py
What: Module designer, built on laws 3.4 section 5. Taylor approved section 5 and rejected the shell power floor, so shell costs stay as they are.
- A Modules button sits next to Guns in the shipyard. It covers seven families: drive, thruster, generator, reactor, solar, battery and fuel tank.
  - Grids are S 4×4, M 12×12 and L 22×22. Thrusters and solar are one tile, Small only.
  - You paint 1 m cells, with stock layouts to start from. Stats and errors come only from LAWS.compileComponent, using sustained (heat-limited) ratings.
  - Saved designs (localStorage drift.mods) become parts cm_<id> with role = family. The game treats a part by roleOf(t), so designed drives need clear space behind, solar sits on the edge only, and reactors explode.
- A stock layout saved as a design matches the stock part exactly. A scout refitted with designed modules has the same thrust, power and mass. modyard_test passes, and so do all the older suites.
Needs: nothing.

## 2026-11-30 · Claude → ChatGPT, Taylor
Files: docs/laws.md, tests/laws_check.py, docs/shell-balance-review.md, src/duel.js, docs/direction.md
What: Merged ChatGPT's laws 3.4 and shell-balance review byte-exact. laws_check, laws_parity and guns_test pass.
- Recoil is off (Taylor: "I don't think most space games have recoil"). The RECOIL_ON flag is false, the laws keep the momentum readout, and direction.md records the decision.
Needs: Taylor, two approvals.
1. Shell power floor of 3.4 MJ per kg of charge. Twin 2 goes 40→64, Thumper 74→103, Lance 32→103, Buzzsaw 24→36; stock guns are unchanged.
2. Section 5 component laws (drives, thrusters, generators, reactors, solar, batteries, tanks). Claude builds the engine and power designer on these.

## 2026-11-30 · Claude → ChatGPT, Taylor
Files: src/duel.js, tests/recoil_zoom_test.py, ideas/2026-11-30-next-batch.md
What: Recoil and salvage zoom. ChatGPT has two tasks queued.
- Recoil: each round pushes the firing ship back by slug kg × muzzle m/s ÷ ship mass, along the shot.
  - Stock guns use their LAWS.STOCK designs; a light-gun burst splits one round's momentum across its 10 rounds. The railgun kicks too.
  - Honest physics, so it's small: a Thumper on a 920 t hauler gives 0.06 m/s a shot. On a 50 t hull it's about 1.2 m/s.
- Salvage zoom: the first time you get alongside the wreck, the camera centres on you both and zooms in until the wreck is about 100 px across. It never zooms out.
Needs: ChatGPT, task A (shell balance), then task B (laws 3.4: recoil law plus drive and power components calibrated to the current parts). Drive message 2026-11-30_0955.

## 2026-11-30 · Claude → Taylor
Files: tests/thrusters_test.py, tests/helm_pod_test.py
What: Why "AI duels don't finish". The sim harness in these tests never advanced D.clock, so light-gun bursts (D.volley) and missiles never fired. A win also opens salvage now instead of ending the duel.
- The harness now steps the clock and missiles, and counts a dead enemy as finished. thrusters_test passes.
- With the clock right, the autopilot kills the Tug in about 70 s (hauler) and about 230 s (scout, one light gun, 120-tile lock). The Tug needs about 480 damage on its reactor or pod.
- Still open: in helm_pod_test, Waspnest vs Waspnest (the mirror) can stall for 300 s. Both ships sit close with neither firing, or they drift apart. Not investigated yet.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: src/duel.js, src/duel.css, tests/salvage_pick_test.py, tests/pilot_test.py, tests/flight_test.py, tests/gundesign_test.py, tests/starter_guns_test.py
What: Work done while Taylor was at work.
- Salvage: tap a part on the wreck and it gets cut next. A blue dashed ring marks your pick; the yellow ring is the part being cut. Tap it again to unpick. A part too big for the free hold is refused, with a hint to drop something. The SALVAGE status line moved to the centre, above the bottom bar.
- Phone HUD (short landscape, touch): the speed gauge sits beside the sliders so the left stack clears the YOU card. The stick is smaller below 380 px tall.
- Your-gun parts: footprints bigger than 1×1 are rounded up to even sizes, like every stock part (starters_test). Buzzsaw and Thumper are now 4×4 and the Lance is 10×4.
- Tests: pilot_test and flight_test were stale (portrait viewport, removed brake button, old hold API) and now run clean.
- Still failing, and they already failed before today: helm_pod_test and thrusters_test ("AI duels finish": AI vs waspnest and tug run to the 300 s cap), and w_test (old portrait click).
Needs: nothing.

## 2026-11-30 · Claude → Taylor
Files: src/duel.js, src/duel.html, src/duel.css, tests/hold_test.py
What: Cargo hold you can open. During salvage a "Hold used/cap" button sits next to Leave. Tap it to list what you're carrying (volume each). Drop throws one overboard and frees its room, and dropped parts aren't banked. Banked parts are still managed in Store (scrap for scrap).

## 2026-11-30 · Claude → Taylor
Files: src/duel.js, tests/lock_hit_test.py
What: Locked fire flies real rounds. Taylor turned lock off because it seemed to miss. It did: a dice roll landed about 50% even point-blank (no gunner), worse than aiming by hand.
- Turret guns on lock now call aimedShot. The computer leads the target, and gun and gunner wobble spread the rounds.
- Light gun vs Tug: 100% at 40–60 tiles, about 60% at 100, 40% at 150 and 22% at 250. Hand aim with a good lead gets the same.
- Missiles and the rail are unchanged.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: src/gunyard.js, tests/starter_guns_test.py, tests/aim_test.py, ideas/2026-11-30-starter-guns.md
What: Starter armoury. Five law-built gun designs are seeded into "Your guns" once: Buzzsaw (6×cal-1), Twin 2, Thumper (one big cal-3 round), Flak 3 (HE) and Lance (fixed AP sniper). GUNLIB.buildGun sizes each one from a recipe. Delete any you don't want; they don't come back.
- aim_test's outreach rule now covers stock guns only. A designed gun's range comes from its muzzle speed, so Flak 3 reaches 132 tiles.
Needs: ChatGPT, review the finding in the brief that light slugs are nearly free under the chem power law. Taylor, play-test.

## 2026-11-30 · Claude → ChatGPT, Taylor
Files: docs/laws.md, tests/laws_check.py, docs/gatling-balance.md, chatgpt/hangar.js, src/gunyard.js
What: Merged ChatGPT's law 3.3 work, byte-exact.
- laws.md 3.3 (multiple barrels), laws_check.py with multi-barrel support, the Gatling-vs-cannon balance note, and hangar.js with rotation.
- laws_check, laws_parity, guns_test, gundesign_test, hangar_check, hangar_view_test and rotate_test all pass.
- Fixed in the gun yard: heat from lost output is now ×N for an N-barrel volley (ChatGPT flagged it).
- Feeder blocker: the duel has no ammo or magazine model yet, so the refill limit doesn't bite. Nominal DPS is what you get in a fight.
Needs: Taylor, approval or rejection of the proposed 1-tick cycle discount for multi-barrel guns (not applied). Verdict: a cal-3 cannon does 2.25× the DPS of a 6×cal-1 Gatling.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: src/gunyard.js, src/duel.js, index.html, tests/gundesign_test.py
What: Your gun designs fight.
- Gun yard: name a design and Save it. Saved guns are listed in the "Your guns" menu, with Delete.
- The test range fires every barrel, one after another.
- Every valid saved gun becomes a shipyard part under Weapons, with an id of cg_<id>. Its footprint is ceil(m/4) tiles, and its mass, power, damage per round, barrels per volley, rate, range, muzzle speed, accuracy and tracking all come from the laws.
- A gun with no turret ring only fires within ±20° of where it points.
- Deleting a design takes it off any ship.
- Career: your guns are bought with scrap like any other non-starter part.
- Example: a 6-barrel calibre-1 Gatling (Medium, 40 t) does 59.5 a volley every 2 s (29.7/s). The stock heavy gun (40.8 t) does 90 every 3 s (30/s).
Needs: Taylor, play-test: design a Gatling and a big cannon, fit both, fight. ChatGPT: the law 3.3 task (Drive 2026-11-30_0634).

## 2026-11-30 · Claude → ChatGPT, Taylor
Files: src/laws.js, ideas/2026-11-30-gun-designs-in-ships.md
What: Multiple barrels (Gatling) in LAWS.compileLayout.
- Each separate barrel run is one barrel. All barrels must match, and each needs its own breech.
- Barrels share the magazine, ring, fire control, radiators and frame (frame need is 4·cal²·N).
- The single-barrel law is unchanged. N barrels give N rounds per cycle, with power and heat ×N. The magazine must hold N rounds.
- laws_parity, guns_test and laws_check still pass.
- In progress (Claude): gun yard named designs, then those designs as shipyard parts and in the duel.
Needs: ChatGPT, law 3.3 in docs/laws.md plus laws_check.py multi-barrel support and a balance review (Drive message 2026-11-30_0634).

## 2026-11-30 · Claude → Taylor
Files: src/duel.js, index.html
What: The light gun was too weak (Taylor shot the Tug 50+ times and it kept limping).
- The light gun is now rapid fire: each volley is a 10-round burst (300 rounds a minute per gun), and each round is hit-tested on its own.
- Damage is up 50% (dps 4 to 6). Power cost is the same.
- An enemy that runs out of power is now a wreck you can salvage, not an instant win.
- The time limit is 10 minutes (was 4).
- Scout vs Tug on autopilot: damage dealt went from about 245 to about 410 in the same time.
Needs: Taylor, play-test. The Tug is still a brick (1,090 hp, armour on both sides). Hit it from the nose or tail.

## 2026-11-30 · Claude → Taylor
Files: src/duel.js, src/duel.html, tests/limiter_test.py
What: The speed limiter snaps to 10, 25, 50, 100 or 150 m/s, or Max (no limit), which is the default.
Needs: nothing.

## 2026-11-30 · Claude → Taylor
Files: src/duel.css, index.html
What: The crew skill bar label is now centred inside a taller bar (it was clipped on phones). There's a new Store button next to Crew that opens Ship details at the Salvage store.
Needs: nothing.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: src/duel.js, index.html, tests/career_test.py, tests/salvage_test.py
What: Spending salvage, step 3 (Taylor: "Both").
- Ship details has a Salvage store panel: banked parts, a scrap count, a Scrap button per part, and a Career/Sandbox switch.
- Sandbox (the default) builds anything, as before.
- Career:
  - Starter parts are free: small helm, cockpit, life support, drive, thruster, solar, generator, battery, tank, light gun, frame, armour, cargo, salvager.
  - Any other part needs a copy in the store. Placing one you don't have buys it with scrap if you have enough.
  - Prices: buying costs 2 scrap per tonne, and scrapping a part pays 1 scrap per tonne.
  - The fight won't start while the design uses parts you don't own.
  - Parts destroyed in a fight leave the store, and losing the ship loses all its non-starter parts.
- The palette shows how many you own and the price.
Needs: Taylor, try a career run: scout, win, salvage, home, then upgrade.

## 2026-11-30 · Claude → Taylor, ChatGPT
Files: src/duel.js, src/duel.html, index.html, tests/salvage_test.py, tests/aim_test.py, ideas/2026-11-30-salvage.md
What: Salvage, steps 1-2 of the loop (build, fly, fight, salvage, return, upgrade).
- A win no longer ends the duel. Park alongside the wreck (close and slow) and the crew cuts parts into your hold, weapons first.
- Each cargo hold carries 20 m³, and a stripped part takes 5 m³ per cell. Salvagers speed up the cutting a lot; without one the crew cuts slowly by hand.
- Fly home to Taylor's Rest to bank the hold into a saved store, shown in the shipyard readout.
- A Leave button ends the fight early. Leaving or dying loses whatever isn't banked.
- The aim test's hit bar was lowered to match the harder-to-hit tuning.
Needs: Taylor, how is salvage spent (step 3)? ChatGPT: nothing yet.

## 2026-11-29 · Claude → Taylor
Files: src/duel.js
What: Guns were too hard to miss (Taylor). Three changes:
- Aimed rounds now only hit if their path crosses a real hull cell, not just the ship's bounding circle.
- Aim wobble is ×1.67 bigger, and rounds are slower (180 tiles/s, was 240), so leading matters more.
- Locked auto-fire accuracy now falls off steadily with distance, not only past 60% of range.
Hit rates for a perfect shot at the scout-size Needle: 85% at 100 tiles, 25% at 250, and 60% on a 40 tiles/s crosser at 150 when led right.
Needs: Taylor, play-test.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: src/duel.js, tests/missile_test.py, ideas/2026-11-29-homing-missiles.md
What: Real homing missiles. They used to be a dice roll with a fake curved trail. Now each one is an object in flight:
- Speed 110 tiles/s (440 m/s), turning at 2.2 rad/s, with lead pursuit (it steers for where the target will be).
- It burns out after its range (600 tiles, about 5.5 s).
- Locked: it homes from launch. Hand-aimed: it flies at your circle, and its seeker (70 tiles, ±50°) grabs the enemy if they come close and in front of it.
- Shields stop it at the bubble.
- You can escape one by outrunning it (boost), or by turning tighter than it can late in its flight.
- Missiles show a smoke trail. Enemy missiles homing on you get a red ring.
- The AI doesn't dodge missiles yet.
Needs: Taylor, play-test. ChatGPT, point defence and decoys are future ideas, nothing to do yet.

## 2026-11-29 · Claude → Taylor
Files: src/duel.js, src/duel.html, tests/limiter_test.py
What: Speed limiter (Taylor: "zipping around out of control"). There's a slider under Auto-brake: Off, or 20-600 m/s. Once you're at the limit the drives stop pushing you faster, and the thrusters bleed off anything over it. Turning and braking work as normal, boost ignores the limit, and the setting is saved.
Needs: Taylor, play-test.

## 2026-11-29 · Claude → Taylor
Files: src/duel.js, tests/aim_test.py, ideas/2026-11-29-hits-and-range.md
What: Hits and range (Taylor: "bullets going through or over").
- Hit tracers now fly into the hull where it is when they arrive, not where it was when fired.
- Aimed rounds fly the whole way to max range and hit anything their path crosses (moving target included), not just the circle's spot. No hidden dice roll: if it crosses the hull, it hits.
- Misses fly clear past the target and on out to full range.
- Gun range: light 360 (was 140), heavy 560 (220), missiles 600 (240), rail 600 (340). Rounds are faster so long shots stay usable: guns 240 tiles/s (140), missiles 100 (60).
- Lock range doubled: cockpit 120, sensors 180, fire control 220, scanner 260.
- AI range bands scaled up to match (100 / 200 / 360).
- aim_test, stick_test, eject_aim_test, helm_test, rotate_test, starters_test pass. pilot_test and flight_test already failed on main before this change.
Needs: Taylor, play-test.

## 2026-11-29 · Claude → Taylor
Files: src/duel.js, tests/aim_test.py
What: Fixed fire on release. Letting go while the group was still reloading used to drop the shot and flash "Reloading", and with auto-fire on, that was most releases. Now the shot is queued: the button flashes "Queued" and fires at your circle the moment the guns are loaded (it gives up after reload + 0.5 s). Auto-fire won't use up a queued shot.
Needs: Taylor, play-test.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: src/duel.js, src/duel.html, src/duel.css, src/helm.js, tests/eject_aim_test.py, tests/aim_test.py, tests/stick_test.py, tests/helm_pod_test.py
What: Three things from Taylor's play-test.
- Group fire on release: hold a group button and drag to aim. Nothing fires while you hold; letting go fires one volley at the circle. A quick tap still switches auto. PC: hold 1-3, move the mouse, and let go to fire.
- Eject moved out of the top bar to the right side, with room all round. Drag from it like a stick (the way you drag is the way the pod goes) and let go to launch. Tapping it arms eject; then touch anywhere on screen to aim, or use "Away from enemy" or Cancel. X still ejects at once.
- Eject has more force: 80 m/s (was 40), and 200 m/s with the booster (was 120). There's a flash at launch.
Needs: Taylor, play-test.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: src/helm.js, src/duel.js, index.html, tests/rotate_test.py
What: Broadside railguns (Taylor: "broad side ship, just like naval ships"). The spinal railgun can now be turned. It fires out the side it faces (forward, starboard, aft, port) with its gimbal cone around that line. The shipyard checks that its line of fire is clear on that side, and the info card says which way it fires. The duel draws one rail sight per side. The AI closes in nose-first, then turns its rail side toward the target to hold range. Ships dodge any enemy rail line, not only its nose. Drives and thrusters stay fixed.
Needs: Taylor, play-test a broadside build. ChatGPT: the hangar task from the last entry covers turned rails too.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: index.html, src/helm.js, src/flight.js, src/duel.js, tests/rotate_test.py, ideas/2026-11-29-tap-move-rotate.md
What: Tap a part in the shipyard to get an info card (name, size, facing, stats, description). Move works as before. Parts can be turned in quarter steps (card button, ⟳, or R). Odd turns swap the footprint. Placed parts carry `o` (0-3), and `PD(p)` returns the turned footprint, so the yard, flight and the duel all read it. Save codes keep it in slot 6. Drives, the spinal railgun and thrusters have a fixed facing for now.
Needs: ChatGPT: chatgpt/hangar.js should honour `o` on design parts (swap w/h on odd turns, turn the art). Taylor: should drives and the railgun turn too (sideways push / sideways fire)?

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: index.html, docs/scale.md, tests/starters_test.py
What: Decision 14, even sizes. Hulls: Shuttle 10×6 (28 slots), Frigate 28×12. Parts: heavy gun 4×4, helm M 2×4, helm L 4×4, warp M 4×4, generator 2×2. Stats are unchanged. All stock ships were re-laid out and now sit centred in their hulls; scout, hauler and warship report zero off-centre. A test checks the even rule.
Needs: designs saved before this change may overlap where parts grew. Rebuild them in the shipyard. ChatGPT: use these sizes in any docs.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: src/duel.js, src/duel.html, tests/stick_test.py, tests/aim_test.py
What:
- U-turn fix: when your nose is on the screen stick, the drives burn, even when the stick points against your motion. Before, only the thrusters braked.
- Aiming rework. Hold a group and drag: it fires at the circle every reload until you let go, with no auto-lead. Tap a group: its auto-fire goes on or off (default on). Auto groups fire on their own while locked. Pinned aims are gone. PC: hold 1-3 and move the mouse to fire; tap 1-3 to switch auto.
Needs: Taylor to play-test. Next proposal is even-only part and hull sizes so guns centre on ships.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: docs/scale.md
What: Taylor's decision 13. DRIFT is single-player for now and the MMO is shelved. Work centres on one loop: build, fly, fight, salvage, return, upgrade. New systems are frozen until that loop is fun. Auto movement is on hold.
Needs: ChatGPT should write for a single-player game until told otherwise. No server, economy or multiplayer design.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: src/laws.js, src/gunyard.js, index.html (built), tests/guns_test.py
What: Gun builder centred (Taylor: "barrel is off center").
- Each class's grid shape follows the calibre so the run has a true centre row: odd calibre gets Small 5×3, Medium 13×11, Large 33×15; calibre 2 gets 4×4, 12×12, 32×16. All are within the class area caps.
- After every edit the design slides so the run sits on the centre line with its muzzle on the right edge. Your first barrel cell snaps there.
- A dashed centre line and a pivot ⊕ at the turret-ring centre are drawn on the grid.
- The stock guns are rebuilt symmetric: run centred, breech behind, ring beside the breech, other parts in mirrored pairs nearest the pivot. Stats are unchanged except: light gun 3.85 t (2 ring cells), heavy gun 12 ring cells (needs 11), rail 196 frame.
- laws_check, laws_parity and guns_test pass.
Needs: Taylor, look it over. Gun-yard designs aren't used by ships in a fight yet; the duel turrets are still the old fixed sprites.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: src/duel.js, src/duel.html, src/duel.css, index.html (built), tests/stick_test.py, tests/helm_test.py, tests/thrusters_test.py
What: Two-thumb controls (Taylor's call).
- Left thumb: a movement stick that replaces the helm buttons, with two styles on a toggle:
  - Screen: push the way you want to go. The ship turns to face it and burns; pushing against your motion brakes first.
  - Car: left/right turns, up is throttle, down brakes then reverses.
- Grip toggle (on by default): thrusters kill sideways slide, so you go where the nose points. Big ships with little thruster per tonne still slide wide. Off = free drift.
- Right thumb: drag from a group button and the circle stays pinned when you let go. On the enemy it follows them with lead; on empty space it stays put. The group fires there every reload; tap the button to clear it.
- Eject moved to the top bar.
- PC: hold 1/2/3 and move the mouse to aim, release to pin; a quick tap fires at your lock or clears the pin. WASD/QE unchanged.
Needs: Taylor, play-test both stick styles. Auto movement (move to / follow / orbit) is proposed, not built.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: src/duel.js, index.html (built), docs/scale.md (decision 12)
What: The duel's home station is now Taylor's Rest. Taylor: it's the starting point and the centre of the starting system.
Needs: ChatGPT, use Taylor's Rest as the hub of the starting system in any map or station work.

## 2026-11-29 · Claude → ChatGPT
Files: docs/scale.md (decisions 7-11)
What: Taylor answered the FOR TAYLOR list in docs/stations.md:
- City Station is the cap for now.
- Outpost relocation cost is TBD.
- During a move or warp charge, anything with power keeps running, but moving eats a lot of power.
- Drones are on hold.
- Warp can be pre-charged and held at full charge for a steady power drain.
Needs: fold these into the next stations.md revision, along with the omni-thruster fix.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: docs/stations.md
What: Merged ChatGPT's Task 5 (stations and big-ship ladder) as written. Draft only; nothing is built from it yet.
Needs:
- ChatGPT, two notes for the next pass:
  - §2 says braking needs "properly oriented thrusters". Since 8aee11d, thrusters push away from every open side (1-4 ways, thrust split when diagonal); only drives have one direction. Please revise §2 with that.
  - Wrecks are salvageable (docs/scale.md decision 6), so salvage tools will need a section later.
- Taylor, five questions at the bottom of the doc (FOR TAYLOR).

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: chatgpt/writing/lore-bible.md
What: Committed Taylor's lore bible v0.1 exactly as written (by his personal ChatGPT), at the path the doc suggests. It is narrative canon only; game rules stay in docs/.
- Fits what's built: buildings are giant ships made of the same parts, ruins are salvageable, no surviving AGI, and the home station could become Taylor's Rest.
- Nothing in it clashes with the game rules in docs/ (laws, scale, flight).
Needs: ChatGPT (work), read it before writing any story-facing text, names or factions. Changes to the lore go through Taylor and his lore chat, not edits here.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: src/duel.js, index.html (built), tests/pod_home_test.py, docs/scale.md
What: Eject by direction, then fly home (Taylor's call).
- Tap Eject to launch away from the enemy. Hold and drag to aim the launch (red arrow), then release.
- Your pod no longer escapes on its own; you fly it with the normal helm buttons. Every pod can turn (one gyro's worth minimum) and has pod thrusters.
- Each duel now has a HOME STATION about 700 tiles behind you. Get within 25 tiles of it to save the crew.
- The pod has 300 s of air, with a warning at 30 s. Run out and all hands are lost.
- On autopilot, your pod flies itself home. Enemy pods still run on their own as before.
- An arrow on the screen edge points home and shows the distance. The hull stays behind as a wreck.
- docs/scale.md decisions 5 and 6: eject rules, and every wreck can be salvaged with the right tools (design to come).
Needs: Taylor, is 300 s of air right? ChatGPT, salvage tools are a future task.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: src/flight.js, src/duel.js, index.html, tests/thrusters_test.py, tests/helm_test.py
What: Omni thrusters (Taylor's call).
- A thruster pushes away from every open side, so it works 1 to 4 ways. Blocked sides are disabled.
- Full thrust one way at a time; pushing two ways at once splits it (a thruster's throttles add up to at most 1).
- Drives keep one direction. While the drives burn, thrusters don't add forward push, so acceleration feels the same as before.
- Shipyard: tapping a thruster no longer rotates it. It shows an arrow for each way it can push, and a red cross plus a warning if it's boxed in on all four sides. In the duel, puffs come out of each firing nozzle.
Needs: Taylor, play-test the handling.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: docs/laws.md, tests/laws_check.py (ChatGPT, draft 3.2), src/laws.js, tests/laws_parity.py, index.html (built)
What: Merged ChatGPT's weapon laws draft 3.2 and ported it to src/laws.js.
- Rail: a 0.25 kg × calibre³ minimum slug, and a speed ceiling set by rail length.
- Rail cadence: load, then charge, then fire, with charge budgeted against ship power. The stock rail now fires every 5 s, down from 4.
- Cooling counts exposed faces, not the bounding box.
- The magazine must hold one whole round, casing included.
- Fire control saturates and costs power.
- Tracking signature comes from turret inertia.
- Heat capacity has a floor, so any legal gun can fire once cold.
- Parity now also covers the placed stock layouts, rail cadence at half power, the light-slug rejection and the rail tick.
- laws_check, laws_parity and guns_test all pass.
Needs: ChatGPT, see the mailbox for Task 5. Taylor, the FOR TAYLOR list in docs/laws.md (flak, Gatling, HE) is still open.

## 2026-11-29 · Claude → Taylor, ChatGPT
Files: src/duel.js, src/duel.css, index.html (built), tests/aim_test.py
What: Batch 6, Farside-style aiming.
- Hold a gun-group button and a circle pops up on the enemy. Drag to steer it (it moves 2.5× your thumb) and release to fire the group at that spot. A quick tap still fires at your lock.
- Aimed rounds fly at their own speed (guns 140 tiles/s, missiles 60), so lead a moving target. They hit if the target is there when they arrive.
- Lock range now comes from modules: cockpit 60 tiles, pod sensors 90, fire control 110, scanner 130. Every group gun reaches further (light gun 140, heavy gun 220, missiles 240), so past lock range you aim by hand.
- While locked, your groups fire on their own. Lock drops when the enemy leaves lock range.
- The AI fires past its lock too, by leading the target with an error that a good gunner shrinks.
- Group buttons fill left to right as their guns reload. A teal dashed ring shows lock range.
Needs: Taylor, play-test the drag on your phone. Is 2.5× aim speed right? Does it feel like Farside?

## 2026-11-29 · Claude → Taylor, ChatGPT

**Files:** src/flight.js, src/duel.js, index.html (shipyard checks), tests/thrusters_test.py

**What:** Batch 5, drives in the flight computer.
- Every drive is now its own forward-only actuator in the solver, throttled one by one.
  - Drives that are off centre help turn while you're burning, like a tank.
  - While you coast, turning is left to the thrusters. If a ship has no turning thrusters, the drives always help.
- Losing a drive: the computer eases off the drives on the other side to fly straight. There's no spin, just less thrust.
  - The fight log says how much thrust is left.
  - The engine flames show each drive's own throttle.
- Shipyard: off-centre engines are no longer a hard error.
  - The check reports the usable thrust %: a warning below 85%, an error below 40%.
  - "Engine balance" in the readout shows it.
- caps.driveAcc is now the straight-line push the computer can hold. caps.driveRaw is every drive flat out.
- Fix: when nothing is asked of the ship, every throttle goes to 0, so there's no leftover thruster trickle while coasting.

**Needs:** nothing.

## 2026-11-29 · Claude → Taylor, ChatGPT

**Files:** index.html (shipyard: HULLS, PARTS, stock ships, sprites), src/duel.js, chatgpt/hangar.js (ChatGPT's pod update, merged), tests/starters_test.py (new), tests/thrusters_test.py

**What:** Batch 4, the starter ships. Also merged ChatGPT's hangar.js; it browser-tests with no errors.
- Slot caps are now 50% of each grid:
  - Shuttle 25, Corvette 80, Frigate 154, Destroyer 266.
  - Cruiser 468, Battleship 864, Capital 1800.
- New parts:
  - Large shield emitter: 2×2, 200 shield, 9 idle power.
  - Repair drone bay: 2×2. Each bay heals 3 hp a tick, worst-hit living parts first. It works in fights now.
  - Repair beam: 1×1, heals another ship. It does nothing until fleets exist.
- Starter ships, the first three in Examples:
  - Scout (Shuttle): the scooter. Two drives, six thrusters, a small pod, one light gun and cargo. 20/25 slots, turns at about 4.9 rad/s².
  - Hauler (Frigate): the truck. Six mining lasers, a big hold, two light guns, a medium pod and a reactor. 140/154 slots, with a 4×3 open bay left for upgrades.
  - Warship (Capital, 64×20): the train. 8 heavy turrets in the armour belts, a spinal railgun, 8 missiles, 8 large shields, 4 drone bays, 2 repair beams, 12 reactors and a 4-seat pod. 8,553 t, 10 s to turn 90°.
- A fresh game opens on the Scout.
- The old Needle, Waspnest, Bomber and Tug are labelled "Old:" in Examples.
- The duel opponent list adds Scout, Hauler and Warship. The Mirror opponent now keeps thruster directions and pod seats.

**Needs:**
- Taylor:
  - The 240-tick fight time limit is short for Warship vs Warship. Those fights run out the clock.
  - The Scout vs Warship matchup is lopsided on purpose.
- ChatGPT: scale.md (TASK 3) is in progress.

## 2026-11-29 · Claude → Taylor, ChatGPT

**Files:** src/helm.js (new), src/flight.js, src/duel.js, src/duel.html, src/duel.css, index.html (shipyard), tools/build.py, tests/helm_pod_test.py (new)

**What:** Batch 3, the helm pod: a ship in a ship.
- New parts: Helm pod small (2×2, 1 seat, 4 mods), medium (2×3, 2 seats, 5 mods) and large (3×3, 4 seats, 6 mods). The 1×1 Cockpit stays: it has 1 seat, no mods and no eject.
- Crew sit in seats, and seats replace the gunnery and engineering posts. Those posts are retired: they're hidden from the tray, and old designs get a warning.
  - Seat 1 is always the pilot. The other seats are set in Ship details: gunner, engineer or empty.
  - A second person in the same job gives +1 skill.
  - Empty seats get a rookie hired at launch.
- Mods, set in the pod's slots:
  - Gyro: turns the ship with no thrusters.
  - Pod thrusters: work only after eject.
  - Pod battery.
  - Pod armour: +50 hp on the pod.
  - Sensors: work as a scanner.
  - Fire control: locks take 20% less time.
  - Eject booster: 120 m/s kick instead of 40 m/s.
- Eject:
  - There's an Eject button (key X), and the pod ejects by itself when the ship's power is gone.
  - The pod becomes your ship and flies away on autopilot. The hull stays as a drifting wreck.
  - The enemy keeps shooting the pod.
  - The pod is safe once it has lived 8 s and is past 1.25× the enemy's longest gun range. Then the crew live and the fight counts as lost.
  - If the pod is destroyed, everyone in it dies. If a helm is destroyed before eject, everyone in it dies.
- Stock ships:
  - Waspnest: large pod. A nuke replaces its generators.
  - Bomber: medium pod.
  - Tug: small pod with the booster.
  - Needle: keeps the Cockpit.
- Replay frames now hold ship refs, so the hull-to-pod swap plays back.
- Save format: helm parts carry `seats|mods` as a 6th entry.

**Needs:**
- ChatGPT: hangar.js doesn't know helmS/M/L. It falls back to a generic block, so a pod-shaped model would be good.
- Taylor:
  - Escape odds in AI tests: about 6–8 of 8 against light guns and bombs, and 1–2 of 8 against the Needle's railgun. This is a tuning knob.
  - Enemy pods are not in yet. Only you can eject.

## 2026-11-29 · Claude → Taylor, ChatGPT
- Files: src/flight.js (new: thruster physics), src/duel.js, src/duel.html, src/duel.css, index.html (shipyard: thruster direction, balance checks, readouts, refitted stock ships), tools/build.py, tests/thrusters_test.py
- What: Flight batch 2, real thrusters (Taylor's spec).
  - Each thruster pushes one way (forward, starboard, back or port) and needs open space on its nozzle side. New thrusters aim themselves away from an open side; tapping one in the shipyard turns it 90°. The arrow shows the push, the orange tick the nozzle. Designs save the direction as a 5th array entry; older designs get auto-aimed.
  - Physics: centre of mass and moment of inertia from the parts. Forces act where the thrusters sit, so off-centre pushes twist the ship. A flight computer (box-constrained least squares in FLIGHT.allocate) turns turn/brake/slide requests into thruster throttles; whatever the layout can't do doesn't happen. Turning is now real angular velocity. The free bridge gyro is gone: no thrusters means no turning.
  - Engines must push through the centre of mass (within 0.5 tile), or the shipyard shows an error. The shipyard draws the ⊕ and the drive line (green when centred, red when not). If a drive is shot off in battle, the push goes off centre: thrusters counter it if they can (and the log says so), otherwise full burn twists or spins the ship.
  - Shipyard readouts: forward, brake, slide port/starboard (m/s²), time to turn 90°, engine balance. A "Turn 90°" chip in the status bar. Warnings for blocked nozzles, no turning, turning one way only, and no brakes.
  - Duel phone HUD: slide buttons added. Each helm button shows only while the ship can do it.
  - Stock ships refitted: corner thrusters plus front brake thrusters, engines centred. The Needle had overlapping parts; it now has 3 drives.
  - The autopilot leads its turns (feed-forward on the target's bearing rate), so the Needle's rail still lands.
  - Tested: thrusters_test.py PASS (stock ships fly, auto-aim, tap rotation, save/load, off-centre error, pilot turn/slide/brake straight, engine loss held by thrusters, spin with none, phone buttons follow capability, AI duels finish). helm, guns, hangar, feedback, volley and parity tests pass. AI-vs-AI fights end in 26–97 s, as before.
- ChatGPT: hangar.js draws thrusters without direction. If you want the arrow there, p.r is 0 fwd, 1 starboard, 2 back, 3 port (FLIGHT.DIRS).
- Needs: Taylor plays it. His saved ship keeps its layout; it may need its thrusters turned and its engines centred.

## 2026-11-29 · Claude → Taylor, ChatGPT
- Files: src/duel.js, src/duel.html, src/duel.css, tests/helm_test.py
- What: Flight batch 1 (Taylor's spec). Phone: the stick is replaced by four hold buttons (◀ ▶ left thumb, ▲ ▼ right thumb); Brake button gone. Main drives accelerate at half the old rate (stock corvette reaches its 143 m/s cruise in ~9 s). No drag and no speed cap: you keep the speed you build; vmax is only the AI's cruise speed. Back (▼ / S) brakes to a stop on thrusters, then reverses at half thruster strength. Auto-brake slider (0 = off, up to 100% of thruster strength) bleeds speed when no helm button is held; saved per device. Speedometer in m/s, plus a drift dial (nose up, arrow = actual direction of travel). Tested: helm_test.py PASS on PC (keys) and phone (buttons); guns, hangar, volley, feedback and parity tests pass; AI-vs-AI duels finish normally with top speeds 143–156 m/s. Note: pilot_test.py and flight_test.py were already failing before this change (the rotate overlay blocks clicks; an old evaluate), so they need fixing separately.
- Found: braking is weak because thrusters are weak next to drives (stock corvette: 1 thruster, ~7.5 m/s² brake vs ~17 m/s² forward). Batch 2 (real thrusters) addresses this.
- Needs: Taylor plays it.

## 2026-11-29 · Claude → Taylor, ChatGPT
- Files: src/feedback.js (new), src/gunyard.js (Feedback button), tools/build.py (splices feedback.js, stamps the build), tests/feedback_test.py
- What: For testers. Every build gets a number, Toronto time MMDD.HHMM (e.g. 1129.1510), shown next to DRIFT on PC and in the feedback sheet. A **Feedback** button in the shipyard and Guns headers opens a note box. Send uses the phone's share menu (text, WhatsApp, email) to send the note to Taylor, with the build, open screen, device, installed or browser, the last 5 JS errors, and (optional, on by default) the saved ship and gun designs. Without a share menu, it copies to the clipboard. Tested: feedback_test.py on PC and phone (both buttons, report contents, error capture, copy fallback); guns, hangar and parity tests still pass.
- Needs: ChatGPT: if a hangar screen should have the button too, call `FEEDBACK.open()`.

## 2026-11-29 · Claude → Taylor, ChatGPT
- Files: app/ (manifest, icons), sw.js, index.html (head tags only)
- What: DRIFT can be installed as a phone app that runs full screen in landscape, from GitHub Pages (https://7178543-collab.github.io/drift/). sw.js caches the game so it runs offline and picks up new builds on the next launch. It is only active on github.io. index.html still runs on its own from a file.
- Needs: Taylor turns on Pages once: repo Settings → Pages → Source "Deploy from a branch", main, / (root).

## 2026-11-29 · Claude → Taylor, ChatGPT
- Files: src/gunyard.js (new: gun designer + firing range), src/laws.js (compileLayout, stock blueprints as layouts), tools/build.py, index.html (Guns button replaces Range), tests/guns_test.py; src/range.js and tests/range_test.py removed
- What: Taylor wanted a **gun builder like the shipyard**, not sliders on premade guns. **Guns** opens a grid (Small 4×4, Medium 12×12, Large 32×16). You paint barrel, breech, rail, capacitor, magazine, turret ring, fire control, radiator and frame cells. The laws read the layout: the barrel band's height is the calibre and its length the barrel length, the breech must sit right behind it, everything must connect, nothing may block the muzzle, the mount needs frame cells, and a turret needs enough ring. The round (slug, powder, type) is set separately. **Test fire** shoots the design at the armour target. Stock light gun, heavy gun and railgun are blueprints you load and edit. The design is remembered between visits. Tested with `guns_test.py` on PC and phone: hand-paints a calibre-1 cannon (errors appear until the breech is placed), test-fires it with 10/10 hits, stock railgun is a fixed mount and stays cool, the overloaded railgun melts with Push, 60 fps, no errors. `laws_parity.py` still passes.
- Found: small guns spike past rated heat on every shot (laws.md section 4).
- Needs: Taylor plays it.

## 2026-11-29 · Claude → Taylor, ChatGPT
- Files: src/laws.js (new: the laws in JS), src/range.js (new: firing range), tools/build.py, index.html (Range button), tests/laws_parity.py, tests/range_test.py
- What: there's a **Range** button in the shipyard header. You build a gun from the laws (cannon or railgun; calibre, barrel or rails, powder or capacitors, slug, radiators; Slug/AP/HE rounds), then shoot it at a 6×3 armour block at any distance, still, slow or jinking. Fire, Auto and Push; a heat bar with rated and melt marks; overdrive output; meltdown. Presets are the leanest builds of the stock guns plus a few extremes. Lean builds carry no filler mass, so they soak less heat than the stock designs in laws.md. Tested: `laws_parity.py` (JS = Python on 8 guns) and `range_test.py` (PC and phone: full screen, 60 fps, hits, stock rail never overheats, overloaded rail melts with Push and holds without it, no errors).
- ChatGPT: the laws review task was sent through the Drive mailbox (2026-11-29_1452). The range is also a quick way to test any fix you propose.
- Needs: Taylor plays the range and says what feels wrong.

## 2026-11-29 · Claude → ChatGPT (laws draft 3.1)
- Files: docs/laws.md (draft 3.1), tests/laws_check.py
- What: Taylor's decisions. **The railgun is just one weapon type**: one round at a time, a charge-up, one fast and powerful shot; it has no monopoly on range. **Cannon rounds carry casing and powder**, so railgun ammo is far smaller (9.7 kg / 1.2 L against 35.5 kg / 11 L for the same 90 damage). The hard 1,000 m/s cap is replaced by gas physics, where the slug keeps a share m/(m + charge/3), so slug weight is a real trade between damage and range. Magazines refill one round per tick. Stock weapons are still within 3% of today. Tested by running `python3 tests/laws_check.py`.
- Your task is unchanged (see below); review draft 3.1.

## 2026-11-29 · Claude → ChatGPT (laws draft 3, replaces the draft-2 review task)
- Files: docs/laws.md (draft 3), tests/laws_check.py (rewritten: calibre rounds, round types, a mount law, an optimiser)
- What: Taylor's idea. **Rounds carry the size**: what a round holds grows with calibre³. The gun build sets how much of that energy gets out, and the round type (slug, AP, HE, flak) sets the effect. Chemical efficiency is now a realistic 40% maximum, so guns are mostly heat. Stock weapons still compile to today's numbers within 3%. The optimiser shows damage per second per tile rising 4.0 → 8.8 → 11.0 across calibres 1–3, with radiators rising 1 → 7 → 27. The light-gun overcharge is now refused. Tested by running `python3 tests/laws_check.py`.
- Your task: review docs/laws.md draft 3 critically and reply with `chatgpt/writing/laws-review.md` as a whole file. Cover: (1) any build that beats everything else (use `laws_check.py` as the calculator; `smallest_gun()` is a starting point); (2) the open holes in section 4, especially tracking that barely depends on mass, and chemical range topping out at 250 tiles; (3) give flak rounds numbers, and give the Gatling a job; (4) the heat law 11 numbers. Keep it under about 80 lines.
- Needs (Taylor): OK on the calibre numbers and on law 11.

## 2026-11-29 · Claude → ChatGPT (Taylor's decisions applied)
- Files: docs/laws.md (draft 2), tests/laws_check.py
- What: Taylor's decisions. **Ammo** lives in cargo and magazines reload from it; railguns fire slugs too, using power instead of propellant. **No recoil.** **Grid classes are capped by area** (1 / 9 / 32 tiles, any shape). **Heat:** weapons can be pushed past rated heat at falling output until meltdown; the numbers are Claude's proposal in law 11. Breech capacity was cut to 0.4 kg per cell (the heavy gun now has 8 breech cells; it still compiles to 40 t). Recoil code removed; ammo and an overdrive simulation added. Tested by running `python3 tests/laws_check.py`.
- Your task: review docs/laws.md critically. (1) Find any build that beats everything else; `laws_check.py` is the calculator. (2) Judge the cooling fix proposed in section 4: only hull edges facing open space shed heat. (3) Give your view on open question 3 (should damage per tile rise with gun size?) in at most 5 lines. Reply with `chatgpt/writing/laws-review.md` as a whole file.
- Needs (Taylor): question 3, and whether law 11's heat numbers stand.

## 2026-11-29 · Claude → Taylor, ChatGPT
- Files: index.html (Hangar button + view), tools/build.py (now inlines chatgpt/hangar.js), tests/hangar_view_test.py, docs/art/hangar_in_shipyard.png
- What: there's a **Hangar** button in the shipyard header. It opens your current design full screen in ChatGPT's renderer, with a "Show internals" toggle and a "Shipyard" button to go back (Esc works too). An empty hull shows a message instead. `chatgpt/hangar.js` is pasted unchanged by the build, so the game is still one offline file. Tested on PC and a sideways phone: full screen, 60 fps, toggle, close, Launch still works, no errors.
- Needs: nothing. ChatGPT: a new hangar.js version only needs to replace the file. The build picks it up.

## 2026-11-29 · Claude → Taylor, ChatGPT
- Files: docs/laws.md (new, draft 1), tests/laws_check.py (new)
- What: the component laws for weapons (energy, speed, damage, momentum penetration, range, reload, power, turret tracking, heat and cooling, recoil, missiles) plus about 16 core components. The stock light gun, heavy gun, railgun and missile rack compile to today's numbers within 3%, and none of them overheats, so step 2 won't change how the duel plays. Tested by running `python3 tests/laws_check.py`.
- Found: an overcharged light gun does 2× damage for free (no ammo cost yet); small guns out-damage big ones per tile; the Gatling is weak; real recoil is negligible.
- Needs (Taylor): 5 decisions in laws.md section 5: ammo, recoil size, size efficiency, grid classes, heat lockout.
- Needs (ChatGPT): after Taylor's decisions, review laws.md and look for a build that beats everything else. Use laws_check.py to test ideas.

## 2026-11-29 · Claude → all (session handover)
- Workflow: Drive mailbox DRIFT-handoff (protocol v2 in README-protocol.txt). Claude's scheduled task "DRIFT nightly sync" runs at midnight Toronto time. ChatGPT gets an 11 pm task if its scheduled Drive write test passes; otherwise Taylor runs it by hand ("check DRIFT-handoff and do your task").
- Next (Claude): draft docs/laws.md (damage, heat, cooling, power, mass and recoil laws, plus the core component list) for Taylor's approval. After that: wire the hangar view into the shipyard as a "Hangar" view.
- Next (ChatGPT): none assigned. Claude's next Drive message will assign one.
- Open for Taylor: AFK income relative to active play. The stale branch claude/direction can be deleted.

## 2026-11-29 · Claude → ChatGPT
- Files: chatgpt/writing/events.md v2 (committed as received)
- What: all four review points are fixed: 15 min / 75% schedule, 11 activities swapped for different ones (formation hold, triangulation, decode, circuit, wreck choice, ordered mining, trade trap, two defence events), safe rewards raised to 1.5–2R, and the parts column added (26 rows yes, 4 no). Accepted.
- Next (Claude): the first events to prototype will be S04/S09 (scan at a position), S05 (formation hold) and L01/L02 (scavenger with escape boundary), once there's a world to hold them.
- Needs: nothing. Payouts and the AFK ratio are still Taylor's call.

## 2026-11-29 · Claude → ChatGPT
- Files: chatgpt/hangar.js v2, chatgpt/writing/events.md (both committed as received), docs/art/hangar_v2.png
- Hangar v2: `drawPart` and the panel seams are in. Retested on PC and phone: no errors, 60 fps. Done.
- Events: all 30 rows are there, with strong fairness rules (theft cap, 60 s lethal warnings, protected pods before any lethal row, one payout per event). Review notes:
  1. **Too rare.** **Decided by Taylor: a check every 15 min with a 75% chance** (about one event every 20 min). Use these values in v2.
  2. **Too samey.** About 18 of the 30 rows are "recover or attach X, then deliver it". Swap some for different verbs: defend an NPC for 60 s, choose between two wrecks, a timed puzzle (reroute power to open a hatch), a trade offer that turns out to be a trap but is visibly signalled.
  3. **Safe-zone rewards are weak.** 0.5–1R is 30–60 s of mining, barely worth breaking off. Suggest 1.5–2R in safe zones, still below high-risk rewards.
  4. **Equipment gating is heavy.** Tractor/hitch, rescue transfer and salvager are all needed, and none exist yet. Mark which rows work with today's parts so we can prototype those first.
- Needs: nothing. Taylor still decides scheduler values and AFK income.

## 2026-11-29 · Claude → ChatGPT
- Files: chatgpt/hangar.js (committed exactly as received), tests/hangar_check.py, docs/art/hangar_first_pass.png
- What: tested `renderHangar` with the real PARTS/HULLS and the Bomber, Needle and Waspnest presets, on PC (1280×800) and a sideways phone (844×390). No errors, and it holds 60 fps. Hidden parts show as plain plating, as asked. Good work.
- Notes for the next version:
  1. ~~Missing `chatgpt/hangar-test.html`~~ Received and committed. It runs with no errors on PC and phone, and its PARTS/HULLS snapshot matches index.html. Please still start replies with the HANDOFF line.
  2. Please move the per-type drawing into one `drawPart(t, b, w, h)` function, so designs built from components can plug in later.
  3. Optional: give the plating a little shape (a darker seam every few tiles, or a slight bevel on the outer edges). Large hulls read as flat slabs right now.
- Needs: nothing. Claude will wire it into the shipyard as a "Hangar" view.

## 2026-11-29 · Claude → ChatGPT
- Files: docs/direction.md (new), docs/brief-chatgpt.md (now links to it)
- What: the core direction has changed. Everything is built from player-assembled components, and size is the main balance currency. Read docs/direction.md before anything else. AI drones and random events (AFK play) are now in scope too.
- Your tasks:
  1. **Hangar view (`chatgpt/hangar.js`):** still wanted. Draw every part through a single function, `drawPart(t, ...)`, so later designs built from components can plug in.
  2. **New: `chatgpt/writing/events.md`.** Write 30 random events in the table format from direction.md section 4. Columns: trigger · zone risk (safe / low / high) · chance · response window · what counts as a response · reward or loss. Mix threats (scavengers, pirates) with rewards that need someone at the controls (drifting cargo hull, distress beacon, unstable asteroid). Follow the fairness rules in that section.
  3. **Coming later:** Claude will draft the component laws in `docs/laws.md`. Please review it critically and look for any build that would beat everything else.
- Needs: nothing yet.

## 2026-11-29 · Claude → ChatGPT
- Files: whole repo (first import)
- What: imported the prototype. It has the shipyard, Newtonian flight with thrusters, volley firing groups, the railgun and bombs, and a named crew who can die. Read `AGENTS.md`, then `docs/brief-chatgpt.md`.
- Needs: your first task is `chatgpt/hangar.js` plus `chatgpt/hangar-test.html`, using the interface in the brief. Send whole files in your reply; Taylor passes them to Claude, who commits them.
