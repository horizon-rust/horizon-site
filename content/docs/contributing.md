# Contribute

Horizon is open source and takes pull requests. For features in the original game, vanilla is the specification.

Questions and ideas are welcome on [Discord](https://discord.gg/HcTeMZxe5E). Bugs and feature requests go in [the issue tracker](https://github.com/horizon-rust/horizon/issues). Check for an existing pull request and choose an unassigned issue that is available to claim. Comment `/claim` before starting and `/unclaim` if you stop.

You can also [report a bug](/docs/troubleshooting#report) or [run a benchmark](/docs/performance) and share your results. See [everyone who has contributed](/#contributors).

## The repository

[horizon-rust/horizon](https://github.com/horizon-rust/horizon) holds the game and the launcher, plus the tools, tests and docs that build, check and release them. This website is built in a separate repository; its API pages come from the game's `docs/api/`.

- `crates/` is the game, as Rust crates: the client, the server, the world and protocol code, the mod system, the design tokens and more.
- `launcher/` is the launcher, a GPUI app with its own Cargo workspace.
- `tools/` holds the parity harness drivers, the parity runner, the release tools and the self-check.
- `tests/` holds the Python tests, `benchmarks/` the published results and `packaging/` the installers.
- `docs/` holds the developer documentation, [indexed here](https://github.com/horizon-rust/horizon/blob/main/docs/README.md): the native client, the design system, world generation, the parity workflow, the release flow and more.

## Build it

For a source checkout, use stable Rust, JDK 25 and, for development harnesses, Python 3.11 or newer. Linux also needs the ALSA and udev headers (`libasound2-dev libudev-dev`). Checkout preparation uses your own Minecraft 26.4.1 installation and a server jar you download yourself. See [Run from a checkout](https://github.com/horizon-rust/horizon/blob/main/docs/native-client.md#run-from-a-checkout) for prerequisites and paths.

```sh
git clone https://github.com/horizon-rust/horizon.git
cd horizon
cargo run --release -p horizon-prepare -- --prepare --server-jar ~/Downloads/server.jar
cargo run --release -p horizon-prepare -- sounds
cargo run --release -p horizon-game -- --render-distance 12
```

Everything prepared lands in the git-ignored `.local/`. It is derived from the game: never commit it or share it. The launcher is its own workspace: `cd launcher && cargo run`. The website has its own [repository and npm instructions](https://github.com/horizon-rust/horizon-site#readme).

## Parity harnesses

A **harness** is a `tools/test_*_parity.py` script. It drives the same inputs through Horizon and through the vanilla client and server bytecode from your own copy of the game, and checks that the outputs are identical.

- **Read the vanilla code before writing Horizon's.** `tools/rea_vanilla.py` queries the pinned game bytecode, for example `python3 tools/rea_vanilla.py method net.minecraft.world.level.block.DispenserBlock dispenseFrom`. Say in your pull request which vanilla classes and methods you followed.
- **Gameplay changes come with a harness**, new or extended, so the next change cannot silently break them. Copy a nearby one.
- `python3 tools/parity.py` runs the harnesses a change can affect. [The parity workflow](https://github.com/horizon-rust/horizon/blob/main/docs/parity-workflow.md) explains the rest.
- Horizon's own features (the launcher, the new menus) follow [the design system](https://github.com/horizon-rust/horizon/blob/main/docs/design-system.md) and stay off by default wherever they would change the vanilla look.
- Everything players run is Rust. Python and Java are fine for dev tools and harness drivers, never for player-facing code.

## How pull requests are checked

1. **Self-check first.** Run `python3 tools/pr_ready.py` and paste the block it prints into your pull request. It runs rustfmt, clippy with warnings denied, the tests of the crates you touched, the Python tests, and the public-tree check. It runs harnesses for changes to harness infrastructure; use `--harnesses` to run affected harnesses locally.
2. **Checks** select jobs based on the changed files. See the [checks workflow](https://github.com/horizon-rust/horizon/actions/workflows/ci.yml) and [runner inventory](https://github.com/horizon-rust/horizon/blob/main/docs/ci-runners.md).
3. **Parity** compares affected behaviour against the game. Follow the [current procedure for parity runs](https://github.com/horizon-rust/horizon/blob/main/docs/release-flow.md#the-parity-job) for your branch or fork.
4. **Small pull requests.** One change each, under about 3000 lines of code, with the exclusions described in [CONTRIBUTING.md](https://github.com/horizon-rust/horizon/blob/main/CONTRIBUTING.md#pull-requests).
5. **Labels.** `feature` when players get something new, `skip-release` when they see no change, nothing for a fix. We set them if you cannot.
6. **"Allow edits by maintainers."** Tick it. When something small is left, we push the fix ourselves instead of sending you back.

Player changes are batched into Nightlies. Publication requires a passing smoke test and no open release blocker. See [the release flow](https://github.com/horizon-rust/horizon/blob/main/docs/release-flow.md).

## What never goes in

Never commit game files, decompiled source or prepared resources. `tools/check_public_tree.py` rejects them, and `git config core.hooksPath .githooks` runs it before every commit. Tracked Java is allowed only under the project's own `dev/horizonlab` namespace.

[CONTRIBUTING.md](https://github.com/horizon-rust/horizon/blob/main/CONTRIBUTING.md) is the short version of this page, and the [contributors](/#contributors) are listed on the home page.
