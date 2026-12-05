# Running the DRIFT server on the Bazzite PC

Taylor, Dec 2: the game server runs on the Bazzite PC.

Bazzite is an "atomic" Fedora: the system is read-only, so we don't install Node on it. Instead the server runs inside a small Podman container. Podman comes with Bazzite. The container starts on its own when the PC boots, and it restarts if it crashes.

The server serves the game page too. Players open `http://<PC address>:8787/` and press Online; the server address is already filled in.

## One-time setup (about 10 minutes, in a terminal on the PC)

1. **Get the code** (git is on Bazzite):
   ```
   cd ~
   git clone https://github.com/7178543-collab/drift.git
   ```
   The repo is public, so this needs no sign-in.

2. **Try it once by hand:**
   ```
   podman run --rm -it --init -p 8787:8787 -v ~/drift:/drift:Z docker.io/library/node:22-alpine node /drift/server/server.js
   ```
   You should see `DRIFT server on http://localhost:8787 (... places, max 4 online)`. Open http://localhost:8787 in a browser on the PC: the game should load. Press Ctrl+C to stop. (`--init` matters: without it Node ignores Ctrl+C inside the container. If one is stuck, close the window and run `podman stop -a`.) While it runs, that window takes no commands: run anything else in a second terminal.

3. **Open the port in the firewall** so other devices at home can reach it:
   ```
   sudo firewall-cmd --permanent --add-port=8787/tcp
   sudo firewall-cmd --reload
   ```

4. **Make it start by itself.** Create the file `~/.config/containers/systemd/drift.container` with this text:
   ```
   [Unit]
   Description=DRIFT game server

   [Container]
   Image=docker.io/library/node:22-alpine
   Volume=%h/drift:/drift:Z
   Exec=node /drift/server/server.js
   PublishPort=8787:8787
   Environment=MAX_ONLINE=4

   [Service]
   Restart=always

   [Install]
   WantedBy=default.target
   ```
   Then run:
   ```
   mkdir -p ~/.config/containers/systemd     # if step 4's folder didn't exist yet
   systemctl --user daemon-reload
   systemctl --user start drift
   loginctl enable-linger $USER              # keeps it running when you're not logged in
   ```
   Check it with `systemctl --user status drift`. The logs are in `journalctl --user -u drift -f`.

5. **Find the PC's address:** run `hostname -I`. The first number (like `192.168.1.20`) is it. Taylor's PC has a fixed address reserved in the router (Dec 4), so it doesn't change. Keep real addresses out of this repo: it's public. On a phone on the same Wi-Fi, open `http://192.168.1.20:8787/` and press Online.

## Updating after a new build

```
cd ~/drift && git pull && systemctl --user restart drift
```
Pilot accounts are kept in `~/drift/server/save/players.json`. git leaves that file alone, so updates don't wipe anyone.

## Playing from outside your home

**Tailscale only (Taylor, Dec 5).** Testers reach the server over Taylor's private Tailscale network (the tailnet). Nothing is open to the public internet. Don't put real addresses or links in this repo: it's public.

1. On the PC: `sudo tailscale up` (Bazzite: `tailscale version` shows whether it's installed; otherwise see tailscale.com/download/linux).
2. **Turn Funnel off** if it was on: `sudo tailscale funnel reset`, then `tailscale funnel status` should list nothing. While Funnel is on, anyone with the link can reach the server.
3. Give the testers https on the tailnet only: `sudo tailscale serve --bg 8787`. `tailscale serve status` prints the address, `https://<PC name>.<tailnet>.ts.net/`. Only devices on the tailnet can open it. https is what lets the game install as an app (⋮ menu, Add to Home screen, Install).
4. Each tester installs Tailscale on their phone or PC and signs in. Invite them from the Tailscale admin page (Users > Invite, or share just this machine with them).
5. Send them the https address from step 3 privately, not in a public place. They open it and press Online.

Without step 3 they can still use `http://<PC's Tailscale name or 100.x address>:8787/`, but it can't install as an app.

Not used now (public links; kept for reference):
- Cloudflare quick tunnel: `podman run --rm -it --network host docker.io/cloudflare/cloudflared:latest tunnel --no-autoupdate --url http://localhost:8787` prints a public https link. Anyone with it can open the game and make a pilot.
- Tailscale Funnel: same, a public link that never changes.
- Router port forward of 8787: the server on the open internet with no encryption. Not advised.

## Things to know

- Use the page the server serves (`http://...:8787/`), not the claude.ai prototype link. Browsers block an https page from opening a plain `ws://` connection to another machine, so Online from the claude.ai link can't reach the PC.
- Limits: 4 online at once, 8 accounts (`MAX_ONLINE`, `MAX_ACCOUNTS`; add `Environment=MAX_ACCOUNTS=12` in the file from step 4 to change it, then `systemctl --user daemon-reload && systemctl --user restart drift`).
- The PC must be awake. Bazzite's game mode / suspend settings can put it to sleep. If friends play while you're away, turn off automatic suspend.
- The server port is set by `PORT` (default 8787). If you change it, change `PublishPort` too.
