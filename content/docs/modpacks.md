# Modpacks

Java mod jars do not run in Horizon. Instead, the launcher reads a modpack, tells you which of its mods Horizon can carry over, and brings over the ones it can. This page explains what that means today and where the limits are.

> **Early.** The Modpacks page works, but no large pack runs as a whole in Horizon yet. What carries over today is mods made of data and assets: blocks, items, recipes, loot tables, tags, models, textures and structures. Mods with Java code do not, yet.

## What the Modpacks page does

On a Horizon instance, open **Mods → Modpacks**. The catalogue lists Horizon modpacks. You can also import a Java pack you already have.

1. Choose **Import a pack file…** for a Modrinth `.mrpack` or CurseForge zip, or **Import an instance folder…** for a Prism, MultiMC or CurseForge instance.
2. Import starts porting compatible content. The launcher copies local jars or fetches available files from the pack’s links or Modrinth and verifies their hashes. For CurseForge-only files, use **Use jars from my instance…** and select the installed folder.
3. Read the coverage report to see which mods carried over and what is missing. Java code stays behind.
4. Start the resulting profile with its own saves and options.

Nothing is uploaded or shared. The mod jars and what is made from them stay on your computer.

## What carries over, and what does not

**Carries over today:** content mods whose substance is data and assets. Blocks and items built on vanilla's shapes, recipes, loot tables, tags, models, textures and language files, and structures that are described in data, such as the structure mods that use jigsaw pools. Loot tables and structures from the mods you carry show up in your world.

**Not yet:**

- **Mods with Java code:** machines, magic, new mob behaviour, anything that needs the mod's own logic. Each of these must be ported by hand as a Horizon [native mod](/docs/make-a-mod), and checked against the original mod running in a Java test instance. That work is under way; none of it is something you can install yet.
- **World generation written in code:** custom biomes, terrain shaping and structure types that are Java classes.
- **Scripts** such as KubeJS, and recipe viewers and map mods that are built around Java.

**Not needed:** performance mods such as Sodium, Lithium or FerriteCore (Horizon is the replacement), and libraries whose job is to give mods a common API. The report says which is which.

So a pack is a list of mods, and today Horizon can bring over a part of that list. The coverage report is the honest answer for your pack.

If two ported mods use the same namespace, the game can only load one of them. The launcher keeps the first, leaves the other off, and lists it under the pack.

Measured on three packs: Vanilla Perfected (108 files) ports 2 mods, Slimes Adventure (105) ports 20, and All the Mods 10 (496) ports 42. Each opens a world, with no crash. Every ported mod is partial: its blocks, items, recipes and structures come over, its Java code doesn't. A world with All the Mods 10's 42 ported mods takes about 40 seconds to load, against about 5 without mods.

## Example: All the Mods 10

All the Mods 10 has 495 jars. Horizon's report sorts them: about 290 add content, 80 are libraries, and the rest are integrations, interface mods, tools and performance mods. A few dozen of the content mods carry over today. The measured numbers are in [docs/modpacks.md](https://github.com/horizon-rust/horizon/blob/main/docs/modpacks.md).

## From the command line

```text
horizon-launcher modpack list
horizon-launcher modpack import <pack>
horizon-launcher modpack port <pack> [--from <dir>]
horizon-launcher modpack play <pack>
horizon-launcher modpack remove <pack>
```

## Licences

Mods have their own licences, and Horizon respects them: it does not redistribute anyone's jars. The ports are made on your computer, from jars you downloaded, and stay there.
