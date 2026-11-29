# DRIFT: 30 random events

Status: proposed content and tuning for Taylor's approval.
Source of agreed constraints: docs/direction.md, section 4.
This document does not implement events or decide the AFK income ratio.

## Shared rules

The rules below apply to every row. A row cannot override zone safety,
warning time, event frequency, or escape-pod protection.

### Scheduling and chance — proposed starting values

- One scheduler per player, shared by their ship and controlled drones.
  Additional drones do not create additional event rolls.
- Make one eligibility check every 20 minutes of deployed play.
  Docking, changing zones, switching ships, or reconnecting does not reset it.
- At a check, roll a 50% chance of offering one event. Otherwise offer none.
- Filter rows by the current zone, trigger, available interaction support,
  required equipment, reachable objectives, and applicable safety rules.
- Select one eligible row using its relative weight. All initial weights
  are 1: with N eligible rows, each has a conditional chance of 1/N.
  Thus a particular eligible row has a 0.5/N chance at that check.
- Do not roll separately for every row. At most one event can result.
- No new event while an earlier event is unresolved. Never queue missed
  events or create a burst of encounters when someone returns.
- A started event consumes the same interval whether completed, ignored,
  escaped, or failed. No instant reroll after changing equipment.
- These are initial tuning proposals, not an agreed income target.

### Warnings, responses, and expiry

- Every event displays its objective, countdown, relevant contact or area,
  and consequence. Threat warnings use both HUD and scanner indicators;
  a specialist scanner is not required to receive the warning.
- Threats cannot steal, fire, jam, ram, or damage anything before the
  entire stated warning window expires. They cannot begin already attached.
- Threat warning windows are 30–60 seconds. All lethal rows below use 60.
- Acknowledging a warning alone is not a successful response.
- Rewards require a deliberate command issued after the event begins,
  followed by the physical action listed in the row. Passive drone orders
  and merely remaining nearby do not collect event rewards.
- A manually commanded drone may complete an appropriate recovery or
  mining action; all rewards still belong to the same event budget.
- Reward windows are acquisition deadlines. Secure the target, finish
  the specified scan, or complete the specified extraction before expiry.
  A missed opportunity gives no reward and causes no concealed punishment.
- A secured tow or rescued passenger may be delivered afterwards.
  Do not despawn a target already secured by the player.
- Offer objectives only within a reachable distance for the permitted
  responder and its equipment. Offer equipment-specific events only when
  that equipment is available. Do not invent teleporting recovery.
- All distances use the game's existing scale: 1 tile = 4 m.

### Zone safety and bounded losses

- Safe: no event-generated attacks, theft, damage, or crew deaths.
  Ignoring an event only forfeits its opportunity.
- Low: scavengers take loose resource cargo, one unit at a time.
  They never take fitted modules, blueprints, mission items, passengers,
  or crew, and never damage ships or drones.
- For low-risk theft rows, freeze the eligible cargo value at warning time.
  The encounter's total theft is capped at the lesser of 3 resource units
  or 5% of that value. Skip units that would exceed this cap.
  If no unit qualifies, that theft row is ineligible.
- Theft cannot begin before the warning expires. Subsequent attempts are
  at least 20 seconds apart. Scavengers leave after 120 seconds of activity
  or after reaching the cap, whichever comes first.
- Driving a scavenger away prevents further attempts; stolen cargo is
  recovered only if physically recovered. Never award duplicate cargo.
- High: warned pirates can destroy an unattended ship. Encounter strength
  comes from the zone's published threat budget, not an unseen counter
  built specifically to defeat the player's secret design.
- Provide at least one initially open escape route. Do not start event
  threats during an existing fight or another immediate forced hazard.
- Pirate groups stop pursuit after 180 seconds of hostile activity if the
  encounter has not ended earlier. They do not receive endless reinforcements.
