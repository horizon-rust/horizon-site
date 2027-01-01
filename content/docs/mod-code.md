# Mod code

A code mod—whether native Rust or WebAssembly—is a single Rust crate whose root implements `mod_api::Hooks`. This page covers the core pattern and points you to the right chapters in the [Modding Book](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/start/writing-hooks.md).

## Minimal example

`cargo horizon-mod new greeter --template native` (or the [`horizon-mod-template`](https://github.com/horizon-rust/horizon-mod-template) starter) produces a `src/lib.rs` like this:

```rust
use mod_api::{self, Hooks, PlayerLoggedInEvent, ServerHost, Text};

#[derive(Default)]
struct Mod;

#[mod_api::horizon_mod]
impl Hooks for Mod {
    /// A player joined the server: greet them.
    fn player_logged_in(&self, host: &mut dyn ServerHost, event: &mut PlayerLoggedInEvent<'_>) {
        let line = format!("greeter says hello, {}!", event.name);
        if let Some(player) = host.player(event.player) {
            let _ = player.tell(host, Text::literal(line));
        }
    }
}
```

Key rules:

- **Implement only what you use.** Each method on `Hooks` corresponds to one game event; Horizon only invokes the hooks you override.
- **One entry point.** Mark the single `impl Hooks` at the crate root with `#[mod_api::horizon_mod]`. Do not write a manual `hooks()` function.
- **Side-safe hosts.** Server hooks receive `&mut dyn ServerHost` and client hooks receive `&mut dyn ClientHost`, catching side mistakes at compile time.
- **Mutable events.** Writable fields on the event struct can be modified in place.
- **SDK-only dependencies.** `Cargo.toml` depends on `horizon-mod-api` from `.horizon/sdk/`, never directly on Horizon's internal crates.

The exact same source builds for WebAssembly (`--template wasm`, then `cargo horizon-mod build --wasm`).

## Core building blocks

| Goal | Modding Book guide |
| --- | --- |
| React to ticks, commands, block breaks, or player actions | [Hooks and the Host](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/hooks-and-the-host.md) |
| Attach custom behaviour to blocks, items, or entities | [Parts](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/parts.md) |
| Store persistent data on players, entities, block entities, chunks, or levels | [Attachments](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/attachments.md) |
| Exchange items, fluids, or energy between blocks | [Capabilities](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/capabilities.md) |
| Expose player-configurable settings | [Config files and settings](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/mod-settings.md) |
| Draw HUDs/screens, play sounds, or bind keys | [Client, rendering and sound](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/client.md) |
| Expose or consume cross-mod APIs and services | [Dependencies between mods](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/dependencies.md) |
| Control hook priority or cancel events | [Order between mods](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/start/writing-hooks.md#order-between-mods) |
| Access internal engine APIs (native mods only) | [The native route](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/native-route.md) |

## Finding hooks and APIs

Inside your mod folder, search the pinned SDK offline—by Horizon name, description, or equivalent NeoForge, Fabric, and Paper names:

```sh
cargo horizon-mod hooks block break
cargo horizon-mod hooks --all inventory
```

Full rustdoc for every hook, event, Part, and `Host` method ships with `horizon-mod-api`; see [The mod API reference](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/reference/api.md) for how to open it.

If an API you need is missing, check the [Modding roadmap](/docs/modding-roadmap) and [open a `mod API:` issue](https://github.com/horizon-rust/horizon/issues/new) on `horizon-rust/horizon`.

## Compatibility across Nightlies

Every code mod pins a specific Horizon build, but a native mod that sticks to `mod_api` (with no nested `[native.*]` tables or declared game internals) automatically carries forward to newer Nightlies whenever nothing it calls has changed—the launcher checks and compiles it on the fly.

- Run `cargo horizon-mod fits` to check whether your mod fits the latest Nightly.
- Run `cargo horizon-mod update` to inspect any breaking changes line by line before moving your pin.

See [Checking a mod against a build](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/native-mods/14-checking-a-mod-against-a-build.md) for details.

Next: [Content mods](/docs/content-mods).
