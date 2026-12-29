# Logs, crashes and bug reports

When something breaks, Horizon writes down what happened. Send us that and the bug is much easier to fix. This page says where it is and how to report it.

## If the game crashes

The launcher notices. It shows what went wrong, in one line, with buttons:

- **Open report** opens the crash report.
- **Copy report** copies it, so you can paste it where you report the bug.
- **Open logs folder** opens the folder with the logs and crash reports.
- **Report on Discord** takes you to our Discord server.

## Where the files are

Everything is in the game folder, which is the same for every version you install:

- Linux: `~/.local/share/horizon`
- macOS: `~/Library/Application Support/horizon`
- Windows: `%APPDATA%\horizon`

Inside it:

- `logs/latest.log` is the log of the current or last run. Older runs are kept as `logs/<date>-<number>.log.gz`.
- `crash-reports/crash-<date>_<time>-client.txt` is written when the game crashes. It holds the error, where it happened, your computer, your graphics card, your render settings, your resource packs and the last 50 lines of the log.

The launcher's **Settings** page has a **Logs** row with an **Open** button. On the command line, `horizon-launcher logs --crash` prints the newest crash report and `horizon-launcher logs --lines 200` the end of the log.

## What to try first

- **The game does not start, or crashes straight away.** Update the launcher and Horizon, and your graphics drivers. On Windows, try **Graphics API: DirectX 12** (see [Settings](/docs/settings#graphics-api)).
- **"Not prepared" or "Minecraft 26.4.1 was not found".** Sign in with a Microsoft account that owns Java Edition and press Play: with no Minecraft installed, the launcher downloads 26.4.1 from Mojang for your account and prepares it. To use an install you already have, point the launcher at your Minecraft folder (**Choose…** next to Minecraft folder on the Play page), then choose **Prepare** again.
- **Preparation says Java 25 is needed.** Update the launcher: it then uses the Java the Minecraft launcher downloaded for 26.4.1, or downloads it from Mojang. If it still can't (no internet, say), install a Java 25 JDK, for example Eclipse Temurin 25.
- **Slow or stuttering.** Lower the render distance, turn LOD off, or pick the **Performance** preset. The performance overlay (Video Settings, Display) shows what is slow.
- **A resource pack broke something.** Switch it off, or take it out of its folder.

## Reporting a bug

Use the [bug report form](#report) to prepare a report for the issue tracker or Discord. You can also post directly.

1. **Issues:** [horizon-rust/horizon issues](https://github.com/horizon-rust/horizon/issues). Search first; someone may have reported it already.
2. **Discord:** the bugs channel on [our Discord server](https://discord.gg/HcTeMZxe5E), if you would rather talk it through.

Include:

- what you did and what you expected;
- your Horizon version (shown on the launcher's Play page) and the launcher's version;
- your system and graphics card;
- the crash report, or the end of `latest.log`, if there is one. Read it first: logs can hold your player name and server addresses, and lines of chat.

A Horizon bug is any place where it differs from vanilla 26.4.1, so "vanilla does X and Horizon does Y" is the best report there is.

## Data the launcher can send

Optional performance statistics, crash reports, bug reports and benchmark uploads are off until you allow them. The game also sends an anonymous player-count ping, and signed-in account presence is on by default under **Extras → Cosmetics → Show me as Horizon**. The separately enabled **Horizon logos** setting looks up other players; cosmetics settings can also cause lookups. See [Privacy](/privacy) for what is sent, how long it is kept and how to delete it.