- Event-generated threats never pursue into safe space.
- Event-driven ship destruction must eject surviving crew into protected
  escape pods. Event enemies cannot target, loot, capture, or damage those
  pods. Lethal event rows remain disabled until this protection is implemented
  consistently; do not make safety depend on silently losing a dice roll.

### Rewards and economy — proposed calibration

- R is a fixed reference value: 60 seconds of net resource production by
  a developer-selected baseline mining fit under standard conditions.
- Calibrate R from that reference, not from the triggering player's wealth,
  fitting, cargo, or recent income. Revisit it when production balance changes.
- Values below are maximum gross event payouts, before the player's actual
  travel, fuel, ammunition, or repair costs. They are tuning targets.
- Resource rewards occupy real cargo capacity. Credits are paid only by
  an identified NPC contract or station service, with a finite event budget.
- Every object and payout has one event identity. Recovery, delivery, salvage,
  and bounty payments share the row's total cap; none can be claimed twice.
- Recovering the player's stolen cargo is restitution, not a fresh reward.
- Stock salvage reveals no other player's blueprint. Rescue passengers
  are NPCs, not free additions to the player's permanent crew.
- Value unclaimed material at the same reference prices used for R.
  Unclaimed material does not turn automatically into credits.
- These payouts do not establish the overall active-versus-AFK income ratio.

## Event table

Weights are relative selection weights after the shared 50% event roll.
Each ID is stable; names and flavour text may change without changing identity.

