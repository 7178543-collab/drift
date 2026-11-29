# DRIFT: 30 random events — v2

Sources: docs/direction.md section 4, HANDOFF.md review, and index.html PARTS.
Frequency is decided by Taylor. Event content and payout calibration remain
proposals. This file neither implements events nor sets the AFK income ratio.

## Changes from v1

- Use an eligibility check every 15 minutes with a 75% event chance.
- Replace the recovery/delivery activities in S02, S03, S05, S06, S10,
  L05, L08, L09, L10, H08, and H10: eleven changed activities.
- Add formation flying, signal triangulation, decoding, a power-routing
  puzzle, an exclusive wreck choice, precision mining, a visibly signalled
  trade trap, and two 60-second defence objectives.
- Safe reward caps are now 1.5–2R. High reward caps are 2.5–3R.
- Add current-part compatibility to every row.
- Preserve event IDs for review and references. Existing instances must
  retain their original rules; apply v2 only to newly created events.

## Shared rules

These rules apply to every row. Rows cannot override zone safety, warning
time, frequency limits, or protected escape pods.

### Scheduling and chance

- Decided by Taylor: check every 15 minutes of deployed play, with a 75%
  chance of one event. With continuously eligible checks, the expected
  interval is 15 / 0.75 = 20 minutes. This is an average, not a guarantee.
- One scheduler per player, shared across their ship and controlled drones.
  More drones do not create more rolls.
- Preserve accumulated deployed time through docking, ship changes, zone
  changes, and reconnects. Docked time does not advance deployed time.
- At a scheduled check, first filter rows by zone, trigger, equipment,
  implemented interactions, reachable objectives, and safety requirements.
- If an event is already active or no rows qualify, skip that check.
  Otherwise roll once at 75%; failure creates no event.
- On success, select one eligible row by relative weight. All initial
  weights are 1. With N eligible rows, each has selection probability 1/N
  after a successful roll, or 0.75/N at an otherwise eligible check.
- Do not roll 75% separately for every row.
- Never queue missed checks, perform catch-up rolls, or offer a replacement
  immediately after a declined, completed, escaped, or failed event.
- Switching zones or equipment cannot force a fresh check.
- Active encounters and eligibility gaps can make the observed average
  interval longer than 20 minutes.
- The frequency decision does not settle the active-versus-AFK income ratio.

### Warnings, responses, and deadlines

- Show the objective, countdown, target or area, and consequence clearly.
  Threat warnings use both HUD and contact markers. No specialist scanner
  is required to receive a threat warning or see a trap's mandatory clues.
- No event threat may steal, fire, jam, ram, or damage anything until its
  entire warning expires. Threats cannot start already attached.
- Threat warnings are 30–60 seconds. Every potentially lethal event below
  gives 60 seconds.
- Starting an optional interaction never shortens a threat warning.
- Clicking acknowledgement alone is not a successful response.
- Rewards require a command issued after the event begins and completion
  of the specified objective. Existing passive drone orders do not qualify.
- A manually commanded drone may perform an appropriate supported task,
  but its payout remains inside the player's single event budget.
- Recovery deadlines require securing the object before expiry. A secured
  tow or item may be delivered afterwards; do not despawn secured property.
- Scans, puzzles, mining actions, and choices must finish within their
  stated deadlines. Defence objectives have separately stated warning and
  defence phases; they are not limited to 60 seconds total.
- Failed reward-only events grant nothing and have no hidden penalty.
- Offer objectives only when the permitted responder can reach them and
  complete the required action in time.
- Display every required range, hold duration, tolerance, and power cost
  before acceptance. Do not invent these thresholds after the player starts.
- All world distances use the existing scale: 1 tile = 4 m.

### Fairness and bounded losses

- Safe: no event-generated attacks, theft, damage, or crew deaths.
  Ignoring or failing an event only loses the opportunity. A failed puzzle
  closes its hatch; it never explodes.
- Low: scavengers steal loose resource cargo one unit at a time. They never
  steal fitted modules, blueprints, mission items, passengers, or crew.
  Event actors do not damage ships or drones in low-risk rows.
- For low-risk theft, record eligible cargo value at warning time. Permit
  at most 3 units, and total stolen value must not exceed 5% of that value.
  Both caps apply. Skip any unit that would exceed the value cap.
