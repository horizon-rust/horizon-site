# Modpacks

Java mod jars do not run directly in Horizon. Instead, the launcher inspects a Java modpack, reports exactly what can carry over, and converts compatible data and assets into local Horizon content mods.

> **Early.** No large Java modpack runs end-to-end in Horizon yet. Today's importer carries over data-driven content (blocks, items, recipes, loot tables, tags, models, textures, and jigsaw structures); Java mod code stays behind. See the [Modding roadmap](/docs/modding-roadmap) for what is planned next, including the optional Java Mod Bridge.

## Importing a modpack

On a Horizon instance, open **Mods → Modpacks** to browse Horizon modpacks or import an existing Java pack:

1. Choose **Import a pack file…** (Modrinth `.mrpack` or CurseForge `.zip`) or **Import an instance folder…** (Prism, MultiMC, or CurseForge).
2. The launcher reads local jars or fetches available files from pack links / Modrinth and verifies their hashes. For CurseForge-only jars, click **Use jars from my instance…** and select the installed folder.
3. Review the **coverage report** to see which mods ported, which were skipped, and why.
4. Launch the generated profile with its own isolated saves and options.

Everything runs locally—no mod jars or converted files are uploaded or redistributed.

## What carries over today

| Category | Status |
| --- | --- |
| **Data & assets** | **Carries over:** vanilla-template blocks and items, recipes, loot tables, tags, models, textures, translations, and data-driven jigsaw structures. |
| **Performance & library mods** | **Not needed:** mods like Sodium, Lithium, FerriteCore, and Java API libraries are skipped automatically and labelled in the report. |
| **Java gameplay logic** | **Not yet:** machines, magic systems, custom mob AI, code-driven worldgen/biomes, KubeJS scripts, and Java UI/map mods must be built as native/Wasm [Horizon mods](/docs/make-a-mod). |

If two ported mods claim the same namespace, Horizon enables the first, leaves the second off, and lists the clash in the pack summary.

## Measured pack coverage

| Pack | Total files | Ported content mods | Notes |
| --- | --- | --- | --- |
| **Vanilla Perfected** | 108 | 2 | Opens a world cleanly |
| **Slimes Adventure** | 105 | 20 | Opens a world cleanly |
| **All the Mods 10** | 496 (495 jars: ~290 content, ~80 libraries, rest integrations/perf/tools) | 42 | Opens a world in ~40 s vs. ~5 s unmodded |

Every ported mod is partial (data and assets only, no Java code). Full breakdown: [docs/modpacks.md](https://github.com/horizon-rust/horizon/blob/main/docs/modpacks.md).

## Command line

```text
horizon-launcher modpack list
horizon-launcher modpack import <pack>
horizon-launcher modpack port <pack> [--from <dir>]
horizon-launcher modpack play <pack>
horizon-launcher modpack remove <pack>
```

## Licences

Horizon never redistributes third-party mod jars. Conversions happen strictly on your own machine from jars you already downloaded.