| Trigger | Zone risk | Chance | Response window | What counts as a response | Reward or loss |
| --- | --- | --- | --- | --- | --- |
| S01 — Loose change: near a freight lane, a split container releases an intact resource canister; free cargo space required. | safe | Weight 1 | 60 s to recover | Select the canister, approach, and complete a scoop or cargo-transfer action. | Resource cargo worth up to 0.5R; ignored canister leaves sensor range. |
| S02 — Drifting cargo hull: a derelict carrying refined ore crosses the local lane; tractor or hitch required. | safe | Weight 1 | 60 s to secure | Manually target and attach the tractor or hitch before the hull drifts away; deliver to the marked recycler. | Ore or recycler payment, combined cap 1R; no reward for an unsecured hull. |
| S03 — Distress beacon: a civilian lifeboat requests recovery; rescue-transfer capability required. | safe | Weight 1 | 60 s to secure | Approach, accept the rescue, and complete passenger transfer; deliver to the marked station. | Station rescue payment up to 1R; if ignored, an NPC patrol rescues it instead. |
| S04 — Survey glint: a prospector marks a short-lived mineral reflection; scanner required. | safe | Weight 1 | 60 s to scan | Select the marked rock and complete a scan from within the displayed range. | NPC survey payment up to 0.5R; no automatic mining or lasting yield bonus. |
| S05 — Towline trouble: a service tug loses its unmanned load; tractor or hitch required. | safe | Weight 1 | 60 s to attach | Accept the recovery request, attach to the load, and bring it to the waiting tug. | Tow payment up to 1R; load ownership remains with the tug. |
| S06 — Quiet black box: a decommissioned courier releases its recorder during disposal. | safe | Weight 1 | 60 s to recover | Select and recover the recorder, then deliver it to the issuing station. | Archive payment up to 0.75R; contents disclose no player designs or private information. |
| S07 — Fuel courtesy: a stranded courier offers to buy a specified amount of fuel; spare transferable fuel required. | safe | Weight 1 | 60 s to transfer | Accept the displayed quantity and price, approach, and confirm the transfer. | Payment covers the reference value of transferred fuel plus a premium up to 0.5R; no automatic deduction. |
| S08 — Clean salvage: a recycler authorizes removal of one marked bracket from an inert frame; salvager required. | safe | Weight 1 | 60 s to extract | Select the marked bracket and complete the salvage action. | Raw materials worth up to 0.75R; frame has no reactor, trap, or hidden hostile. |
| S09 — Calibration pass: a station survey buoy requests a reading from a marked position; scanner required. | safe | Weight 1 | 60 s to record | Move into the displayed sampling area and explicitly activate the scan. | Service payment up to 0.5R; no penalty for declining. |
| S10 — Lost tool crate: a maintenance tender broadcasts a nearby crate's identification code. | safe | Weight 1 | 60 s to recover | Identify and recover the marked crate, then return it to the tender. | Return payment up to 0.75R; the tools are not separately awarded. |
| L01 — Hold picker: while carrying eligible resource cargo, one scavenger approaches the hold. | low | Weight 1 | 45 s warning | Leave its marked interception area before contact, or target and repel the scavenger. | Failure permits one-unit theft attempts under the shared cap; no hull or crew damage. |
| L02 — Tail shadow: while hauling resources, a scavenger matches course behind the ship. | low | Weight 1 | 60 s warning | Break the marked rendezvous by changing course or speed, or drive the contact away. | Failure permits capped one-unit theft attempts; changing course does not automatically restore stolen cargo. |
| L03 — Drone snatcher: a returning cargo drone carrying eligible resources attracts a scavenger. | low | Weight 1 | 60 s warning | Manually recall and dock the drone, redirect it outside the interception area, or repel the scavenger. | Theft can affect that drone's loose resources only, under the shared cap; the drone cannot be damaged or captured. |
| L04 — False collector: a scavenger broadcasts an obviously unverified cargo-collection request and approaches. | low | Weight 1 | 45 s warning | Decline and leave the contact's approach area, or repel it; merely closing the message does not move the ship. | No cargo transfers through the message. Ignoring the physical approach permits capped one-unit theft attempts. |
| L05 — Split ore pod: near a worked asteroid, an abandoned ore pod starts drifting away. | low | Weight 1 | 60 s to recover | Select and scoop the pod or direct a capable drone to recover it. | Ore worth up to 1R; ignore it and the opportunity expires without a second threat event. |
| L06 — Last claim: an NPC prospector broadcasts a shallow seam before leaving; mining equipment required. | low | Weight 1 | 60 s to extract | Manually select the marked seam and extract its finite resource deposit. | Extracted ore worth up to 1.25R; unmined deposit becomes inaccessible after the window. |
| L07 — Cold engine: an inert wreck exposes a removable drive casing; salvager required. | low | Weight 1 | 60 s to extract | Approach and complete salvage on the marked casing. | Materials worth up to 1.25R; no fitted engine or secret blueprint is awarded. |
| L08 — Broken beacon: a survey probe requests its recorder be recovered before it drifts beyond contact. | low | Weight 1 | 60 s to recover | Select and recover the recorder, then deliver it to the issuing NPC survey office. | Delivery payment up to 1R; old survey data grants no permanent resource spawn. |
| L09 — Slow tumble: a refined-material crate rotates beyond ordinary scoop alignment; tractor or hitch required. | low | Weight 1 | 60 s to secure | Manually attach the tractor or hitch, then recover the secured crate. | Refined material worth up to 1.5R; no reward from unattended proximity. |
| L10 — Short tow: a disabled NPC miner requests a tow to a nearby service buoy; towing capability required. | low | Weight 1 | 60 s to attach | Accept the contract, attach the tow, and deliver the miner to the marked buoy. | Tow payment up to 1.5R; if ignored, the miner arranges other help rather than dying. |
| H01 — Pirate approach: a hostile raider enters scanner range while the player is deployed. | high | Weight 1 | 60 s warning | Exit the displayed interception area through an open route, or actively engage the raider after choosing to stay. | Ignoring can lead to ship destruction after the warning; protected pods preserve surviving crew. Pirate salvage capped at 1R. |
| H02 — Cargo ultimatum: a pirate demands a displayed amount of eligible resource cargo. | high | Weight 1 | 60 s warning | Escape, fight, or explicitly confirm the demanded transfer before expiry. Demand is capped at 10% of eligible cargo value measured at warning time. | Payment ends this encounter without an attack; no automatic payment. Ignoring permits a lethal attack. Pirate salvage capped at 1R. |
| H03 — Relay hunter: a pirate approaches the controlling ship of an active drone group. | high | Weight 1 | 60 s warning | Recall drones and leave the interception area, or engage the pirate while retaining a route home. | After warning, ordinary combat may damage the relay and invoke chosen lost-signal orders; no instant scripted module deletion. Salvage capped at 1R. |
| H04 — Mining ambush: a hostile pair announces its approach to a worked asteroid. | high | Weight 1 | 60 s warning | Stop mining and clear the marked interception area, or take a combat position and engage. | After warning, pirates attack and may destroy an unattended ship; no reinforcements. Combined salvage capped at 1.5R. |
| H05 — Lane trap: pirates deploy across part of a travel lane, visibly leaving an escape corridor. | high | Weight 1 | 60 s warning | Steer through the marked open corridor, retreat beyond the encounter boundary, or engage the blockade. | Staying permits lethal combat after warning. No pre-warning warp disruption or invisible barrier. Combined salvage capped at 1.5R. |
| H06 — Unstable asteroid: a scan reveals a rich fragment and clearly marked rupture radius; mining equipment required. | high | Weight 1 | 60 s warning until rupture | Manually extract the finite surface deposit, then leave the danger radius before the countdown ends; leaving immediately is also valid. | Extracted resources worth up to 2R. Remaining in the radius risks visible, distance-based damage and possible ship loss; no damage before expiry. |
| H07 — Freight ghost: a derelict freight hull carrying refined ore crosses a debris corridor; tractor or hitch required. | high | Weight 1 | 60 s to secure | Select and attach to the hull, then deliver it to a marked recycler or recover its cargo. | Combined recovered cargo and hull salvage capped at 2.5R; no surprise pirate spawn or extra event roll. |
| H08 — Fading distress: an NPC escape pod broadcasts a weak rescue signal; rescue-transfer capability required. | high | Weight 1 | 60 s to secure | Approach and complete rescue transfer, then deliver the survivors to the marked station. | Rescue payment up to 2R; an ignored pod enters protected emergency transit rather than killing its occupants. |
| H09 — Exposed magazine: an already inert wreck reveals sealed ammunition containers; salvager required. | high | Weight 1 | 60 s to extract | Select the marked containers and complete their salvage operation. | Stock ammunition or materials worth up to 2R; contents are inert during recovery and reveal no player blueprint. |
| H10 — Survey cache: a damaged NPC probe exposes a valuable recorder before drifting beyond range. | high | Weight 1 | 60 s to recover | Manually target and recover the recorder, then deliver it to the issuing survey office. | Payment up to 2R; no permanent map unlock, infinite resource marker, or automatically granted credits. |

## Shared implementation needs

This is content for a reusable event system, not a request for thirty
event-specific scripts. Rows should map to common trigger, objective,
warning, encounter, and reward definitions.

Required common capabilities:

- Persistent scheduler, eligibility filters, weighted selection, and one
  active event identity per player across their controlled fleet.
- HUD/scanner warning markers and authoritative countdowns.
- Range-based recovery, explicit cargo transfer, scan completion, extraction,
  tractor/hitch attachment, delivery, and rescue transfer.
- Finite resource deposits and uniquely owned event cargo.
- Scavenger approach, sequential theft, cargo caps, retreat, and restitution.
- Pirate approach, delayed aggression, escape boundaries, finite pursuit,
  zone-budget encounter selection, and safe-zone exclusion.
- Protected escape-pod handling before enabling any lethal event.
- One finite payout ledger covering cargo, salvage, and contract payments.

Keep rows requiring unavailable capabilities disabled. Do not replace a
missing physical interaction with a button that immediately awards loot.

The table describes intended behavior; Claude should map it onto the agreed
event schema when that schema exists. Taylor still decides the scheduler
values, payout calibration, encounter budgets, and overall AFK economics.