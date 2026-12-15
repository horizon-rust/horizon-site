# Tutorials: a guided tour

Fourteen short lessons take you from nothing to a published Horizon mod. Each lesson is one
small task with commands and code you can type, and ends with the key ideas. The lessons build on each other;
you can also start at any of them.

## What you need

- Rust 1.95 or newer (`cargo`), and `rustup` for the WebAssembly lesson.
- The Horizon launcher with an instance to play in, for content and WebAssembly mods. Native mods build and
  run without the launcher.
- Minecraft: Java Edition, for the launcher's resource preparation.

## The lessons

| Lesson | What you end up with |
| --- | --- |
| [1. Set up the mod tool](/docs/tutorials/01-setup) | The `cargo horizon-mod` command, and your game folder and mod folders mapped out |
| [2. Make a content mod](/docs/tutorials/02-content-mod) | A glowing block packed as a `.hmod` |
| [3. Make a native mod](/docs/tutorials/03-native-mod) | A Rust mod that greets every player who joins |
| [4. Build the same mod for WebAssembly](/docs/tutorials/04-wasm-mod) | The same code as `mod.wasm`, sandboxed |
| [5. Hooks, events and hosts](/docs/tutorials/05-hooks) | Your first own hook: a block protection rule |
| [6. Parts: behaviour for one object](/docs/tutorials/06-parts) | A Part that changes one block's behaviour |
| [7. The manifest: capabilities and dependencies](/docs/tutorials/07-manifest) | A manifest that declares what the mod needs |
| [8. Registry keys](/docs/tutorials/08-keys) | Resolving names to keys, once, at load |
| [9. Capabilities, item storage and transactions](/docs/tutorials/09-storage) | A block that stores items, with rollback |
| [10. Settings and config files](/docs/tutorials/10-settings) | A mod the player configures |
| [11. Attachments: save data on the world](/docs/tutorials/11-attachments) | Your own data, saved with the world |
| [12. Test your mod with FakeHost](/docs/tutorials/12-testing) | Tests that run without the game |
| [13. Check and publish your mod](/docs/tutorials/13-publish) | A release in the mod registry |
| [14. When a mod misbehaves](/docs/tutorials/14-troubleshoot) | Reading the errors and fixing the usual ones |

## How the lessons relate to the other pages

- [Make a mod](/docs/make-a-mod) is the same path in its shortest form, and [the manifest](/docs/mod-manifest), [mod code](/docs/mod-code), [content mods](/docs/content-mods), [test a mod](/docs/test-a-mod) and [publish a mod](/docs/publish-a-mod) each cover one part in short form.
- [The modding book](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md) in Horizon's repository is the full reference: every hook, `Host` method and rule, with the concepts and how-tos behind these lessons.
- [The mod API reference](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/reference/api.md) documents every hook, event and `Host` method.

An example mod lives at <https://github.com/arismoko/horizon-machine-sample>.