- A theft row is ineligible if no cargo unit can be taken within those caps.
- Theft attempts occur only after the warning, at least 20 seconds apart.
  Scavengers leave after 120 seconds of activity or reaching the cap.
- Repelling a scavenger stops future attempts. Already stolen cargo returns
  only through physical recovery and cannot be duplicated.
- High: warned pirates may destroy an unattended ship. Select opponents
  from the published zone threat budget, not a hidden counter-fit tailored
  to the player's secret build.
- Leave an initially open escape route. Do not introduce threat events
  during an existing fight or another immediate forced hazard.
- Pirate pursuit lasts at most 180 seconds after hostility begins.
  No endless reinforcements. Event enemies do not follow into safe space.
- Event-driven ship loss ejects surviving crew into protected escape pods.
  Event enemies cannot damage, capture, loot, or target those pods.
- Disable lethal events until the shared protected-pod behavior works
  consistently for player and relevant NPC crew.
- Defence contracts are optional. Leaving forfeits the contract reward;
  it does not add a fine or summon a punitive second wave.
- If event enemies fail to spawn or path correctly, abort a defence event
  without awarding a completion payment or penalizing the player.

### Rewards and economy

- R is the fixed reference value of 60 seconds of net resource production
  by a developer-selected baseline mining fit under standard conditions.
- Do not derive R from the player's wealth, cargo, fitting, or recent income.
- Safe caps: 1.5–2R. Low opportunity caps: 1.75–2.25R.
  High reward caps: 2.5–3R. These are proposed tuning values, not guaranteed
  profit or a decision about total hourly earnings.
- Payout caps cover combined resource, salvage, contract, and bounty value.
  Actual travel, ammunition, fuel, and repair costs reduce net profit.
- For a purchase of the player's goods, reimbursement of the goods'
  reference value is separate from the stated service premium. The premium
  is the event reward; the player does not keep the sold goods.
- Resource rewards require real free cargo space. Never convert excess
  cargo automatically into credits.
- Credits come from an identified NPC buyer, employer, or station service
  with a finite budget reserved for that event.
- Each object, choice, and payout uses one event identity. Completing
  several stages or using several ships does not multiply the reward.
- Recovered stolen cargo is restitution, not a new reward.
- Salvage never reveals another player's blueprint or provides free named
  crew. Use stock materials and stock equipment data.
- A choice between targets permits one claim only. The unchosen target is
  assigned to an NPC or leaves; it cannot become a second free claim.
- Avoid rewards for cosmetic button presses alone. Choices and puzzles
  must accompany an in-world scan, extraction, position hold, or energy use.

## Meaning of "Works with current parts?"

This is equipment compatibility, not a claim that the event runs today.

- yes: the required player hardware is represented in the current PARTS
  list, or the action needs only ordinary flight and an event interaction.
- no: the intended action needs missing hardware, such as a tractor/hitch,
  external power coupler, or drone transmitter and receiver.
- Every row still requires its event handlers, objectives, UI, and payout
  ledger. A yes does not bypass the protected-pod gate for lethal events.
- A cargo hold is storage, not proof that a scoop or transfer system is
  implemented. Generic nearby cargo transfer must be supplied by the event
  interaction system before cargo-recovery rows are enabled.
- A battery and engineering station do not imply external power transfer.
  S02 is therefore no until a suitable coupler exists.

Relevant current definitions checked in index.html:

| Capability | Current PARTS keys | Limitation |
| --- | --- | --- |
| Flight and manoeuvring | drive, rcs | Use actual ship acceleration and turning capability. |
| Stock weapons | lgun, hgun, missile, spinal, bomb | Do not assume a nonlethal mode or unlimited ammunition/power. |
| Scanning | scanner | Event-specific scan objectives still need implementation. |
| Mining | miner | Finite deposits and targeted extraction still need event support. |
| Salvage | salv | Defined in PARTS; working salvage interactions are not established by that fact. |
| Storage | cargo, tank | Cargo/fuel transfers still need explicit interaction support. |
| Power and engineering | gen, nuke, batt, engpost | No current external power-transfer part. |
| Electronic warfare | jammer | Breaks locks; do not treat it as a universal communications transmitter. |
| Hangar | hangar | Does not provide missing drone-control communications. |

## Event table

Every Weight 1 is a relative weight after the shared 75% event roll.

