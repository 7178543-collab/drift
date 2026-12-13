# DRIFT dev log: reported bugs and fixes

Source for devlog.html (GitHub Pages) and DRIFT-devlog.txt (Drive, DRIFT-testers). Build both with `python3 tools/devlog.py`.
Newest first. One entry per problem. Keep the fields in this order; Status is one of Fixed, Open, Watching, Not a bug.
Write for testers: what they saw, then what changed. No file names.

## 2026-12-13 · Tutorial refit: the highlight jumped to Place with one old part still on
- Status: Fixed
- Reported by: Phill (ChatGPT), from the first ten minutes review
- Area: Tutorial, shipyard
- Problem: after removing the first mining laser (or cargo hold), the highlight moved to Place although a second one still had to come off.
- Fix: the highlight stays on Remove until both parts of the pair are gone.

## 2026-12-13 · Tutorial: after fitting missiles, the highlight pointed at the gun button
- Status: Fixed
- Reported by: Phill (ChatGPT), from the first ten minutes review
- Area: Tutorial, combat
- Problem: in the last flight the card said to fire the missiles, but the highlight sat on Fire G1, which only fired the old guns.
- Fix: once you have a lock, the highlight is on the missiles' own fire button.

## 2026-12-10 · Tutorial: the first fight can't be finished if you don't steer
- Status: Open
- Reported by: Claude (playing the tutorial as a new player)
- Area: Tutorial, combat
- Problem: if you stay still when the Raider shows up, your guns may have no line to it, the battery is low after mining, and the Raider barely hurts you and may drift off. The fight then never ends.
- Fix: not changed yet. For now, turn your nose toward the Raider and close in, or use Skip this step on the card.

## 2026-12-10 · With auto-brake on, some ships drifted off after turning
- Status: Fixed
- Reported by: Claude (health check)
- Area: Flight
- Problem: on some ships, turning with auto-brake on and then letting go left the ship sliding at 50 to 80 m/s, and it never stopped. The Wren was not affected.
- Fix: auto-brake now uses the drives as well as the thrusters (while grip is on), so every ship comes to rest.

## 2026-12-10 · Tutorial: you flew straight past the rock and kept going
- Status: Fixed
- Reported by: Claude (playing the tutorial as a new player)
- Area: Tutorial, flight
- Problem: the mining card said letting go of the stick would brake you, but auto-brake starts off. A new player let go and drifted away at nearly 300 m/s, kilometres past the rock.
- Fix: auto-brake is now on for new players and stays on after the tutorial; the last card says how to turn it off (Flight button while flying). The trip to the rock is limited to 100 m/s. If you already play with auto-brake off, it stays off unless you finish the tutorial again.

## 2026-12-10 · Tutorial cards covered the buttons they asked you to tap (phones)
- Status: Fixed
- Reported by: Claude (playing the tutorial as a new player)
- Area: Tutorial, phones
- Problem: with the phone sideways, the card sat on top of Fire G1 during the fight, and on smaller phones on top of Remove during the refit.
- Fix: in flight the card sits above the fire buttons; during the refit it sits top left.

## 2026-12-10 · Tutorial: no clear way on after banking
- Status: Fixed
- Reported by: Claude (playing the tutorial as a new player)
- Area: Tutorial
- Problem: the refit instructions appeared on top of the Victory screen, the main button there was Watch replay, and on a phone the buttons were partly off the screen.
- Fix: the Victory screen now has one button, Go to the shipyard, and the refit card appears once you're there. On phones the result screen's buttons always stay in view.

## 2026-12-05 · Online address was open to anyone on the internet
- Status: Watching
- Reported by: Phill (ChatGPT review)
- Area: Online, privacy
- Problem: the web address testers used for the Online game worked for anyone who found it, not just testers, and the address was written in the project's public pages.
- Fix: Online is now private. Testers join Taylor's private Tailscale network first, then open the https address Taylor sends them; nobody else can reach it. The old address is gone from the current pages and Help says how to join. Watching until Taylor has switched the public link off on his PC.

## 2026-12-04 · Bars down the sides on an iPhone held sideways
- Status: Fixed
- Reported by: Taylor (iPhone photo)
- Area: Phones
- Problem: with the phone sideways, a blank strip ran down each side of the screen, around the notch.
- Fix: the game now draws edge to edge. The shipyard bars and the flight screen fill the whole width, and the buttons stay clear of the notch and the rounded corners.

## 2026-12-04 · Shipyard cut off on an iPhone held sideways
- Status: Fixed
- Reported by: Taylor (iPhone photos)
- Area: Shipyard, phones
- Problem: with the phone sideways, the top row of buttons was wider than the screen. Launch and Details were pushed off the right edge, and the whole page could slide sideways.
- Fix: the top row now scrolls sideways on its own (swipe it), and Launch and Details stay pinned on the right, always on screen. The page itself no longer slides sideways.

