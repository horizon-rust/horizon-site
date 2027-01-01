# Modding roadmap

Where Horizon modding stands today, what is being built next, and what comes later. Priorities follow real mods and community contributions rather than a fixed calendar.

## Available today

Everything below ships in current Horizon Nightlies and launchers, using one unified `.hmod` package format:

| Area | What works today |
| --- | --- |
| **Mod kinds** | **Content mods** (data and assets only, no code), **Native Rust mods** (compiled locally against the signed SDK), and **WebAssembly mods** (sandboxed `mod.wasm`, no Rust toolchain required for players) |
| **Core gameplay API** | `ModHooks` (`mod_api::Hooks`), **Parts** for custom block/item/entity behaviour, **Attachments** for persistent data, **Capabilities** (items, fluids, energy), and **Services** for cross-mod APIs |
| **World & content** | Data-driven blocks, items, recipes, loot tables, tags, jigsaw structures, custom world generation, and custom dimensions |
| **Client & visuals** | Custom renderers, screens and widgets, HUD layers, and shader packs (Horizon's WGSL `.hshader` format plus an Iris/OptiFine pack loader) |
| **Distribution** | Launcher **Mods** browser, [playhorizon.dev/mods](/mods) registry, SHA-256 verification, optional minisign signatures, and `cargo horizon-mod` CLI |

Start building with [Make a mod](/docs/make-a-mod), browse existing packages in [Mods and data packs](/docs/mods), or read the full [Modding Book](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md).

## In progress and next

These are the active areas of work aimed at removing friction for modders, players, and server owners, and unlocking larger gameplay mods:

- **Prebuilt `cargo-horizon-mod` tooling and faster quickstart.** Downloadable prebuilt binaries for `cargo-horizon-mod` alongside [`horizon-mod-template`](https://github.com/horizon-rust/horizon-mod-template) so you can scaffold and build a mod without compiling the CLI from source first.
- **Launcher dependency ranges and one-click build switching.** Automatic version-range resolution across mod dependencies and one-click switching to a compatible Horizon build when a mod requires a specific Nightly.
- **Live native mixin hot-reload.** Reloading native mod code inside a running development session without restarting the game on every edit.
- **Client-side interaction prediction.** First-class prediction hooks so modded blocks, items, and abilities feel responsive on high-latency servers without visual rubber-banding.
- **Jigsaw, structure, and projectile templates.** Richer data-driven templates for structures, jigsaw pools, and custom projectiles so more content works without writing Rust.
- **Compound oriented entity physics and open-level rendering.** The primitives needed for moving contraptions and Create-class mechanical mods: oriented bounding boxes, multi-block assemblies, and rendering outside standard chunk meshes.
- **Server and multiplayer hooks.** Pre-join configuration tasks, region protection hooks, and identity verification APIs for multiplayer networks and minigame servers.

## Later

Longer-term milestones that build on the foundation above:

- **Long-term SDK stability guarantees.** Moving `horizon-mod-api` from `experimental` toward formal semver stability guarantees as the hook and Part surfaces settle (see [APIs at a glance](/docs/apis)).
- **Full modpack lockfiles and conflict explanations.** Reproducible modpack lockfiles with clear, actionable diagnostics when two mods clash on namespaces, dependencies, or versions.
- **Optional Java Mod Bridge.** A separate, opt-in download for running Java mods alongside Horizon. It will stay out of the default install and will only be promoted out of beta once it meets strict MSPT and RAM benchmarks against running the same mods on Java.

## How priorities are set

Horizon's modding API is shaped by real mods, not speculative checklists. When a mod author hits a missing hook, capability, or renderer escape hatch, that concrete use case moves to the top of the queue.

- **Need an API or hook?** [Open an issue](https://github.com/horizon-rust/horizon/issues/new) on `horizon-rust/horizon` with a title starting with `mod API:` and describe what your mod is trying to do.
- **Want to help build it?** Check open `mod API:` issues and read [Contribute](/docs/contributing).
