# Make a mod

Go from an empty folder to a published Horizon mod—no Minecraft modding experience required. These pages are the concise walkthrough; the full reference lives in the [Modding Book](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md).

## Choose a mod kind

Every Horizon mod ships as a single `.hmod` archive containing `horizon-mod.toml`, optional `assets/` and `data/`, and (for code mods) Rust source or a compiled `mod.wasm`.

| | Content mod | Native mod | WebAssembly mod |
| --- | --- | --- | --- |
| **Contents** | `assets/` and `data/` (blocks, items, recipes, loot, tags, structures) | Rust crate on `mod_api` plus optional content | `mod.wasm` compiled from the same Rust crate |
| **How it runs** | Loaded at startup | Compiled locally by the launcher against the instance's prebuilt SDK | Executed in the game's Wasm sandbox with time/memory limits |
| **Safety** | Data only | Unsandboxed (user permissions) | Sandboxed |
| **Player needs compiler?** | No | Managed automatically by the launcher after player approval | No |

- **Start with a [content mod](/docs/content-mods)** if you only need new blocks, items, recipes, loot tables, tags, or structures.
- **Start with a code mod** if you need custom logic, commands, HUDs, or events. Native and WebAssembly mods share the same `horizon-mod-api` (`mod_api`) crate and source code; only the build target differs. WebAssembly mods cannot use the [native route](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/native-route.md) or items marked **Not on wasm** in the [API reference](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/reference/api.md).

For what is supported today and what is coming soon, check the [Modding roadmap](/docs/modding-roadmap).

## Install the CLI

All three mod kinds are scaffolded, checked, and packaged with `cargo horizon-mod`. You need [Rust](https://rustup.rs) 1.95 or newer:

```sh
cargo install --locked --git https://github.com/horizon-rust/horizon cargo-horizon-mod
```

You can also start from the [`horizon-mod-template`](https://github.com/horizon-rust/horizon-mod-template) repository on GitHub if you prefer cloning a starter project directly.

To run your mod in-game, install the [Horizon launcher](/docs/install) and set up an instance. The launcher uses its own managed Rust toolchain for native builds, while WebAssembly builds install their pinned Rust target via `rustup` on first run.

## Create a project

```sh
cargo horizon-mod new my-blocks                       # content mod
cargo horizon-mod new greeter --template native       # native Rust mod
cargo horizon-mod new greeter --template wasm         # WebAssembly mod
```

Code mods pin the current Nightly build by default (pass `--horizon <build>` to pick another) and fetch that build's SDK into `.horizon/sdk/`. Keep `.horizon/sdk/` out of git; after a fresh clone, run `cargo horizon-mod check` to re-fetch it. Use `cargo horizon-mod update` to move the pin to a newer Nightly.

Typical native mod layout:

```text
greeter/
├── horizon-mod.toml     manifest: id, version, and [native] build pin
├── Cargo.toml           depends on horizon-mod-api in .horizon/sdk/
├── src/lib.rs           Hooks implementation
├── assets/
└── data/
```

## See it in the game

**Native mods:** Make sure your instance has its Horizon build installed and prepared (**Prepare & play** in the launcher, or `horizon-launcher prepare --version <version>`), then build your mod into the instance:

```sh
horizon-launcher native-build . --instance "My Instance" --trust-native-code
```

The first build downloads any missing SDK files and the launcher's Rust/linker toolchain (up to several hundred MB on a cold cache). `--trust-native-code` records your approval to run native code on this install. Re-run `native-build` after each edit; compiler errors are written to the [build log](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/native-mods/05-build-log.md).

**WebAssembly mods:** Run `cargo horizon-mod build --wasm`, copy `target/horizon-mod/<id>.hmod` into your game folder's `horizon-mods/` directory, and add `mod.<id>:true` to `horizon-mods.txt` next to `options.txt`.

**Content mods:** See [Try it and share it](/docs/content-mods#try-it-and-share-it) for live dev-mod loading.

## The walkthrough

1. **Set up** (this page): install the CLI, create a project, and load it in-game.
2. **[The manifest](/docs/mod-manifest):** `horizon-mod.toml`, dependencies, and `.hmod` packaging.
3. **[Mod code](/docs/mod-code):** `Hooks`, `ServerHost` / `ClientHost`, and finding APIs.
4. **[Content mods](/docs/content-mods):** data-driven blocks, items, recipes, tags, and structures.
5. **[Test a mod](/docs/test-a-mod):** unit tests, `FakeHost`, `cargo horizon-mod check`, and in-game verification.
6. **[Publish a mod](/docs/publish-a-mod):** signing and submitting to [playhorizon.dev/mods](/mods).

## Missing a hook or API?

If your mod needs an API that does not exist yet, [open an issue](https://github.com/horizon-rust/horizon/issues/new) on `horizon-rust/horizon` with a title starting with `mod API:` describing what your mod needs to do.

Next: [The manifest](/docs/mod-manifest).