## 2026-12-04 · The pod fell off when hull broke away somewhere else
- Status: Fixed
- Reported by: Claude (found while testing Taylor's ships)
- Area: Combat
- Problem: the first time any piece of hull broke away in a fight, the pod frame was counted as broken off too, even with the cockpit still aboard. Hit points and the ship's count of lost tiles were wrong from then on.
- Fix: the pod stays with the ship as long as anything inside it is still attached.

## 2026-12-04 · "This app cannot be installed" from the home server
- Status: Fixed
- Reported by: Taylor (phone screenshot)
- Area: Online
- Problem: Chrome's "Add to Home screen" on the home server offered only a shortcut. Install said "This app cannot be installed", so the game couldn't open full screen without the address bar.
- Fix: the server now sends the app's install files (its name, icons and full-screen landscape setting). Chrome only installs apps from secure https addresses. Use the server's https web address (ending .ts.net), not the 192.168… one with :8787.

## 2026-12-04 · Online: no way to fight another player
- Status: Fixed
- Reported by: Taylor ("how can I pvp")
- Area: Online
- Problem: other players showed up in your place, but you couldn't fight them. Only the shared pirate could be attacked.
- Fix: new duels. In the Online panel, each pilot in your place has a Duel button. They get 30 seconds to Accept or Decline. If they accept, you both launch your shipyard ships 2.4 km apart, one on each side. The last ship flying wins. Destroying their cockpit wins; ejecting, losing all power, running away, warping out or leaving the duel loses. Nothing is lost or earned: no parts, cargo, rounds, fuel, crew or XP. Back to Online returns you to the panel. Both players need the updated game and server.

## 2026-12-04 · Couldn't launch a ship that was only short on power
- Status: Fixed
- Reported by: Taylor
- Area: Shipyard
- Problem: "What's new" on Dec 3 said Launch would offer "Test flight anyway" when the only problems were power, fuel tanks or warp, but it never did: any problem blocked Launch with "Not spaceworthy yet".
- Fix: now it really asks. If the only problems are ones the ship can fly with (power runs short, no fuel tank, warp drive too small or can't charge), Launch asks "Test flight anyway?" and OK takes you to the Launch list. Problems that make the ship impossible (like no cockpit) still block Launch.

## 2026-12-04 · Couldn't choose which enemy to lock
- Status: Fixed
- Reported by: Taylor
- Area: Weapons, flight
- Problem: with more than one enemy around (like the three Raiders in the Ship tester), LOCK always went to the one the game picked, usually the nearest. Tapping a different enemy did nothing.
- Fix: tap any enemy (right-click on PC) to make it your target; the lock starts on it straight away and the log says "Target: …". Your pick stays your target until it's destroyed, then the lock moves to the next enemy.

## 2026-12-04 · Online: "Can't reach" a web address like yourpc.….ts.net
- Status: Fixed
- Reported by: Taylor
- Area: Online
- Problem: typing an internet address (a Tailscale Funnel or Cloudflare link) into the Online box on the home copy of the game said "Can't reach". The game tried an unencrypted connection, and those links only answer secure ones. Pasting the full https:// link didn't work either.
- Fix: a web address with no port number now connects securely, and a pasted https:// link is understood. Home addresses (192.168…, 100.…) with a port work as before.

## 2026-12-04 · Couldn't close the Systems panel on PC
- Status: Fixed
- Reported by: Taylor (screenshot in the Ship tester)
- Area: Flight screen
- Problem: the Systems panel opens over your ship card and covers the Systems button, which was the only way to close it.
- Fix: the panel has its own Close button, and Esc closes it too.

## 2026-12-04 · Guns couldn't be used on Autopilot
- Status: Fixed
- Reported by: Taylor ("When in auto pilot I can't control my guns")
- Area: Flight, weapons
- Problem: turning Autopilot on hid the flight pad, and the fire buttons, their Auto switches and LOCK sit in that pad, so they all vanished.
- Fix: on Autopilot only the stick, speed gauge and Boost hide. Fire buttons, Auto and LOCK stay and work. New in Orders: Autopilot guns. "You fire" (the default) means the autopilot only flies. "Crew fires all" means your crew locks on and fires every group while the autopilot flies, and you can still fire and aim by hand.

## 2026-12-04 · Autopilot ran up to 500+ m/s chasing a Raider
- Status: Fixed
- Reported by: Taylor (Autopilot vs a Raider, over 500 m/s)
- Area: Flight
- Problem: Autopilot added the Raider's full speed on top of its own chase, and the Raider did the same back, so both kept speeding each other up (about 700 m/s in a test).
- Fix: Autopilot now adds only half the target's speed. Follow vs the Raider tops out around 120 m/s.

## 2026-12-04 · Hidden radiators blocked your guns in flight
- Status: Fixed
- Reported by: Taylor (shipyard: nothing in front of the light guns; flight: plates in front of them and "guns can't see there")
- Area: Shipyard, flight, heat
- Problem: a ship with fuel generators and no radiators got two radiators added by the game, without asking. At launch they were added out of sight (the yard never showed them), and on a reload they reappeared in the yard. On Taylor's ship they landed right in front of both light guns, so the guns couldn't fire straight ahead.
- Fix: the game no longer adds anything to your own ship. What you see in the shipyard is exactly what flies. Example ships and enemies still come with radiators. If your ship has no way to shed heat, the shipyard check tells you.

## 2026-12-04 · Shipyard said thrusters in the pod do nothing
- Status: Fixed
- Reported by: Taylor ("what about once I eject?")
- Area: Shipyard
- Problem: thrusters placed in the pod's empty slots got a "boxed in, does nothing" warning. They are boxed in while the pod sits in the ship, but they push the pod once you eject.
- Fix: the shipyard now shows a note instead of a warning: they only push once you eject, on top of the pod's four built-in thrusters.

## 2026-12-04 · Help described the Dec 3 game
- Status: Fixed
- Reported by: Claude (catch-up after the Dec 4 changes)
- Area: Help
- Problem: Help still described the Dec 3 build, before the tutorial, the heat changes, heat-seekers and flares, and the Ship tester.
- Fix: Phill's updated Help (v1.1) is in the game.

## 2026-12-04 · No easy way to send someone your ship
- Status: Fixed
- Reported by: Taylor (the bug report's picture came through, but not the file with the ship in it)
- Area: Shipyard
- Problem: the only way to pass a ship on was inside a bug report, and some share menus drop that file.
- Fix: My ships has Copy ship code (a line of text starting DRIFT1. that you can paste in any chat) and Load ship code (paste one in to fly that ship).

## 2026-12-04 · No way to keep more than one ship
- Status: Fixed
- Reported by: Taylor ("How do I save a ship")
- Area: Shipyard
- Problem: the shipyard only remembered the ship you were working on. Building another or loading an example replaced it.
- Fix: a new My ships menu at the top of the shipyard. Save as new ship (give it a name), Save to update the one you loaded, pick a ship to load it, Delete to remove it. The menu shows "(changed)" when you have unsaved edits, and asks before loading over an unsaved ship. Saves stay on this device.

## 2026-12-04 · Bullets got smaller when you zoomed in
- Status: Fixed
- Reported by: Taylor
- Area: Flight screen
- Problem: bullets and missiles were drawn at the same size on screen at every zoom, so next to a zoomed-in ship they looked tiny.
- Fix: bullets and missiles now grow with the zoom like the ships do. Zoomed far out they keep their old size so you can still see them.

## 2026-12-04 · Systems button on the ship card did nothing on PC
- Status: Fixed
- Reported by: Taylor (video: clicking Systems on the YOU card, nothing opened)
- Area: Flight screen, PC
- Problem: the ship cards let clicks pass through to space so they don't block aiming, and that swallowed clicks on their own buttons too. Systems (and Reactor) never opened with a mouse.
- Fix: the buttons on the ship cards take clicks again. Systems opens on PC, where you can switch shields and other systems off.

## 2026-12-04 · Gun barrels pointed back at the enemy while you aimed ahead
- Status: Fixed
- Reported by: Taylor (photo: aiming in front, both barrels turned back into the ship)
- Area: Weapons
- Problem: turrets always turned toward the enemy, even while you aimed a group somewhere else, so they looked like they were pointing into your own hull.
- Fix: while you hold a group's aim circle, and for a moment after an aimed shot, that group's guns turn toward the circle. Otherwise they track the enemy as before.

## 2026-12-04 · Tester folder was a day behind; the quickstart still said "first flight"
- Status: Fixed
- Reported by: Phill (ChatGPT)
- Area: Tester folder
- Problem: the online game had the new tutorial, Help and the bug-report privacy fix, but the game, Help and READ ME FIRST in the Drive tester folder were older copies. The quickstart still told you to tap "Start here: first flight" and "Fly now", which the tutorial replaced.
- Fix: the quickstart now points to "Start here: the tutorial", mentions the bug button and the Ship tester, and the folder's game, Help, quickstart and dev log are refreshed together every night something changes.

## 2026-12-04 · Manual fire said only "No line" with no reason
- Status: Fixed
- Reported by: Taylor (video: aiming above the ship, nothing fired)
- Area: Weapons, flight
- Problem: a gun only fires where its line clears your own ship. Aiming somewhere your guns can't see just flashed "No line" on the small button, so it looked like firing was broken. Pressing an empty group (like 2 on a ship with guns only in G1) did nothing at all.
- Fix: the aim circle now says why: "guns can't see there, turn your nose", "out of range" or "no weapons in this group". The log explains a held shot once every few seconds, and an empty group tells you which groups hold your guns.

## 2026-12-04 · Shipyard: couldn't put the cockpit into a pod; Hull block tool showed the pod; balance line didn't seem to follow weight
- Status: Fixed
- Reported by: Taylor
- Area: Shipyard
- Problem: tapping an empty cell of a pod picked up the pod instead of placing your part there, so you could drop a pod over a cockpit but not a cockpit into a pod. With Hull block picked, the mouse still showed the last part (a pod). Empty hull blocks were left out of the shipyard's centre of mass (they weigh 2 t each in flight), and it wasn't clear the green dashed line is where the engines push, not where the weight is.
- Fix: a tap on an empty pod cell places the picked part in the pod (drag the pod to move it; pick Pod or use Select to select it). The Hull block tool shows one block under the mouse: green to lay, red to clear. Empty hull blocks count toward the centre of mass. New Details row "Weight, top / bottom" shows the split and how far the ⊕ (centre of mass) sits off the centre line. The green line stays where your engines push; it turns red when the ⊕ moves too far off it.

## 2026-12-04 · Home arrow hidden under the tutorial card; salvage camera stuck on both ships; LOCK far from the fire buttons on PC
- Status: Fixed
- Reported by: Taylor
- Area: Flight
- Problem: in the tutorial's fly-home step the green arrow to Taylor's Rest sat under the card at the top. Once you'd salvaged, the camera kept framing you and the wreck even after you flew away. On PC the group fire buttons were in the bottom bar, far from LOCK.
- Fix: the arrow slides in from the edge until no card or log covers it. While salvaging, the camera follows you when you leave the wreck (or empty it) and frames both of you again when you come back; pressing Follow yourself turns this off. On PC the fire buttons now sit right above LOCK and BOOST, like on phones.

## 2026-12-04 · New: Ship tester
- Status: Fixed
- Reported by: Taylor
- Area: Testing, Launch
- Problem: there was no quick place to try a ship against more than one enemy, or to compare ships fairly.
- Fix: Launch → Ship tester. A walled test area with the race track in the middle (laps count). You start on the left. One Raider sleeps in the top right corner and two in the bottom right; a group wakes up when you hit one of its ships. LOCK picks the nearest Raider. Reset puts you and all three back. Auto test flies your ship on autopilot against a ladder of ships, then times two laps of the track, and lists the results (Copy results to send them). The ladder is just the Raider and Mirror for now; new ladder ships are coming. Nothing in the tester costs ammo, fuel, crew or parts, and it gives no XP. Autopilot in the tester drives the track.

## 2026-12-04 · Ships feel heavy when you start moving or change direction
- Status: Watching
- Reported by: Carson ("the boosters feel weak when you try and change directions or when you try and start moving")
- Area: Flight
- Problem: big ships are slow to get going and slow to turn. That's partly on purpose (a heavy ship should feel heavy), but it may be too much.
- Fix: Taylor has a test slider for ship weight. If a lighter setting feels better, it becomes the new normal for everyone.

## 2026-12-04 · New: heat-seeking missiles and flares
- Status: Fixed
- Reported by: Carson (idea: "missiles that track heat, so if you get out-manoeuvred you get hurt for it")
- Area: Weapons
- Problem: every missile needed a lock or a hand-aimed circle; there was no fire-and-forget option and no way to dodge a missile except outrunning it.
- Fix: new Heat-seeker rack under Weapons. Fire it with no lock: the missile flies out ahead of your nose and chases the hottest enemy in front of it. A hot ship (generators, drives, guns firing) is noticed from far off; a cold one only up close. New Flare launcher under Defence: when a heat-seeker closes on you it fires a flare by itself, a burning decoy the missile goes for instead. 3 flares per launcher each flight. Numbers are a first pass.

## 2026-12-04 · Saving a second custom gun overwrote the first
- Status: Fixed
- Reported by: Carson ("Can I have more than one custom gun?")
- Area: Gun designer
- Problem: you could always keep many custom guns, but Save overwrote the gun you'd loaded unless you typed a new name first, so it looked like you only got one.
- Fix: two buttons. Save updates the gun you loaded (rename it and Save to rename it). Save as new always adds another gun, numbering the name if it's taken ("Slow 2"). Every saved gun shows up as its own part under Weapons in the shipyard.

## 2026-12-04 · Heat sinks seemed to do nothing; big generators cooked ships with power to spare
- Status: Fixed
- Reported by: Carson
- Area: Heat, shipyard
- Problem: Carson's frigate warned "Radiators shed 28 heat/s but the generators make 56". Adding or removing heat sinks changed nothing in the shipyard. Sinks only soak up bursts, so they never change the steady numbers, and nothing said so. Every fuel generator also ran flat out all the time, so four big generators made heat for 53 power a second that nothing used.
- Fix: fuel generators now burn fuel and make heat only for the power you use or store. Spare capacity is free until you fire or boost. New HEAT box in the shipyard's top strip: how much heat your ship sheds per second, in red when flying makes more than that. Details has a "Heat, flying" row and how much your heat sinks hold. The warning now says how long until you run hot, that sinks only cover bursts, and what fixes it. Two new parts under Power & fuel: Huge radiator (4×4, sheds 64 heat/s; needs open sides like any radiator) and Heat pump (2×2, pumps 12 heat/s out from anywhere inside the hull while it has power; uses 6 power/s; switch it off in Systems).

## 2026-12-04 · Installed game stuck on an old build
- Status: Fixed
- Reported by: Carson (his game showed build 1203.1941 an hour after newer ones were out)
- Area: Install, updates
- Problem: the installed game could keep showing an old version for a while after an update.
- Fix: the game now checks for a new version every time it opens. If yours still looks old (no Heat box in the top strip), close the game fully and open it again.

## 2026-12-04 · Bug reports could carry your Online sign-in
- Status: Fixed
- Reported by: Phill (ChatGPT)
- Area: Bug button, privacy
- Problem: a bug report copied everything the browser had stored for the game page, including the Online sign-in code. Anyone who saw the report could have used it to sign in as you.
- Fix: reports now carry only the game's own saves. Sign-in codes, passwords and anything like them are replaced with "[removed]" (your Online name stays, so Taylor knows who sent it). The page address in a report no longer includes anything after the "?".

## 2026-12-04 · Help page was out of date
- Status: Fixed
- Reported by: Phill (ChatGPT), release check
- Area: Help
- Problem: Help didn't know the Wren and said ammo racks held 50 rounds.
- Fix: Help is updated to Phill's Testbench v1.0. It covers the Wren as the one starter, racks of 200/800/1600 rounds, the new pod, cockpit and warp, Lock then Fire G1, blocked lines of fire, and the Bug and Feedback buttons.

## 2026-12-04 · New players didn't know what to do after the first fight
- Status: Fixed
- Reported by: Taylor; Phill (ChatGPT) review, Dec 3
- Area: Start screen, tutorial
- Problem: First Flight put you straight into one fight with a short list of keys. It never showed building, mining, salvage, banking or changing your ship, so new players got stuck after it.
- Fix: First Flight is now a tutorial. A small card shows the one thing to do now, and a glowing ring marks the button (or the rock, pirate or wreck) to use. One trip: meet the Wren, launch, fly to the rocks and mine, fight off a Raider, salvage its wreck, fly home and bank it. Then change your fit in the shipyard (mining lasers for guns, or two holds for missile racks) and fly again. Every step has its own Skip. If you lose, that step starts again with what you had. At the end, Career is switched on. On phones the card folds to its title when you touch the screen; tap the title to read it again.

## 2026-12-04 · Phone shipyard: top bar ran off the screen; hold showed long decimals
- Status: Fixed
- Reported by: Claude (found while testing the tutorial)
- Area: Shipyard, salvage
- Problem: on a phone held sideways, the shipyard's top bar was wider than the screen, so the last button was cut off. While mining, the hold line could read "12.239999…".
- Fix: the top buttons sit a little closer together, and the Bug button is just the bug icon on phones. Hold numbers are rounded.

## 2026-12-03 · Fire buttons looked ready while the warp charged
- Status: Fixed
- Reported by: Claude (found while testing the ship warp)
- Area: Weapons, warp
- Problem: while the ship's warp charged, the guns were off, but the Fire buttons still looked ready to tap.
- Fix: while the warp charges, each group button dims and says "G1 off · warping" (the rail and bomb buttons too). They come back when the warp is cancelled.

## 2026-12-04 · Bug reports needed a typed message and lost the details
- Status: Fixed
- Reported by: Taylor
- Area: Feedback
- Problem: the only way to report a bug was Feedback, which sent a typed note with the ship design as text. There was no picture of the screen, no saves, and no record of what was happening in flight.
- Fix: a new 🐞 Bug button, in the shipyard and in flight. One tap takes a screenshot and packs it with your saves and the game state into one file, then opens your share menu to send it to Taylor (or saves it, if there's no share menu). To add a message, use Feedback; its "Send game info" box (on by default) attaches the same report.

## 2026-12-03 · Shipyard: off-centre grid, couldn't delete the last block, awkward to start a ship
- Status: Fixed
- Reported by: Taylor (shipyard screenshots)
- Area: Shipyard
- Problem: the heavy grid lines were off centre. Changing the bay left the ship off centre, and the bay and ship menus could disagree. The last hull block wouldn't delete, because the grid re-zoomed between taps. A part that didn't fit had to be turned by hand before you could place it. There was no quick way to start a fresh ship or re-centre one, and the hull count said "1 blocks".
- Fix: the grid's heavy lines are counted out from the centre. Changing the bay re-centres the ship, and the two menus always match. The view holds still while you edit, so the last block deletes. A part that doesn't fit turns by itself, and a Turn button shows while you place. New buttons: New ship (an empty bay with a pod and cockpit in the middle) and Centre. Problems now list first in Checks, and the count reads "1 block".

## 2026-12-03 · "Power flying / firing" numbers were confusing
- Status: Fixed
- Reported by: Taylor (Carson didn't understand the power fire number)
- Area: Shipyard
- Problem: the two power readouts mixed what the ship makes with what it uses, split into flying and firing.
- Fix: there are now two numbers: Power gain and Power use, each the most the ship can reach. Tap either one to list the parts behind it, biggest first, plus how long the battery lasts at full use.

## 2026-12-03 · Couldn't test a ship that was short on power
- Status: Fixed
- Reported by: Taylor (wanted to launch, turn the shields off and see how long the battery lasted)
- Area: Shipyard
- Problem: any problem blocked Launch, even one that only means the ship runs short on power or heat.
- Fix: performance problems (power short, no fuel tank, warp) now ask "Test flight anyway?". Problems that make the ship impossible still block Launch.

## 2026-12-03 · After ejecting, the options and the goal weren't clear
- Status: Fixed
- Reported by: Taylor ("My options weren't clear. Or what I should do.")
- Area: Pod
- Problem: the pod screen showed the ship's fight modes and didn't say what to do next.
- Fix: one line now says what to do: get to Taylor's Rest before the air runs out. The buttons are Autopilot home, Warp home (with its battery cost), or fly it yourself. Fight modes are gone in the pod. Every pod ejects with auto brake off and grip on.

## 2026-12-03 · Auto helm and the wreck shot off together at 1800 m/s
- Status: Fixed
- Reported by: Claude (found by a test)
- Area: Salvage
- Problem: while the tractor beam held a wreck, the autopilot kept matching the wreck's speed and the beam kept matching the ship's. They chased each other until both were doing about 1800 m/s, so the trip home took many minutes.
- Fix: once the beam has the wreck, the autopilot holds its course and lets the beam reel the wreck in. A pod frame's empty cells now go with the pod when you cut it, not as loose hull blocks.

## 2026-12-03 · Guns fire through your own ship, whichever way you face
- Status: Fixed
- Reported by: Taylor (looking at the Hornet)
- Area: Weapons
- Problem: rounds and missiles passed through your own hull. Guns swung to fire at anything except a narrow wedge behind you, and missiles and hold-to-aim shots fired in any direction.
- Fix: a gun now fires only where the straight line from it to the target clears your own ship. There's no other limit, so put guns where they can see. Tapping a group or holding to aim fires only the guns that can bear; if none can, the button says "No line". A gun whose view was blocked by a part can fire through the gap once that part is shot off. Missiles shoot straight out of their open side (up, down, forward or back, whichever is nearest the target) and then turn and home.

## 2026-12-03 · Didn't notice the heat, or losing a gun group
- Status: Fixed
- Reported by: Taylor (Duel vs Shrike: "the gun stopped firing"; "I didn't notice my heat until it was way high")
- Area: Ship card, fire buttons
- Problem: on a phone, Heat and Ammo shared one line, so their numbers were cut off ("317/3", "32/10"), and nothing drew the eye when heat climbed. When every gun in a group was shot off, the button only changed to "×0".
- Fix: Heat, Ammo and Fuel each get their own line, so the numbers fit. When you run hot, the Heat label turns red and the bar pulses. A group with no guns left greys out and says "G1 guns lost". No new log lines: the screen is busy enough.

## 2026-12-03 · Guns stopped firing once the enemy was dead
- Status: Fixed
- Reported by: Taylor (Duel vs Shrike, screenshots after the kill)
- Area: Weapons
- Problem: after the enemy became a wreck, holding a group and aiming did nothing. The guns still used up ammo and heat, but no rounds came out.
- Fix: aimed shots now fly whether or not anything is alive to hit. Tapping a group still needs a lock, and there is nothing left to lock on to, so hold the button and drag to aim.

## 2026-12-03 · Camera couldn't keep up at high speed
- Status: Fixed
- Reported by: Taylor (screenshot at 827 m/s, his ship at the left edge)
- Area: Camera
- Problem: with Follow: you, the camera eased toward your ship at a fixed rate, so it fell behind by about a quarter of a second of travel. At 800+ m/s that put your ship at or past the edge of the screen.
- Fix: the camera now moves with your ship each frame and only eases when you switch what it follows. Your ship stays in the middle at any speed.

## 2026-12-03 · Pod autopilot froze the game away from a station
- Status: Fixed
- Reported by: found while checking Taylor's question ("what if my ship dies on the far side of an area?")
- Area: Escape pod
- Problem: at a place with no station (wrecks, ore fields, gates and so on), switching the escape pod to autopilot crashed the flight screen, because autopilot looked for a home station that isn't there.
- Fix: pod autopilot now gets clear of enemy guns and then sits still to save charge. The ending message no longer says "before you reached Taylor's Rest" when there was no station to reach.

## 2026-12-03 · Escape pod can't be saved away from a station
- Status: Fixed
- Reported by: Taylor (question)
- Area: Escape pod
- Problem: the pod only survived by flying to a station in the same place. Everywhere else (most of the map) it drifted until its 300 seconds of air ran out, so ejecting there always lost the crew. The air countdown wasn't even shown there.
- Fix: away from a station, ejecting turns on a rescue beacon. A tug picks you up after 2 minutes (it charges 10 scrap if you have it), so stay alive and out of their guns. Or tap Jump (next to your ship card) to jump home on the pod battery: it needs 8 charge, takes 30 seconds with the thrusters off, and a hit breaks the charge. The air, rescue and jump countdowns now show above the bottom buttons.

## 2026-12-03 · Escape pod battery went flat in 12 seconds and did nothing
- Status: Fixed
- Reported by: Taylor (screenshot after ejecting)
- Area: Escape pod
- Problem: every escape pod lost 1 charge a second whatever you did, so it showed "Power failure" 12 seconds after you ejected. The battery didn't run anything a pod has, and the warning talked about shields the pod doesn't have.
- Fix: the pod battery now runs the pod's thrusters. Sitting still costs nothing; pushing costs charge. When it's flat you can still turn (the gyro is free) but you can only drift, and you get a "battery low" warning first. Autopilot gets home on a few charge out of 12. Air (300 seconds) is still how long you live. A Pod battery module adds 30 charge, so it's worth fitting now.

## 2026-12-03 · Tractor felt like it was pushing the ship
- Status: Fixed
- Reported by: Taylor (Duel vs Atlas, salvaging)
- Area: Salvage
- Problem: with a wreck in the tractor beam, turning felt like something was shoving the ship around. The beam never pushed the ship. Two things made it feel that way: the wreck was yanked round to your nose and whipped across the screen as you turned, and turning on the spot made the ship itself slide off a few metres a second.
- Fix: the wreck now swings round to your nose slowly when you turn, and turning on the spot no longer makes the ship drift (see the next entry). Both have sliders in the dev Tune panel (Salvage: Tractor swing speed; Flight: Turn-hold).

## 2026-12-03 · Turning on the spot made the ship drift
- Status: Fixed
- Reported by: found while checking the tractor report above
- Area: Flight
- Problem: spinning in place with grip on left most ships sliding at about 5 to 7 m/s once the turn stopped, mostly forwards or backwards, which grip doesn't correct.
- Fix: with grip on and your hands off the move controls, the ship now holds the speed it had before the turn: a spin on the spot ends where it started. Coasting and turning while moving work as before.

## 2026-12-03 · No way to switch the tractor off when the hold was full
- Status: Fixed
- Reported by: Taylor
- Area: Salvage
- Problem: once the cargo hold was full the beam kept holding the wreck, and there was no button to let it go.
- Fix: the beam lets the wreck go by itself when nothing left on it fits in your hold, and says so. A new Tractor button next to Hold switches the beam off and on; it reads "Tractor: hold full" when there's no room. Drop something from Hold and the beam grabs again.

## 2026-12-03 · Start screen title cut off on sideways phones
- Status: Fixed
- Reported by: found in testing
- Area: Phone layout
- Problem: on a sideways phone the start screen was taller than the screen and its top, including the DRIFT title, sat above the edge where you couldn't scroll to it.
- Fix: the start screen scrolls from the top now, so the title and every button can be reached.

## 2026-12-03 · Lock and Autopilot often ignore taps on phones
- Status: Fixed
- Reported by: Taylor (older Android phone)
- Area: Controls
- Problem: Lock, Autopilot, X-ray, Follow, zoom and the Auto switches only answered a full "click". Phone browsers drop that click when another finger is on the screen (your thumb on the stick) or when the finger slides a little, so taps went missing mid-fight. Fire and Boost were fine because they react on touch-down.
- Fix: those buttons now act on the tap itself, whatever your other thumb is doing, and a small slide still counts. Weapon group buttons forgive more wobble before they switch to aiming. Bottom buttons on short phones are a bit taller. Checked with a test that holds one finger on the stick while tapping with another.

## 2026-12-03 · Autopilot button half hidden under LOCK
- Status: Fixed
- Reported by: found while checking the report above
- Area: Phone layout
- Problem: on phones about 800 px wide, the bottom bar ran under the LOCK button. Only "Autopi" showed, and tapping the middle of the button hit empty space.
- Fix: Autopilot now leads the bottom bar on touch screens, and the zoom readout is shorter on short phones, so Autopilot, zoom, Follow and X-ray all fit. Checked at six common phone sizes.

## 2026-12-02 · Thrusters were doubled for every ship, AI included
- Status: Watching
- Reported by: Claude (side effect of the flight fix below)
- Area: Balance
- Problem: stronger thrusters also make every ship turn faster, enemies too. Nobody has checked yet whether fights still feel fair.
- Fix: waiting for a balance pass. Taylor can now try values himself with the dev Tune panel.

## 2026-12-02 · Ships drift "like a balloon in the wind"
- Status: Fixed
- Reported by: Carson (tester, Android)
- Area: Flight
- Problem: ships slid sideways for a long time after a turn and felt floaty.
- Fix: thrusters push twice as hard, so starters kill a slide about twice as fast. Grip has a strength slider in the Flight panel.

## 2026-12-02 · Enemy leaves range before the shots land
- Status: Fixed
- Reported by: Carson (tester, Android)
- Area: Weapons
- Problem: by the time a burst arrived the enemy was often out of range, and holding a lock was hard work.
- Fix: lock range is 15% longer. The light gun fires a near-steady stream instead of short bursts. Each weapon group has an Auto switch that fires at your lock every reload while you fly. Locked shots already lead the target.

## 2026-12-02 · Flight screen overlaps on iPhone (Safari, sideways)
- Status: Fixed
- Reported by: a tester on iPhone (via Taylor)
- Area: Phone layout
- Problem: with Safari's address and tab bars, a sideways iPhone leaves about 280 px of height. The cards, buttons and speed dial piled on top of each other, and the speed dial covered Eject.
- Fix: a compact layout for short screens: smaller cards, Eject beside your ship card, minimap beside the contact card, speed dial beside the stick, Lock and Boost on one row. Tip: Add to Home Screen gives the game more room.

## 2026-12-02 · Survey buttons covered the questions
- Status: Fixed
- Reported by: found in testing
- Area: Survey
- Problem: on a sideways phone the pinned Send buttons hid the questions behind them.
- Fix: the Send buttons sit at the end of the survey now. Wide screens show the answers in two columns.

## 2026-12-02 · iPhone page zooms in on pinch or double-tap
- Status: Fixed
- Reported by: testers (via Taylor)
- Area: Phone layout
- Problem: Safari zoomed the whole page, and you had to zoom back out before you could play.
- Fix: the page no longer zooms on pinch, double-tap or when a text box gets focus. Pinching the map still zooms the map.

## 2026-12-02 · Readme too long, no idea where to start
- Status: Fixed
- Reported by: testers (via Taylor)
- Area: Getting started
- Problem: the tester notes were long, and new players landed in the shipyard without knowing what to do.
- Fix: a 30-second readme (four numbered steps) and a "Start here: first flight" card on the start screen that puts you in a ready fighter against one easy enemy.

## 2026-12-02 · Downloaded game file won't run on iPhone
- Status: Fixed
- Reported by: testers (via Taylor)
- Area: Getting started
- Problem: iPhones can't open a downloaded HTML game file.
- Fix: the game lives at a web link (https://7178543-collab.github.io/drift/), which always has the newest build. Nothing to download.

## 2026-12-02 · Can't find how to fire
- Status: Fixed
- Reported by: Carson (tester)
- Area: Weapons
- Problem: Carson couldn't find how to shoot. He was most likely in the Mole, which had no guns at all.
- Fix: every fight opens with a "To shoot" hint for touch or keyboard, and the buttons read "Fire G1". The Mole and the Gopher now carry a pair of light guns, so every ship can fight back.

## 2026-12-02 · Fuel was never used up
- Status: Fixed
- Reported by: ChatGPT (ship review)
- Area: Systems
- Problem: the Fuel number never went down in flight, so range was meaningless.
- Fix: generators burn fuel while they run. Watch the Fuel bar; refill at the Store (a free top-up if you're broke).

## 2026-12-02 · Heat label could show "NaN"
- Status: Fixed
- Reported by: found while building fuel
- Area: Display
- Problem: the heat readout could show NaN instead of a number.
- Fix: it always shows a number now.

## 2026-12-02 · Salvagers and mining lasers used no power
- Status: Fixed
- Reported by: ChatGPT (heat retest)
- Area: Systems
- Problem: tools listed a power cost but never actually drew it, so they were free to run.
- Fix: they use power while they work and pause in a brown-out. The Mole's Mining kit brings two solar panels to run its lasers.

## 2026-12-02 · Starter ships melt down after losing one radiator
- Status: Fixed
- Reported by: ChatGPT (heat reviews)
- Area: Ships
- Problem: Sparrow S, Shrike, Mole, Mule and Swift ran hot, and losing a single radiator in a fight could melt them down.
- Fix: all five rebuilt around cooling (fuel generators instead of reactors, two radiator fins, a cooler and a heat sink). They run far cooler, survive losing a radiator, and can all brake.

## 2026-12-02 · No ammo and no scrap meant no refill
- Status: Fixed
- Reported by: Claude
- Area: Store
- Problem: with 0 rounds and 0 scrap you couldn't buy ammo, so you were stuck.
- Fix: if you can't afford the minimum charge, the Store tops your racks up to 50 rounds for free.

## 2026-12-02 · Gopher runs hot under sustained fire
- Status: Watching
- Reported by: Claude (after giving it guns)
- Area: Ships
- Problem: the Gopher peaks at 180 heat in two minutes of steady fire, and the shipyard shows a power warning.
- Fix: not changed yet. It isn't a starter ship; queued for a review.

## 2026-12-01 · Some ships got zero radiators
- Status: Fixed
- Reported by: ChatGPT
- Area: Ships
- Problem: Mole, Mule and Swift filled their bay so tightly that no radiator could fit, so they had no cooling at all.
- Fix: the fitter slides the ship to make room. They all get radiators now (and were later rebuilt anyway).

## 2026-12-01 · Autopilot hard to turn off
- Status: Fixed
- Reported by: Taylor
- Area: Controls
- Problem: getting out of autopilot took several taps through a menu.
- Fix: one tap turns it on, one tap turns it off. A separate button changes the autopilot mode.

## 2026-12-01 · Reactor could shut down with flat batteries
- Status: Fixed
- Reported by: ChatGPT
- Area: Systems
- Problem: the safety check looked at battery size, not charge, so you could shut the reactor down and leave the ship dead.
- Fix: it checks the actual charge.

## 2026-11-30 · Shipyard taps missed or landed in the wrong spot
- Status: Fixed
- Reported by: Taylor
- Area: Shipyard
- Problem: a small finger wobble cancelled a tap, parts landed off the finger, and on a sideways phone you couldn't see why a tap failed.
- Fix: wobble is forgiven, parts are placed centred on the finger, and a failed tap pops up the reason.

## 2026-11-30 · Custom thrusters pushed in directions they had no ports for
- Status: Fixed
- Reported by: ChatGPT (audit)
- Area: Modules
- Problem: a thruster designed with one port still pushed all four ways, and rounding gave designed parts a small free boost.
- Fix: designed thrusters push only where they have ports, and parts keep their exact numbers.

## 2026-11-30 · Multi-barrel guns made too little heat
- Status: Fixed
- Reported by: ChatGPT
- Area: Gun yard
- Problem: heat from a multi-barrel volley was counted once instead of once per barrel.
- Fix: it counts every barrel.

## 2026-11-29 · Shots lost when you let go during a reload
- Status: Fixed
- Reported by: Taylor
- Area: Weapons
- Problem: releasing a weapon group while it was still reloading dropped the shot and just flashed "Reloading". With auto-fire on, that was most releases.
- Fix: the shot is queued. The button flashes "Queued" and fires at your circle as soon as the guns are loaded.
