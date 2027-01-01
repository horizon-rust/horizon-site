# What Horizon is

Horizon is Minecraft: Java Edition 26.4.1 rewritten from scratch in Rust. You install it through a lightweight launcher, and it prepares its runtime resources from your own copy of Minecraft. It is free, open source, and unofficial.

## Why Horizon

- **A native Rust engine, not a Java mod.** Horizon reads vanilla worlds, follows vanilla rules, and generates the same terrain as Java Edition 26.4.1—without a JVM.
- **Verified against vanilla.** Automated parity harnesses run the same inputs through Horizon and vanilla 26.4.1 and compare the results. See [how changes are checked](/docs/how-horizon-is-built#how-changes-are-checked).
- **Fast startup and low memory.** No garbage-collection pauses, multi-threaded chunk meshing, and a native dedicated server (`horizon-server`). See [Performance](/docs/performance) for measured numbers.
- **Built-in extras, off by default where they change vanilla.** Unified video settings, distant terrain (LOD), native controller support, shader packs, Play with Friends invite codes, official WebAssembly mods, and a `.hmod` modding platform.

## What Horizon is not

- **Not Minecraft itself.** The repository contains no Mojang code, assets, or data. You need a Microsoft account that owns Minecraft: Java Edition; the launcher prepares resources locally from an existing 26.4.1 installation or downloads the required files from Mojang.
- **Not a Java mod loader.** Forge, NeoForge, Fabric, and Quilt jars (and Java Mixins) do not run directly in Horizon. Horizon has its own `.hmod` mod system, and the launcher can port data-and-assets content from Java modpacks. See [Mods and data packs](/docs/mods), [Modpacks](/docs/modpacks), and the [Modding roadmap](/docs/modding-roadmap).
- **Not for other Minecraft versions.** Horizon targets Java Edition 26.4.1. Worlds from older versions (1.8 to 26.3) upgrade the same way vanilla upgrades them.
- **Not an official Minecraft product.** It is not approved by or associated with Mojang or Microsoft.

## Supported systems

| Platform | Architectures | Graphics APIs |
| --- | --- | --- |
| **Linux** | x86-64 | Vulkan, OpenGL |
| **macOS** | Apple Silicon (M1+) and Intel (macOS 12+) | Metal |
| **Windows** | x64 and ARM64 | Vulkan, DirectX 12, OpenGL |

32-bit systems and ARM Linux do not have prebuilt client binaries. `horizon-server` can be built from source on other targets.

## Pick your track

| You are a… | Start here |
| --- | --- |
| **Player** | [Install and first launch](/docs/install) · [Settings worth knowing](/docs/settings) · [Multiplayer](/docs/multiplayer) · [Troubleshooting](/docs/troubleshooting) |
| **Server owner** | [Host a server](/docs/hosting) (launcher UI or CLI) · [Server performance](/docs/performance#servers) |
| **Modder** | [Mods and data packs](/docs/mods) · [Modding roadmap](/docs/modding-roadmap) · [Make a mod](/docs/make-a-mod) · [APIs at a glance](/docs/apis) |
| **Contributor** | [Contribute](/docs/contributing) · [How Horizon is built](/docs/how-horizon-is-built) · [Translate Horizon](/docs/translations) · [FAQ](/docs/faq) |
