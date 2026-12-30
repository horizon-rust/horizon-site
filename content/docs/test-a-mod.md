# Test a mod

Run fast local checks before players ever see your mod: unit tests for logic, `cargo horizon-mod check` for packaging and SDK compatibility, and a quick pass inside the game.

## Code mods

### Unit tests and `FakeHost`

- Pure Rust logic (formatting, math, argument parsing) tests normally with `#[test]` and `cargo test`.
- Code that interacts with the game can enable the `testing` feature on `horizon-mod-api` in `[dev-dependencies]` and drive hooks against `mod_api::testing::FakeHost`—setting up fake players, blocks, and items without launching the game. See [Testing a mod](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/testing.md) in the Modding Book.

### Static checks and Nightly fit

Inside your mod folder:

```sh
cargo horizon-mod check
```

This validates manifest and package rules, runs `cargo check` for both native and WebAssembly targets against the pinned SDK (requires `rustup target add wasm32-unknown-unknown`), and summarizes which APIs your mod uses.

Use `cargo horizon-mod fits`—locally or on a scheduled CI job—to check whether your mod still fits the latest Nightly. Mods pinned to a single build via nested `[native.*]` tables or declared game internals cannot be checked automatically (`fits` reports "cannot tell"; see [CLI commands](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/reference/sdk/05-commands.md)).

### Test in-game

Load your mod as described in [See it in the game](/docs/make-a-mod#see-it-in-the-game) and verify:

- **Options → Mods:** Your mod's metadata, **Config** screen (if any), and zero red load errors.
- **Commands and edge cases:** Empty arguments, valid inputs, and invalid inputs.
- **All play modes:** Single player, Open to LAN, and a dedicated server ([Multiplayer modding](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/native-mods/11-multiplayer.md)).
- **Persistence:** Quit and relaunch to confirm settings and attachments save cleanly.

> **Avoid panics in native mods.** Native mods run inside the game process, so an uncaught panic crashes the game. Prefer `Option` and `Result` for recoverable errors.

## Content mods

Load your folder with `--dev-mod` ([Try it and share it](/docs/content-mods#try-it-and-share-it)) and inspect `logs/latest.log` in your game folder after startup—invalid assets or recipes are logged and skipped. Check:

- Every block: placement, mining with and without the required tool, and drops.
- Every recipe: crafting table, furnace, and recipe book.
- Every name and texture: inventory, hotbar, and in-world rendering.

## Check it as the registry does

Before submitting, run the exact check the registry runs on your packaged archive:

```sh
cargo horizon-mod check target/horizon-mod/greeter.hmod
```

This verifies archive size, SHA-256, manifest, and contents without executing code. It also checks `.hpack` modpacks, `.zip` resource packs, and `.hshader` shader packs.

- Add `--json` for machine-readable CI output.
- Add `--key <public key> --signature <file>.minisig` to verify your signature ([Sign it](/docs/publish-a-mod#sign-it)).

The registry runs this check plus its own policy checks ([horizon-mods README](https://github.com/horizon-rust/horizon-mods#submit)), followed by human review (and a source security review for native mods).

Next: [Publish a mod](/docs/publish-a-mod).
