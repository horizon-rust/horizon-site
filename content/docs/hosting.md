# Host a server

`horizon-server` is a native Minecraft: Java Edition 26.4.1 server powered by Horizon's Rust engine—no Java runtime, one `server.toml` config, automated backups, and a built-in web panel. Both vanilla 26.4.1 and Horizon clients can join.

Run it either from the launcher's **Servers** page (point-and-click, no terminal needed) or from the command line on a VPS or headless box. Both use the same binary and folder layout.

> The **Servers** page is included in launcher 0.15 and newer. Open the launcher once to self-update if you don't see it.

## Before you start

- **Prepared 26.4.1 game files:** Like the client, the server reads resources prepared from your own copy of Minecraft 26.4.1 (see [Install](/docs/install#what-you-need)).
- **Online mode by default:** Servers verify Microsoft accounts for both Horizon and vanilla players. If you disable account checks (offline mode), restrict access to your LAN or a VPN such as Tailscale and enable the whitelist (**Friends only**).
- **No Mojang files bundled:** The launcher can download the needed files from Mojang for a signed-in account that owns Java Edition.

## From the launcher: the Servers page

Open **Servers** from the launcher's top bar (or click **Host a server** on the **Play** page).

### Create a server

Click **Create a server** (or **Add a server folder…** to adopt an existing folder) and set:

- **Name** and **World** (**New world** with optional seed, or **Copy one of my worlds**).
- **Game mode** (Survival, Creative, Adventure), **Difficulty** (Peaceful–Hard), and **Most players at once**.
- **Who can join:** **Friends only** (whitelist; the first name becomes an operator) or **Anyone with the address**.
- **Minecraft EULA:** Tick **I agree to the Minecraft EULA** to continue.

All options have sensible defaults and can be changed later on the server's **Settings** tab.

![The Create a server dialog](/media/docs/servers-create.webp)

### Start and monitor

Click **Open** on your server's row to view live status, **Start / Stop / Restart**, **Open the web panel**, **Open the folder**, and four live metrics: **Players online**, **TPS** (20 is full speed), **MSPT** (milliseconds per tick), and **RAM**.

The **Overview** tab includes a live console and command input. If the server crashes, the launcher restarts it automatically and reports the restart count.

![A running server's page in the launcher](/media/docs/servers-dashboard.webp)

### Let your friends join

- **Local network:** Copy **Address on this network** from **Overview** and paste it into Multiplayer → **Add Server**.
- **Over the internet (Tailscale):** The **Friends over the internet** card integrates with [Tailscale](https://tailscale.com) (free, no router port forwarding, invite-only). Once Tailscale is running, copy your server's Tailscale address, invite friends via the admin console or an access token, and optionally click **Limit them to Minecraft** so guests can only reach the game port. Horizon never enables Tailscale Funnel (the server stays off the public internet).
- **Port forwarding:** Alternatively, forward **TCP port 25565** on your router to your machine.

![Inviting a friend through Tailscale](/media/docs/servers-invite.webp)

### Players, settings, backups, and updates

- **Players:** See who is online, grant/remove operator status, kick or ban players, and manage the **Friends only** whitelist.
- **Settings:** Edit MOTD, game mode, difficulty, PvP, player cap, view/simulation distance, port, **Check Minecraft accounts**, and **Run in the background and at login**. Each field shows whether it applies immediately or on restart, and common issues offer one-click fixes (such as switching to port 25566 when 25565 is busy).
- **Backups:** Trigger manual backups (**Back up now**—never auto-deleted) or enable automatic backups every 6 hours (keeping the last 12). **Restore** preserves the replaced world before swapping.
- **Updates:** Under **This server's Horizon**, **Check for updates** and **Update now** back up the world first and automatically roll back if the new release fails to start.

![A server's Backups tab](/media/docs/servers-backups.webp)

## From the command line

For VPSs and headless Linux, macOS, or Windows machines:

### 1. Install

Linux (x86-64) and macOS (Apple Silicon / Intel):

```sh
curl -fsSL https://raw.githubusercontent.com/horizon-rust/horizon/main/packaging/server/install.sh | sh
```

Windows (x64, PowerShell):

```powershell
irm https://raw.githubusercontent.com/horizon-rust/horizon/main/packaging/server/install.ps1 | iex
```

The installer verifies GitHub's published SHA-256 without requiring `sudo` or admin rights and installs `horizon-server` and `horizon-prepare` into `~/.local/bin` (or your Windows `PATH`). Other targets such as ARM Linux can build from source.

### 2. Prepare game files

Using a local Minecraft 26.4.1 installation, Java 25 (JDK), and the 26.4.1 `server.jar` (found at `downloads.server.url` in `versions/26.4.1/26.4.1.json`):

```sh
horizon-prepare --prepare --server-jar /path/to/server.jar
```

On a headless machine without Minecraft, prepare on your desktop and copy the resulting `26.4.1` folder to `~/.local/share/horizon/game-files/horizon-client/26.4.1` on the server.

### 3. Initialize and start

```sh
mkdir my-server && cd my-server
horizon-server init
horizon-server start
horizon-server status
```

`init` prompts for the [Minecraft EULA](https://aka.ms/MinecraftEULA), world name/seed, port (default `25565`), whitelist, and initial operator, then writes `server.toml` (all prompts also accept CLI flags for scripts). Existing vanilla server folders work in place: `horizon-server init` preserves vanilla world folders, `ops.json`, and whitelists.

### 4. Everyday commands

```text
horizon-server run                       foreground mode with interactive console
horizon-server start | stop | restart    background daemon control
horizon-server status                    state, TPS, MSPT, players, RAM
horizon-server cmd COMMAND...            run one console command
horizon-server logs [-f] [-n N]          view or follow logs
horizon-server op NAME | deop NAME       manage operators
horizon-server whitelist add|remove NAME manage whitelist
horizon-server backup | backups | restore BACKUP
horizon-server panel                     print a 10-minute one-time web panel login link
horizon-server service install           register auto-start on boot
horizon-server update [--check]          back up, update, and auto-rollback on failure
horizon-server rollback                  revert to the previous release
```

### The web panel

`horizon-server panel` prints a one-time login URL valid for 10 minutes. It shows 10-minute graphs for TPS, MSPT, RAM, and CPU, connected players, console, backups, and restart/stop controls. It binds to localhost only—access it remotely via Tailscale (`[panel] bind`) or SSH port forwarding, never exposed directly to the public internet.

### Current limitations

- No official prebuilt Docker image yet (you can build one from the repository).
- Changes to `server.toml` apply on restart, not live.
- Dedicated `console`, `ban`, and `pardon` subcommands are planned; use `horizon-server cmd ban NAME` in the meantime.

Full reference: [docs/hosting.md](https://github.com/horizon-rust/horizon/blob/main/docs/hosting.md) and [docs/server.md](https://github.com/horizon-rust/horizon/blob/main/docs/server.md).

## Server performance

In our 50-player bot benchmark, `horizon-server` used **3.8× to 4.8× less RAM** than vanilla, Paper, and Fabric + Lithium, started in **~8 seconds** (vs. 15–22 s), and used the lowest CPU from 10 players upward while holding 20 TPS at 50 players. See [Performance → Servers](/docs/performance#servers) for full details and trade-offs.
