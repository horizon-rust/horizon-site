# FAQ

Short answers, with a link when there is more to say.

## Do I need to buy Minecraft?

Yes. Horizon contains no Minecraft code, assets or data. The launcher prepares game files on your computer from an existing Minecraft: Java Edition 26.4.1 install, or downloads the needed files from Mojang for a signed-in account that owns Java Edition. See [Install](/docs/install).

## Is Horizon official?

No. It is not an official Minecraft product, and it is not approved by or associated with Mojang or Microsoft. Its original work is open source under LGPL-3.0-or-later; code merged before the move from MIT remains available under the MIT licence. Dependencies keep their own licences. See the [project notice](https://github.com/horizon-rust/horizon#licence).

## Is Horizon the same as Minecraft Rust Edition?

"Minecraft Rust Edition" is a name some players use for Horizon, because Horizon is Minecraft: Java Edition rewritten in Rust. It is not an edition made by Mojang or Microsoft. Other projects use the name too, including a fork of Horizon. The original is the one on this site, with its source at [horizon-rust/horizon](https://github.com/horizon-rust/horizon). See [What Horizon is](/docs/).

## Will my Forge, NeoForge or Fabric mods work?

No. Java mod jars do not run in Horizon. Horizon has its own mod system, and the launcher can carry over the data-and-assets part of some Java mods. See [Modpacks](/docs/modpacks) and [Mods and data packs](/docs/mods).

## Can I join public servers?

Yes. Signed in with a Microsoft account that owns Minecraft: Java Edition, Horizon joins servers that check accounts as vanilla does, secure chat included. Realms does not work yet. See [Multiplayer](/docs/multiplayer).

## Do I need a Microsoft account?

Yes, one that owns Minecraft: Java Edition. Like other launchers, Horizon's launcher starts the game only while such an account is signed in. You can then also play under an offline name. If you played without an account before, your worlds, offline names and settings stay where they are.

## Can vanilla players join my Horizon world or server?

Yes. A vanilla 26.4.1 client can join a Horizon server and a Horizon LAN world. See [Multiplayer](/docs/multiplayer) and [Host a server](/docs/hosting).

## Can I use my existing worlds?

Yes. Worlds from Minecraft 1.8 to 26.3 are upgraded the way vanilla upgrades them, and saves use vanilla's format. Copy your world into the game folder's `saves` folder, and make a backup first, as you would before opening a world in any new version.

## Where are my worlds and settings?

In the game folder: `~/.local/share/horizon` on Linux, `~/Library/Application Support/horizon` on macOS and `%APPDATA%\horizon` on Windows. Updating the game never touches it.

## Does it change my normal Minecraft install?

No. Horizon can read your existing Minecraft files when it prepares, and keeps the prepared resources in its own folder. It can also download the required files from Mojang for an eligible signed-in account.

## Why does preparing need Java 25?

Preparation runs vanilla's own data generator on your copy of the game, to read data such as every item's default components, and that is Java. It is needed for the preparation only. The game and the server themselves run without Java.

## How close is Horizon to vanilla?

The harnesses compare Horizon with the real game on the same inputs, subsystem by subsystem; [the status table](/#parity) shows what they covered when the project started. Passing them is not proof that nothing else differs, and players still find differences. Parity work targets 26.4.1, redstone first. See [What Horizon is](/docs/).

## Which systems does it run on?

Linux x86-64, macOS with Metal on Apple Silicon or Intel, and Windows x64 or ARM64. See [supported systems](/docs/#supported-systems).

## Are shader packs supported?

Yes. Horizon's own `.hshader` packs and Iris/OptiFine packs both load from the `shaderpacks` folder; pick one in Options > Video Settings > Shaders > Shader Packs. See [Settings](/docs/settings#shader-packs).

## Does Horizon collect data?

Optional reports have separate switches and are off by default. The game also sends an anonymous player-count ping with a random per-start number, version, OS and whether a world is open to LAN. Separately, a signed-in game sends account presence while **Show me as Horizon** is on, the default. **Horizon logos** is also on by default and looks up other players; cosmetics settings can also cause lookups. Both switches are under Extras → Cosmetics. See [Privacy](/privacy) and the [cosmetics guide](https://github.com/horizon-rust/horizon/blob/main/docs/cosmetics.md#horizon-players-mark).

## How often does it update?

Nightly builds arrive frequently. An instance can follow **Latest** or be pinned to a particular build; the launcher has a separate automatic-install setting. Your pinned instances stay on their chosen builds. See [Install](/docs/install#updating).

## What do the version numbers mean?

Game Nightlies carry a date and build identifier. The launcher has its own numbered releases, independently of the game. Report both the game build and launcher version when filing a bug. Older numbered game releases may also appear in the version picker.

## How do I report a bug?

See [Logs, crashes and bug reports](/docs/troubleshooting).

## How can I help?

See [Contribute](/docs/contributing). You can also [support the project on Open Collective](https://opencollective.com/horizonrust), where every income and expense is public.
