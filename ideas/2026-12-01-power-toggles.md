# On/off for blocks, and a cooling mix on the starter ships

Taylor, Dec 1, 20:14: "Have a mix of rads and sinks in the starting ship. More in some, less in others, depending on combat level." "Yes shutdown switch on reactor." "I guess we should [have] on and off for all blocks and have different on off times for different blocks depending on their strategic advantage."

Reading taken:
1. Reactor switch now (built): button in the Heat card, 10 s to spool up, 3 s to shut down, no waste heat while off. Refuses when it would leave the ship with no power at all (a ship with no batteries and no other generator).
2. Every block that can sensibly run gets an on/off with its own spool times, set by strategic value: a shield or sensor comes up fast, a reactor or warp drive slowly. Off blocks draw no power and make no heat.
3. Starter ships get a mix of radiators and heat sinks, scaled to how dangerous their job is. Needs the heat-sink part (not built) and ChatGPT's sizes.

Claude: the switch framework (state, spool, HUD or panel UI, AI behaviour), reactor done first.
ChatGPT: the table: which blocks switch, spool-up and spool-down seconds, what each draws and makes while spooling, why (strategic reason), and the starter cooling mix per class.
Open: UI for many switches on a phone; AI ships' use of switches; heat sink part.
Done when: ChatGPT's table agreed, switches wired for those blocks, a fight where shutting down a block is a real choice.
