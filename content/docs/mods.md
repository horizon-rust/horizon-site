# Mods and data packs

Horizon has its own mod system built around a single `.hmod` package format. Java mod jars do not run directly, while vanilla data packs work in part. This page explains how mods work today and how to install them.

## Three kinds of `.hmod`

Every Horizon mod ships as a `.hmod` file, but comes in one of three flavours:

| Kind | What it can do | How it runs | Safety |
| --- | --- | --- | --- |
| **Content mod** | Blocks, items, recipes, loot tables, tags, models, textures, and structures | Loaded as data and assets at startup | Data only (no code runs) |
| **WebAssembly mod** | Hooks, HUDs, commands, settings, and gameplay logic | Compiled from `mod.wasm` by the game itself; no Rust toolchain needed | Sandboxed with time and memory limits |
| **Native Rust mod** | Full Rust access to `mod_api` and optional engine internals | Compiled locally by the launcher against the signed SDK for your exact game build | Not sandboxed; runs with your user permissions |

Legacy `.hnmod` native mods no longer load in current launchers; authors republish them as `.hmod`. See the [Modding roadmap](/docs/modding-roadmap) for what is available today and what is coming next.

## Installing mods

Reviewed mods, modpacks, resource packs, and shader packs are listed on [playhorizon.dev/mods](/mods) and inside the launcher's **Mods** page.

1. **From the launcher (recommended):** Select a Horizon instance, open **Mods**, and install the package. Mods installed this way are enabled immediately and verified against the registry's SHA-256 checksum.
2. **By hand:** Drop the `.hmod` into your game folder (next to `options.txt`; see [Install](/docs/install#first-launch))—`horizon-mods/` for content and WebAssembly mods, or `horizon-native-mods/` for native mods—then add `mod.<id>:true` to `horizon-mods.txt`.
3. **Restart the game** if the mod adds blocks, items, or world generation.

In-game, **Mods** (on the title screen or under **Options → Mods**) shows every installed mod, a **Config** button for mods with settings, and any load errors in red. Enabling and disabling mods is controlled from the launcher or `horizon-mods.txt`. For full details, see [Installing and using mods](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/start/installing.md) in the Modding Book.

## Native mod safety and multiplayer

Because native mods are unsandboxed Rust code, the launcher builds them only for the specific instance where you install them and only after you confirm. Before each build, the launcher lists the mods and versions in a red warning and compiles them locally against the signed SDK for your instance's exact game build; the game binary itself stays untouched.

- **Trust the author.** New registry listings are reviewed by a person, and native mods receive a source security review. Owner updates follow the [registry rules](https://github.com/horizon-rust/horizon-mods#submit).
- **Multiplayer matching.** Mods that run on both client and server must match between you and the server; if they differ, Horizon lists the missing, extra, or mismatched mods. Dedicated servers run native mods exported from the launcher ([Multiplayer modding](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/native-mods/11-multiplayer.md)).

## Finding resource packs and modpacks

The launcher's **Mods** browser adapts to the selected instance:

- **Horizon instances** browse Horizon's registry for mods and modpacks, and can switch between Horizon and [Modrinth](https://modrinth.com) for resource packs, shader packs, and data packs.
- **Java instances** browse Modrinth for mods and resource packs matching the instance's Minecraft version and loader.

Enable resource packs in-game from **Options → Resource Packs**. To carry over data and assets from an existing Java modpack, open **Mods → Modpacks** and [import the pack](/docs/modpacks).

## Data packs

Place world data packs in the world's `datapacks/` folder (as folders or `.zip` files with `pack.mcmeta`), just like vanilla.

- **Works today (single player and LAN):** `.mcfunction` files (with macros and line continuation), function tags (including `minecraft:load` and `minecraft:tick`), predicates, item modifiers, and `/function`, `/datapack`, and `/reload`.
- **Not applied from data packs yet:** custom recipes, loot tables, advancements, and world generation. Horizon loads those from prepared vanilla data and from content mods.

## Building your own mod

- Follow [Make a mod](/docs/make-a-mod) for the end-to-end guide from project creation to publishing on [playhorizon.dev/mods](/mods).
- Read the [Modding roadmap](/docs/modding-roadmap) to see what APIs are available now and what is planned next.
- Dive into the full [Modding Book](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md) for deep technical reference.
