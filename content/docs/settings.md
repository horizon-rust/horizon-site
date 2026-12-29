# Settings worth knowing

Horizon plays like vanilla out of the box. This page covers the settings that are different or new: graphics, distant terrain, resource packs, controllers and a few optional extras.

**Options → Video Settings** opens one screen for vanilla and Horizon graphics settings. Other Horizon options, including Extras and Mods, are available from **Horizon Settings**; controller settings are also under **Controls**.

## Graphics settings

**Options → Video Settings** groups settings under General, Display, Quality, Performance, Shaders, Advanced and HDR. Search by name or description; the description strip explains the selected setting and its frame-time cost. Presets adjust several quality settings together.

Battery mode, under Performance, caps the frame rate at 60 in a world and 30 in menus, and uses fewer automatic worker threads. The performance overlay, under Display, shows frame rates and frame times. Some changes, including worker threads and the graphics API, apply on the next start.

Texture filtering includes anisotropic filtering. Anti-aliasing includes FXAA, TAA and, where supported, 4× MSAA for terrain. Exclusive fullscreen is available where the platform supports it; Wayland uses borderless fullscreen.

## Distant terrain (LOD)

**LOD Distance** draws far-away terrain as simplified columns, so you can see much farther than the render distance. It is **off by default**. Turn it on in the Video settings and choose 64, 128, 256, 512 or 1024 chunks.

- Keep the normal render distance modest next to it. For example 12 chunks with a LOD distance of 256. **Full Detail Distance** sets the nearby range.
- LOD does not raise the simulation distance: far terrain is only drawn, not simulated.
- Detail arrives gradually. A big radius does not mean everything is drawn right away.
- Far terrain is made from the world's seed, so places you have not visited are drawn too, close to what they will be. Small features, fluid edges and lighting can differ from the real chunks.
- Horizon caps far terrain on integrated graphics and holds it back on computers with four threads.

## Graphics API

On Linux and Windows, choose **Options → Video Settings → Advanced → Graphics API**. Changes apply at the next start. Leave **Auto** selected unless you need to troubleshoot a driver or compare performance.

- **Linux** offers Vulkan and OpenGL.
- **Windows** offers Vulkan, DirectX 12 and OpenGL. If Vulkan gives you trouble, try DirectX 12.
- **macOS** uses Metal only.

## Shader packs

Put a shader pack in the `shaderpacks` folder of the game folder (beside `options.txt`) and pick it in **Options > Video Settings > Shaders > Shader Packs**.

- **Horizon's own packs** (`.hshader`, WGSL written for Horizon's renderer) are on the launcher's **Mods** page, in the Shader packs tab, and the launcher installs them into `shaderpacks/`. Pack authors: see [Publish a mod](/docs/publish-a-mod).
- **Iris/OptiFine packs** (a `shaders/` folder inside the `.zip`) load from the same folder, through a separate loader written from a spec of the format. Not every pack looks exactly as it does on Iris yet.

## Resource packs

Java Edition resource packs work. Put the folder or `.zip` in the `resourcepacks` folder of the game folder and pick it on the **Resource Packs** screen, which is vanilla's screen. The game reloads every loader from the pack, as vanilla does.

The launcher's **Mods** page can download them from Modrinth (see [Mods and data packs](/docs/mods#finding-resource-packs-and-modpacks)).

[Resource packs: what works](https://github.com/horizon-rust/horizon/blob/main/docs/resource-packs.md) lists everything a 26.4.1 resource pack can change and whether Horizon honours it.

## Controllers

Horizon plays with PlayStation (DualShock 4 and DualSense), Xbox (360, One and Series) and Nintendo Switch Pro controllers, and with the Steam Deck's built-in controls. Vanilla has no controller support at all, so this is Horizon's own. With no controller connected, nothing changes.

- Settings are in **Options, Controls, Controller Settings** (or **Options, Horizon Settings, Controller Settings**): on or off, vibration, look sensitivity, inverting the axes, deadzones, button glyphs and remapping.
- Menus, the inventory and chat work with a controller, with an on-screen keyboard for text.
- On a DualSense you can also set adaptive triggers and the lightbar.
- On the Steam Deck, Steam's default layout works with no setup.

## Extras

**Options, Horizon Settings, Extras** holds small, optional conveniences. Visual and gameplay extras such as these are off by default: fullbright, auto-reconnect, Mouse Tweaks-style inventory controls and inventory sorting. Zoom, FPS Counter, Keystrokes and Coordinates HUD are official WebAssembly mods. The original Minimap and Recipes projects are legacy; see the [official mod repository](https://github.com/horizon-rust/horizon-mods) for current packages. One more is **dynamic lights**: a torch, lantern or other light source that you hold, that lies dropped as an item, or a burning mob, lights the blocks around it. It is client-side only, so other players do not see it.

## Horizon presence and logos

Under **Extras → Cosmetics**, **Show me as Horizon** and **Horizon logos** are on by default. A signed-in game refreshes your account presence at startup and hourly; the service reports it for up to three hours after the last refresh. Turning off Show me as Horizon removes the listing. To stop new lookups of other players’ account IDs, turn off **Horizon logos** and set **Other players’ cosmetics** to **Hidden**. Cycle back to Hidden to save an explicit choice if it is already displayed. Requests already in the queue can still finish or retry. See [Privacy](/privacy#game) and the [cosmetics guide](https://github.com/horizon-rust/horizon/blob/main/docs/cosmetics.md#horizon-players-mark).

## Launcher appearance

In the launcher, **Settings → Appearance** lets you choose a theme, change the accent, adjust glass and blur, and pick a background for Home. Each theme has its own look.

## Where your settings are stored

In the game folder, next to `options.txt`. That file keeps vanilla's own keys and values, so a vanilla client can share the folder. Horizon's own settings are in `horizon-graphics.txt`, `horizon-controller.txt` and a few more beside it.