| Trigger | Zone risk | Chance | Response window | What counts as a response | Reward or loss | Works with current parts? |
| --- | --- | --- | --- | --- | --- | --- |
| S01 — Loose change: a freight container releases an intact resource canister; cargo space required. | safe | Weight 1 | 60 s to recover | Select the canister, approach, and complete the nearby cargo transfer. | Resource cargo up to 1.5R; missed canister drifts away. | yes |
| S02 — Stuck service hatch: an inert maintenance vault requests external power; coupler and sufficient stored energy required. | safe | Weight 1 | 60 s to solve and open | Connect the external coupler and route power through a displayed three-switch circuit to the latch, keeping the indicated load below its limit; complete the priced energy transfer. | Vault cargo up to 2R; failure leaves the hatch shut, with no damage. Energy already supplied is not refunded. | no |
| S03 — Distress triangulation: a civilian's transmitter is fading; scanner required. | safe | Weight 1 | 60 s to locate | Take scanner bearings from two marked, reachable positions and identify the intersection; an NPC rescue tug handles the pickup. | Rescue-service payment up to 2R; if ignored, another survey vessel locates the civilian. | yes |
| S04 — Survey glint: a prospector requests verification of a mineral reflection; scanner required. | safe | Weight 1 | 60 s to scan | Approach the marked rock and complete an explicit scan within its displayed range. | Survey payment up to 1.5R; no automatic ore or lasting yield bonus. | yes |
| S05 — Formation calibration: a service tug needs a moving sensor reference; drive and rcs required. | safe | Weight 1 | 60 s total | Accept and match the tug's speed and heading inside its marked offset zone for 20 continuous seconds; drifting out resets the hold timer. | Service payment up to 1.75R; missed alignment only forfeits payment. | yes |
| S06 — Damaged recorder: a decommissioned courier's exposed recorder broadcasts corrupted packets; scanner required. | safe | Weight 1 | 60 s to decode | Scan in range, then arrange three received fragments using visible timestamps and checksums; transmit the verified sequence from the scan area. | Archive payment up to 1.75R; wrong sequences can be retried until expiry and reveal no player secrets. | yes |
| S07 — Fuel courtesy: an NPC courier buys a displayed fuel quantity; tank and spare fuel required. | safe | Weight 1 | 60 s to transfer | Accept the exact quantity and price, approach, and explicitly confirm the transfer. | Reimbursement for fuel plus a premium up to 1.5R; no automatic fuel deduction. | yes |
| S08 — Clean salvage: a recycler offers one marked bracket from an inert frame; salv and cargo space required. | safe | Weight 1 | 60 s to extract | Select the bracket and finish its physical salvage operation. | Materials up to 1.75R; no hidden reactor, trap, or hostile. | yes |
| S09 — Calibration pass: a station buoy needs a reading from a specific position; scanner required. | safe | Weight 1 | 60 s to record | Enter the sampling area and explicitly complete the scan while holding position. | Service payment up to 1.5R; declining has no cost. | yes |
| S10 — Two wrecks, one claim: a recycler offers either bulky alloy or compact electronics from two inert wrecks; scanner, salv, and cargo required. | safe | Weight 1 | 60 s to choose and extract | Scan the manifests, compare displayed volumes and values, choose one wreck, and finish salvage on its marked cache. | Either choice offers up to 2R; only the chosen cache is claimable. The choice is cargo efficiency versus material preference, not a hidden trap. | yes |
| L01 — Hold picker: eligible resource cargo attracts a scavenger. | low | Weight 1 | 45 s warning | Fly beyond the marked interception boundary or actively repel the contact before it reaches the hold. | After warning, capped one-unit theft attempts; no hull or crew damage. | yes |
| L02 — Tail shadow: a scavenger matches a loaded ship's course. | low | Weight 1 | 60 s warning | Change course or speed enough to break the displayed rendezvous, or actively drive the scavenger away. | Ignoring permits capped one-unit theft attempts; manoeuvring does not automatically return already stolen cargo. | yes |
| L03 — Drone snatcher: a returning resource drone attracts a scavenger; functioning controlled drone required. | low | Weight 1 | 60 s warning | Manually dock the drone, redirect it outside the interception area, or repel the contact. | Only that drone's loose resources are exposed to the shared theft cap; no drone damage or capture. Requires missing drone-control communications. | no |
| L04 — False collector: an unverified cargo-collection request accompanies an approaching scavenger. | low | Weight 1 | 45 s warning | Decline and leave its approach area, or repel it; closing the message alone does not stop the approach. | No message-triggered transfer. After warning, physical theft attempts obey the shared cap. | yes |
| L05 — Thread the seam: a prospector identifies a thin ore pocket surrounded by worthless rock; miner and cargo required. | low | Weight 1 | 60 s to extract | Manually target three visibly marked extraction points in the displayed order and complete their mining work; incorrect points consume ordinary mining energy but yield nothing. | Finite ore up to 2R; no delivery and no permanent deposit multiplier. | yes |
| L06 — Last claim: a departing NPC prospector exposes a shallow deposit; miner and cargo required. | low | Weight 1 | 60 s to extract | Select the marked deposit and mine it before the exposed seam becomes inaccessible. | Actually extracted ore up to 1.75R; no payment for unmined reserves. | yes |
| L07 — Cold engine: an inert wreck exposes a removable casing; salv and cargo required. | low | Weight 1 | 60 s to extract | Approach and complete salvage on the marked casing. | Materials up to 2R; no fitted engine or secret blueprint. | yes |
| L08 — Beacon alignment: an NPC survey beacon requests calibration; scanner required. | low | Weight 1 | 60 s to calibrate | Visit three reachable bearing markers in the shown order and take a fresh reading at each; send the combined calibration from the final marker. | Survey payment up to 2R; no recorder pickup, return trip, or permanent map unlock. | yes |
| L09 — Too-good trade: a supposed merchant offers a resource exchange while visible unregistered contacts approach; eligible resource cargo required. | low | Weight 1 | 60 s warning from offer | Read the automatic red flags, reject the trade, and break the marked interception; alternatively approach to inspect and then withdraw. No transfer can be confirmed while its identity remains invalid. | It is a scavenger trap, not a real reward. Ignoring the warning permits capped one-unit theft after 60 s; accepting dialogue never waives the timer or transfers cargo. | yes |
| L10 — Guard the load: an NPC miner requests protection from approaching scavengers; manoeuvring capability required. | low | Weight 1 | 60 s warning, then 60 s defence | Accept before warning expiry; during defence, repeatedly move into the highlighted approach lanes to force scavengers to break off, keeping the NPC's load intact for the full 60 s. | NPC payment up to 2.25R; each lane breach steals one NPC resource unit under the shared cap and fails the full-load objective. No ship damage; leaving gives no payment or fine. | yes |
| H01 — Pirate approach: a hostile raider enters scanner range. | high | Weight 1 | 60 s warning | Leave the interception area through an open route, or actively engage the raider if choosing to stay. | After warning, an unattended ship may be destroyed; protected pods preserve surviving crew. Recoverable pirate salvage up to 2.5R. | yes |
| H02 — Cargo ultimatum: a pirate demands a displayed amount of eligible cargo. | high | Weight 1 | 60 s warning | Escape, fight, or explicitly confirm the demanded transfer. Demand is capped at 10% of eligible cargo value recorded when warned. | Paying ends this encounter without attack; no automatic payment. Ignoring permits lethal combat. Recoverable pirate salvage up to 2.5R. | yes |
| H03 — Relay hunter: a pirate targets the controller of a deployed drone group. | high | Weight 1 | 60 s warning | Recall drones and leave the interception area, or actively defend the controlling ship. | After warning, combat may damage the relay and trigger chosen lost-signal orders; no scripted instant module deletion. Salvage up to 2.5R. Missing drone transmitter/receiver required. | no |
| H04 — Mining ambush: two hostiles approach a worked asteroid. | high | Weight 1 | 60 s warning | Stop mining and clear the interception area, or manoeuvre into a combat position and engage. | After warning, pirates may destroy an unattended ship. No reinforcements; combined recoverable salvage up to 3R. | yes |
| H05 — Lane trap: pirates occupy part of a travel lane while a clear escape corridor remains open. | high | Weight 1 | 60 s warning | Steer through the displayed corridor, retreat beyond the encounter boundary, or actively fight the blockade. | Remaining permits lethal combat after warning; no early warp disruption or invisible barrier. Combined salvage up to 3R. | yes |
| H06 — Unstable asteroid: a scan exposes a rich fragment and marked rupture radius; miner and cargo required. | high | Weight 1 | 60 s warning until rupture | Extract the finite surface deposit, then leave the danger radius before expiry; immediate retreat is also valid. | Extracted ore up to 3R. At expiry, displayed distance-based rupture damage can destroy a ship; no early damage. | yes |
| H07 — Freight ghost: a refined-ore derelict drifts across a debris corridor; tractor or hitch required. | high | Weight 1 | 60 s to secure | Manually attach to the hull, then recover its cargo or deliver the secured hull to the marked recycler. | Combined cargo and hull value up to 3R; no surprise second event. Towing hardware is absent from current PARTS. | no |
| H08 — Hold until jump: a damaged NPC courier requests protection while charging its escape drive; usable weapon and manoeuvring capability required. | high | Weight 1 | 60 s warning, then 60 s defence | Accept before warning expiry; manually engage the announced attackers and keep the courier alive for 60 s of hostile activity while it charges. | Courier payment and any salvage combined up to 3R. Courier jumps on success; failure grants no contract payment. Both sides' surviving civilian/player crew receive protected pods on ship loss. | yes |
| H09 — Exposed magazine: an inert wreck exposes sealed ammunition containers; salv and cargo required. | high | Weight 1 | 60 s to extract | Select the containers and finish salvage before the wreck leaves the reachable area. | Stock ammunition or materials up to 2.5R; no hidden detonation or player-blueprint disclosure. | yes |
| H10 — Silent relay: a survey station offers payment to restore a damaged unmanned relay; scanner required. | high | Weight 1 | 60 s to restore | Scan the relay, identify the healthy channel from displayed signal traces, then hold the marked alignment for 15 continuous seconds while transmitting the selected calibration command. | Station payment up to 2.5R; wrong selections reset calibration without damage. No pickup, delivery, or magical communications hardware: the scanner supplies a local calibration interface only. | yes |

