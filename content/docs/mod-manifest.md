# The manifest

Every Horizon mod has a `horizon-mod.toml` manifest at the root of its project folder and its packaged `.hmod` archive. The game and registry read the mod's id and version exclusively from this file—not from `Cargo.toml`. Full schema details live in the Modding Book's [manifest and package reference](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/reference/manifest.md).

## Shared fields

Every content, native, and WebAssembly mod starts with the same top-level keys:

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
description = "Says hello to every player who joins"
authors = ["You"]
license = "MIT"
api = "0.2"
side = "both"
capabilities = ["registries"]
```

| Key | Purpose |
| --- | --- |
| `id` | 1–64 characters (`a-z`, `0-9`, `_`). Also serves as your asset/data namespace (`greeter:...`). Keep it stable after publishing. |
| `name`, `description`, `authors` | Displayed on the in-game **Mods** screen and on [playhorizon.dev/mods](/mods). |
| `version` | Semver version such as `0.1.0`. Every published release must use a new version. |
| `license`, `homepage`, `issues` | Optional metadata shown in the **Mods** screen (**Homepage** and **Issues** open as links). |
| `api` | Must be `"0.2"`. |
| `side` | `"client"` (default), `"both"`, or `"server"`. |
| `capabilities` | Required capabilities list, e.g. `["registries"]`. |

Unknown keys are rejected as errors so typos are caught immediately rather than silently ignored. See the Modding Book's [content mods manifest section](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/content-mods.md#the-manifest) for optional keys such as `namespaces`.

## Code mod tables

- **Native mods** include a `[native]` table pinning the Minecraft version and Horizon build. `cargo horizon-mod new --template native` generates it, and `cargo horizon-mod update` advances it. Native mods may also declare specialized native tables ([the native route](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/native-route.md)).
- **WebAssembly mods** include a `[wasm]` table recording `mod.wasm`'s hash and compiler version. `cargo horizon-mod build --wasm` writes this automatically—do not edit it by hand. The SDK pin lives in `Cargo.toml` under `[package.metadata.horizon] sdk`.

A `.hmod` may contain native code or WebAssembly, never both.

## Dependencies

Declare required or optional mod dependencies by mod id and version range:

```toml
[dependencies]
base = "^1.2"
extra = { version = "^2", optional = true }
```

Version requirements match the target mod's `horizon-mod.toml` version. Missing required mods, incompatible versions, or dependency cycles stop loading and report the exact reason. See [Dependencies between mods](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/dependencies.md) for side rules and load order.

## The `.hmod` archive

`cargo horizon-mod build` packages your project into `target/horizon-mod/<id>.hmod`—a flat zip archive with no extra top-level wrapper folder:

```text
greeter.hmod
├── horizon-mod.toml
├── icon.png         optional square PNG, up to 512 × 512 and 256 KiB
├── assets/greeter/
├── data/greeter/
├── Cargo.toml       code mods
├── src/lib.rs       code mods
└── mod.wasm         WebAssembly mods
```

A native `.hmod` ships its Rust source so the launcher can compile it locally for the player's build. A WebAssembly `.hmod` ships both `mod.wasm` and the source it was built from.

Next: [Mod code](/docs/mod-code).
