# Control Horizon with your AI agent

Connect Claude Code, Codex, Cursor, or any MCP (Model Context Protocol) client to drive the Horizon launcher and game locally. Your agent uses the same CLI commands you can run yourself, asks before destructive actions, and can be disabled completely with one **No AI** switch.

## What an agent can do

- **Launcher:** Install, prepare, and remove builds; launch the game or dedicated servers; edit launcher settings and game arguments; browse and manage mods, modpacks, and hosted servers; inspect logs, crash reports, patch notes, and benchmarks.
- **In-game:** Read every screen widget and slot by name, click, and type; move, look, mine, place, attack, and manage inventory, chests, crafting, trading, books, and signs; toggle options; create/back up/delete worlds; send chat and commands; take screenshots, read F3 state, and wait on events.

Full command references: [launcher commands](https://github.com/horizon-rust/horizon/blob/main/docs/launcher-commands.md) and [game commands](https://github.com/horizon-rust/horizon/blob/main/docs/horizon-ctl-commands.md).

## Connect from the launcher

Open launcher **Settings → AI**:

1. Under **Connect an AI agent**, pick **Claude Code**, **Codex**, **Cursor**, or **Any MCP client**.
2. For Claude Code and Codex, click **Add to Claude Code** / **Add to Codex** to run the shown command; for other clients, click **Copy** and paste into the listed config file.
3. Click **Test the connection** to verify the MCP server starts and reports its tools.
4. Restart your agent if it was open, then try asking: *"Say hello from Horizon"*.

A single MCP server (`horizon`) exposes both launcher and game tools (game tools are prefixed with `game_`).

## Manual MCP configuration

Run `horizon-launcher agent-config` to print copy-paste configs with your exact binary path. Typical paths:

- **macOS:** `/Applications/Horizon.app/Contents/MacOS/horizon-launcher`
- **Windows:** `<extracted-folder>\horizon-launcher.exe`
- **Linux:** your `horizon-launcher` binary or AppImage path

**Claude Code:**

```sh
claude mcp add --scope user horizon -- /Applications/Horizon.app/Contents/MacOS/horizon-launcher mcp
```

**Codex:**

```sh
codex mcp add horizon -- /Applications/Horizon.app/Contents/MacOS/horizon-launcher mcp
```

Or in `~/.codex/config.toml`:

```toml
[mcp_servers.horizon]
command = "/Applications/Horizon.app/Contents/MacOS/horizon-launcher"
args = ["mcp"]
```

**Cursor (`~/.cursor/mcp.json`), Claude Desktop, or any JSON MCP client:**

```json
{
  "mcpServers": {
    "horizon": {
      "command": "/Applications/Horizon.app/Contents/MacOS/horizon-launcher",
      "args": ["mcp"]
    }
  }
}
```

The MCP server communicates over stdio—no network ports are opened.

## Attaching to a game you launched yourself

Games launched by an agent are controllable automatically. Games launched with **Play** are **not** controllable unless you enable **Options → Horizon Settings → AI Agent… → Agent Control: On** (off by default). That screen shows connection status and offers **Copy Connection Details** for `horizon-ctl`. Turning **Agent Control** off disconnects agents immediately.

## Command line quick reference

Every command supports `--json` for scripting:

```sh
horizon-launcher versions
horizon-launcher install latest
horizon-launcher play --world "My world"
horizon-launcher settings install-new-versions on
horizon-launcher mods search --kind resource faithful
horizon-launcher logs
horizon-launcher no-ai on

horizon-ctl launch --world Test
horizon-ctl state
horizon-ctl ui
horizon-ctl click singleplayer
horizon-ctl goto 10 64 -3
horizon-ctl screenshot shot.png
```

Run `horizon-launcher help` or `horizon-ctl help` for the complete list.

## Safety guarantees

- **Local only:** Stdio for MCP; user-only local sockets on Linux/macOS or token-protected localhost on Windows. Nothing listens on your network.
- **Confirmation required for destructive actions:** Deleting worlds, servers, mods, modpacks, versions, or collected data—and signing out—require `confirm: true`.
- **No unsolicited network/multiplayer actions:** Joining servers, chatting, opening to LAN/Friends, creating servers, and uploading telemetry/reports are gated as player-requested only.
- **No secrets exposed:** Tokens, session files, and invite secrets are never returned; accounts appear as names only.

## Turning all AI features off (No AI)

Enable **No AI** in launcher **Settings → AI**, in-game **Horizon Settings**, or via `horizon-launcher no-ai on`:

- Hides the launcher's **Connect an AI agent** section and the game's **AI Agent** page.
- Prevents the game from opening any control socket.
- Disables `horizon-ctl`, `horizon-ctl mcp`, and `horizon-launcher mcp`.
- Keeps normal launcher CLI commands (`install`, `play`, `server`, `update`) working for scripts and packagers.