## Shared implementation needs

Use reusable handlers rather than one custom script per event.

### Prototype first with existing hardware

Equipment-compatible candidates with relatively simple objectives:

- S04 and S09: explicit scan within a range or position zone.
- S05: position, heading, and velocity matching with a continuous hold timer.
- L01 and L02: warned approach, escape boundary, bounded resource theft.
- L06: finite timed extraction, once the miner interaction works.
- S08 and L07: timed salvage, once the defined salv part has a working action.

These are development candidates, not assertions that those systems exist.

### Reusable objective handlers

- Scan-at-position, ordered waypoints, continuous position/velocity hold.
- Finite extraction and ordered extraction targets.
- One-of-two exclusive claims with visible manifests.
- Visible-clue sequence puzzle and circuit-routing puzzle.
- Explicit cargo/fuel transfer, recovery, towing, and delivery.
- Signalled deception using existing warnings and interception behavior.
- Timed defence with NPC survival or cargo-integrity conditions.
- Shared failure, expiry, abort, and one-time settlement handling.

Puzzle layouts must be solvable and their clues sufficient. Do not use
hidden random answers, undisclosed timing tolerances, or repeated guessing
as the intended solution. Spawn routes and holding zones must be reachable
by the actual eligible ship.

### Threat and safety handlers

- Shared scheduler and persistent event identity across the controlled fleet.
- Authoritative warning timers with no early hostile effects.
- Scavenger approach, sequential theft, cargo caps, retreat, and restitution.
- Zone-budget pirate selection, escape corridors, bounded pursuit.
- Protected-pod behavior before enabling lethal rows.
- For L10, NPC cargo protection uses an interception/avoidance handler;
  it does not assume nonlethal weapons exist.
- For H08, use a finite announced attacker group. Do not continuously spawn
  stronger enemies to force failure or extend the defence timer.

### Economy and future equipment

- Reserve one finite NPC payment budget per contract event.
- Track claim ownership, unique cargo, actual transfers, and combined payouts.
- Enable S02 only after an external power coupler and safe energy-transfer
  action are available. Do not pretend engpost alone supplies that function.
- Enable H07 only after tractor/hitch hardware and towing are available.
- Enable L03 and H03 only after drone-control communications and associated
  docking/lost-signal behavior exist.
- Keep any row disabled while a required interaction or safety feature is
  missing, even if its equipment compatibility column says yes.

Taylor has decided the 15-minute / 75% schedule. Payout values, objective
difficulty, encounter budgets, and the overall AFK income ratio still need
playtesting and Taylor's decisions.