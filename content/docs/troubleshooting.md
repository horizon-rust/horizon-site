# Logs, crashes and bug reports

When something goes wrong, Horizon records logs and crash reports that make fixing the issue straightforward. Here is where to find them, quick fixes to try first, and how to file a helpful report.

## When the game crashes

The launcher detects crashes automatically, displays a one-line summary, and offers:

- **Open report** / **Copy report** — view or copy the crash report.
- **Open logs folder** — jump straight to your logs and crash reports.
- **Report on Discord** — open Horizon's Discord server.

## Log and crash file locations

All logs live inside your shared game folder:

| System | Game folder |
| --- | --- |
| **Linux** | `~/.local/share/horizon` |
| **macOS** | `~/Library/Application Support/horizon` |
| **Windows** | `%APPDATA%\horizon` |

Key files inside that folder:

- `logs/latest.log` — current or most recent run (older logs are gzipped as `logs/<date>-<number>.log.gz`).
- `crash-reports/crash-<date>_<time>-client.txt` — crash details, hardware/GPU info, render settings, active resource packs, and the last 50 log lines.

You can also open logs from the launcher's **Settings → Logs → Open**, or print them from a terminal with `horizon-launcher logs --crash` and `horizon-launcher logs --lines 200`.

## Quick troubleshooting

- **Won't start or crashes immediately:** Update the launcher, Horizon, and your GPU drivers. On Windows, try switching **Graphics API** to **DirectX 12** ([Settings](/docs/settings#graphics-api)).
- **"Not prepared" or "Minecraft 26.4.1 was not found":** Sign in with an owning Microsoft account and click **Play** so the launcher can download and prepare 26.4.1 from Mojang. To reuse an existing install, click **Choose…** next to the Minecraft folder on **Play**, then click **Prepare**.
- **"Java 25 is needed":** Update the launcher so it automatically reuses or downloads Mojang's Java 25. Offline machines can install any Java 25 JDK (such as Eclipse Temurin 25).
- **Low FPS or stuttering:** Lower render distance, turn **LOD Distance** off, or choose the **Performance** preset. Use the performance overlay (**Video Settings → Display**) to spot bottlenecks.
- **Broken visuals after adding a pack:** Disable the resource pack or remove it from `resourcepacks/`.

## Reporting a bug

Use the [bug report form](#report) below to build a report, or post directly:

1. **GitHub:** [horizon-rust/horizon issues](https://github.com/horizon-rust/horizon/issues) (search first to avoid duplicates).
2. **Discord:** the bugs channel on [Horizon's Discord](https://discord.gg/HcTeMZxe5E).

Please include:

- Exact steps to reproduce and what you expected vs. what happened ("vanilla 26.4.1 does X, Horizon does Y" is the gold standard).
- Your Horizon build (shown on **Play**) and launcher version.
- Your OS and GPU.
- The crash report or tail of `latest.log` (review it first—logs may contain player names, server addresses, or chat lines).

## Data the launcher can send

Optional performance telemetry, crash reports, bug reports, and benchmark uploads stay **off** unless you opt in. The game sends an anonymous player-count ping, and signed-in presence/logos (**Extras → Cosmetics → Show me as Horizon** and **Horizon logos**) are on by default. See [Privacy](/privacy) for full details and deletion options.
