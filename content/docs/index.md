# What Horizon is

Horizon is Minecraft: Java Edition 26.4.1 rewritten in Rust. You install it with a small launcher, and it runs on the game files from your own copy of Minecraft. It is free, open source and unofficial.

## In one minute

- **A new game program, not a mod.** Horizon is written from scratch in Rust. It reads the same worlds, plays by the same rules and generates the same terrain as the Java game.
- **Checked against vanilla.** Automated tests ("harnesses") feed the same inputs to Horizon and to the real game, then compare the results. Passing them is not proof that nothing else differs, and players still find differences. The [status table](/#parity) shows what they covered when the project started.
- **Light and fast.** It starts quickly, uses little memory and draws efficiently. See [Performance](/docs/performance) for what is measured and what is not.
- **A few things vanilla doesn't have.** Its own settings, added to vanilla's menus the way mods add theirs, graphics presets, distant terrain, controller support, optional extras such as dynamic lights, official mods such as Zoom and FPS Counter, an invite code to play your world with friends, and a server you can run without Java.

## What Horizon is not

- **Not Minecraft itself.** The Horizon repository contains no Minecraft code, assets or data. You need a Microsoft account that owns Minecraft: Java Edition. The launcher prepares game files on your computer from an existing 26.4.1 installation or downloads the required files from Mojang.
- **Not a place where Java mods run.** Forge, NeoForge, Fabric and Quilt mod jars do **not** work in Horizon, and neither do Java Mixins. Horizon has its own mod system, and the launcher can port some Java mods' content. See [Mods and data packs](/docs/mods) and [Modpacks](/docs/modpacks).
- **Not for other versions.** Horizon plays Java Edition 26.4.1. Worlds from older versions (1.8 to 26.3) are upgraded the way vanilla upgrades them.
- **Not an official Minecraft product.** It is not approved by or associated with Mojang or Microsoft.

## Supported systems

- **Linux, x86-64.** A graphics card with Vulkan or OpenGL drivers.
- **macOS, Apple Silicon or Intel.** Any M1 or newer, or an Intel Mac, on macOS 12 or later with Metal support.
- **Windows, x64 or ARM64.** Vulkan, DirectX 12 or OpenGL.

There is no build for 32-bit systems or ARM Linux. The server can be built from source on other systems.

## Where to go next

- **Playing:** [install and first launch](/docs/install), [settings worth knowing](/docs/settings), [multiplayer](/docs/multiplayer) and [what to do when something breaks](/docs/troubleshooting).
- **Hosting:** [host a server](/docs/hosting), from the launcher or the command line.
- **Going further:** [modpacks](/docs/modpacks), [mods and data packs](/docs/mods) and [performance](/docs/performance).
- **Making mods:** [make a mod](/docs/make-a-mod), content or native, from the first file to the registry.
- **Helping out:** [contribute](/docs/contributing) and the [FAQ](/docs/faq).
