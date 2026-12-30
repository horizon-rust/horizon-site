# FAQ

Quick answers to the most common questions about Horizon, with links to deeper guides.

## Do I need to buy Minecraft?

Yes. Horizon ships no Minecraft code, assets, or data. You need a Microsoft account that owns Minecraft: Java Edition; the launcher prepares resources locally from an existing 26.4.1 installation or downloads what it needs from Mojang. See [Install](/docs/install).

## Is Horizon official?

No. Horizon is unofficial and is not approved by or associated with Mojang or Microsoft. Its original code is open source under LGPL-3.0-or-later (code merged before the relicence remains available under MIT; dependencies keep their own licences). See the [project notice](https://github.com/horizon-rust/horizon#licence).

## Is Horizon the same as "Minecraft Rust Edition"?

Some players call Horizon "Minecraft Rust Edition" because it rewrites Minecraft: Java Edition in Rust. It is not an official Mojang edition, and other projects (including forks) use that phrase too. The original project lives here at `playhorizon.dev` and [horizon-rust/horizon](https://github.com/horizon-rust/horizon). See [What Horizon is](/docs/).

## Will my Forge, NeoForge, or Fabric mods work?

No. Java mod jars do not run directly in Horizon. Horizon has its own `.hmod` mod system (content, WebAssembly, and native Rust mods), and the launcher can carry over data-and-assets content from Java modpacks. See [Mods and data packs](/docs/mods), [Modpacks](/docs/modpacks), and the [Modding roadmap](/docs/modding-roadmap).

## Can I join public servers?

Yes. Signed in with an owning Microsoft account, Horizon joins online-mode vanilla 26.4.1 and 26.3 servers with signed chat, as well as Horizon servers. Realms is not supported yet. See [Multiplayer](/docs/multiplayer).

## Do I need a Microsoft account?

Yes—one that owns Minecraft: Java Edition. Once signed in, you can also play under an offline name. Existing worlds, offline names, and settings are never removed.

## Can vanilla players join my Horizon world or server?

Yes. Vanilla 26.4.1 clients can join both Horizon LAN worlds and `horizon-server` dedicated servers. See [Multiplayer](/docs/multiplayer) and [Host a server](/docs/hosting).

## Can I use my existing worlds?

Yes. Worlds from Minecraft 1.8 to 26.3 upgrade the same way vanilla upgrades them, and Horizon writes standard vanilla save files. Copy your world into the game folder's `saves/` directory—and always make a backup first.

## Where are my worlds and settings?

In your shared game folder (untouched by game updates):

- **Linux:** `~/.local/share/horizon`
- **macOS:** `~/Library/Application Support/horizon`
- **Windows:** `%APPDATA%\horizon`

## Does Horizon modify my normal Minecraft install?

No. Horizon only reads your existing installation if you point preparation at it, and stores prepared resources in its own folder.

## Why does preparation need Java 25?

Preparation runs vanilla's own Java data generator on your copy of Minecraft 26.4.1 to extract item/block registries and defaults. Once preparation finishes, neither the game nor `horizon-server` uses Java.

## How close is Horizon to vanilla?

[Automated parity harnesses](/docs/how-horizon-is-built#how-changes-are-checked) run identical inputs through Horizon and vanilla 26.4.1 and compare results. Harnesses cannot cover every edge case—if you spot a difference, please [report it](/docs/troubleshooting#report).

## Which systems are supported?

Linux x86-64, macOS (Apple Silicon and Intel with Metal), and Windows (x64 and ARM64). See [Supported systems](/docs/#supported-systems).

## Are shader packs supported?

Yes. Both Horizon `.hshader` packs and Iris/OptiFine `.zip` packs load from `shaderpacks/` under **Options → Video Settings → Shaders → Shader Packs**. See [Settings](/docs/settings#shader-packs).

## Does Horizon collect data?

Optional reports (crash reports, bug reports, performance telemetry, benchmark uploads) are **off by default**. Two features are on by default: an anonymous player-count ping (random per-launch ID, version, OS, LAN flag) and signed-in presence (**Extras → Cosmetics → Show me as Horizon** and **Horizon logos**). All controls are documented in [Privacy](/privacy) and the [cosmetics guide](https://github.com/horizon-rust/horizon/blob/main/docs/cosmetics.md#horizon-players-mark).

## How do updates and version numbers work?

Game Nightlies ship frequently with a date and build identifier; instances can follow **Latest** or pin a specific build. The launcher uses separate numbered releases and self-updates. Always include both versions when reporting a bug. See [Install → Updating](/docs/install#updating).

## How can I report a bug or help out?

- **Bugs:** [Logs, crashes and bug reports](/docs/troubleshooting)
- **Contributing:** [Contribute](/docs/contributing) · [Translate Horizon](/docs/translations)
- **Funding:** [Support Horizon on Open Collective](https://opencollective.com/horizonrust) (all income and expenses are public)
