# Settings worth knowing

Horizon looks and plays like vanilla out of the box. This page highlights the settings Horizon adds or reorganizes—video, distant terrain, shaders, controllers, and optional extras.

- **Options → Video Settings** unifies vanilla and Horizon graphics controls.
- **Options → Horizon Settings** holds Extras, Mods, Controller Settings, and AI Agent controls.

## Graphics settings

**Options → Video Settings** organizes options into **General**, **Display**, **Quality**, **Performance**, **Shaders**, **Advanced**, and **HDR**. Every setting is searchable by name or description, and the description bar explains its frame-time impact.

- **Presets** adjust multiple quality settings together.
- **Battery mode** (Performance) caps frame rate to 60 FPS in-world and 30 FPS in menus, and scales back automatic worker threads.
- **Performance overlay** (Display) shows live FPS and frame times.
- **Filtering & anti-aliasing** include anisotropic filtering, FXAA, TAA, and 4× terrain MSAA where supported.
- **Fullscreen:** Exclusive fullscreen where supported; Wayland uses borderless fullscreen.

Changes to worker thread count or graphics API take effect on the next launch.

## Distant terrain (LOD)

**LOD Distance** renders distant terrain as simplified columns far beyond your normal render distance. It is **off by default**; enable it in Video Settings and choose **64, 128, 256, 512, or 1024 chunks**.

- Pair a modest normal render distance (e.g. 12 chunks) with a large LOD radius (e.g. 256 chunks); **Full Detail Distance** controls the nearby transition.
- Far terrain is visual only—simulation distance does not increase.
- Chunks generate from the world seed, so unvisited terrain appears gradually ahead of you; small structures, fluid edges, and lighting may differ slightly from full-detail chunks.
- Horizon automatically caps LOD distance on integrated GPUs and throttles background generation on 4-thread CPUs.

## Graphics API

Switch backends under **Options → Video Settings → Advanced → Graphics API** (takes effect on restart). Leave it on **Auto** unless troubleshooting a driver or benchmarking:

| Platform | Backends |
| --- | --- |
| **Linux** | Vulkan, OpenGL |
| **Windows** | Vulkan, DirectX 12 (good fallback if Vulkan misbehaves), OpenGL |
| **macOS** | Metal |

## Shader packs

Place shader packs in the `shaderpacks/` directory of your game folder (beside `options.txt`) and select one under **Options → Video Settings → Shaders → Shader Packs**.

- **Horizon `.hshader` packs** (WGSL written for Horizon's renderer) can be installed directly from the launcher's **Mods → Shader packs** tab. Authors: see [Publish a mod](/docs/publish-a-mod) and the [Shader API](/docs/api/shaders).
- **Iris / OptiFine packs** (`.zip` containing `shaders/`) load from the same folder through Horizon's clean-room loader; visual parity with Iris is still improving.

## Resource packs

Standard Java Edition 26.4.1 resource packs work out of the box. Place folders or `.zip` archives in `resourcepacks/` and enable them in **Options → Resource Packs**, or browse Modrinth directly from the launcher's **Mods** page ([Mods and data packs](/docs/mods#finding-resource-packs-and-modpacks)).

See [Resource packs: what works](https://github.com/horizon-rust/horizon/blob/main/docs/resource-packs.md) for the complete 26.4.1 feature checklist.

## Controllers

Horizon includes native controller support (absent in vanilla) for **PlayStation** (DualShock 4, DualSense), **Xbox** (360, One, Series), **Nintendo Switch Pro**, and **Steam Deck** (works out of the box with Steam's default layout). With no controller connected, nothing changes.

- Configure under **Options → Controls → Controller Settings** (or **Horizon Settings → Controller Settings**): toggle, vibration, sensitivity, axis inversion, deadzones, button glyphs, and remapping.
- Full menu, inventory, and chat navigation with an on-screen keyboard.
- DualSense supports adaptive triggers and lightbar customization.

## Extras

**Options → Horizon Settings → Extras** contains optional conveniences—all visual and gameplay extras stay **off by default**:

- **Built-in extras:** Fullbright, auto-reconnect, Mouse Tweaks-style inventory controls, inventory sorting, and client-side **dynamic lights** (held torches/lanterns, dropped light sources, and burning mobs illuminate nearby blocks).
- **Official WebAssembly mods:** Zoom, FPS Counter, Keystrokes, and Coordinates HUD ship via the [official mod repository](https://github.com/horizon-rust/horizon-mods) (the original Minimap and Recipes projects are legacy).

## Horizon presence and logos

Under **Extras → Cosmetics**, **Show me as Horizon** and **Horizon logos** are enabled by default:

- **Show me as Horizon** refreshes signed-in account presence at startup and hourly (expiring up to 3 hours after the last refresh). Turning it off removes your listing.
- **Horizon logos** and **Other players' cosmetics** look up other players' account IDs. Turn off **Horizon logos** and set **Other players' cosmetics** to **Hidden** to stop new lookups (already-queued requests may still finish).

See [Privacy](/privacy#game) and the [cosmetics guide](https://github.com/horizon-rust/horizon/blob/main/docs/cosmetics.md#horizon-players-mark).

## Launcher appearance and config files

Customize launcher themes, accents, glass/blur, and home backgrounds under **Settings → Appearance** in the launcher.

In-game settings live beside vanilla's `options.txt` (kept vanilla-compatible so vanilla can share the folder) in separate files such as `horizon-graphics.txt` and `horizon-controller.txt`.
