# Contribute

Horizon is open source and welcomes pull requests. For vanilla features, Minecraft: Java Edition 26.4.1 is the specification.

- **Discuss ideas:** [Discord](https://discord.gg/HcTeMZxe5E)
- **Find work:** Browse unassigned, claimable issues on [the issue tracker](https://github.com/horizon-rust/horizon/issues), check for existing PRs, comment `/claim` before starting, and `/unclaim` if you stop.
- **Non-code contributions:** [Report a bug](/docs/troubleshooting#report), [help translate](/docs/translations), or [run and share a benchmark](/docs/performance). See [everyone who has contributed](/#contributors).

## Repository map

[horizon-rust/horizon](https://github.com/horizon-rust/horizon) contains the game, launcher, tooling, and developer docs (this website lives in a separate repository and pulls its `/docs/api` pages from the game's `docs/api/`):

- `crates/` — Game Rust crates (client, server, world, protocol, mod system, design tokens).
- `launcher/` — GPUI desktop launcher (its own Cargo workspace).
- `tools/` — Parity harness drivers, parity runner, release tooling, and `pr_ready.py`.
- `tests/`, `benchmarks/`, `packaging/` — Python tests, benchmark reports, and installers.
- `docs/` — Developer docs ([index](https://github.com/horizon-rust/horizon/blob/main/docs/README.md)): native client, design system, worldgen, parity workflow, and release flow.

## Build from source

Prerequisites: stable Rust, JDK 25, Python 3.11+ (for harnesses), and on Linux `libasound2-dev libudev-dev`. You also need your own Minecraft 26.4.1 installation and downloaded `server.jar` ([Run from a checkout](https://github.com/horizon-rust/horizon/blob/main/docs/native-client.md#run-from-a-checkout)).

```sh
git clone https://github.com/horizon-rust/horizon.git
cd horizon
cargo run --release -p horizon-prepare -- --prepare --server-jar ~/Downloads/server.jar
cargo run --release -p horizon-prepare -- sounds
cargo run --release -p horizon-game -- --render-distance 12
```

Prepared resources land in git-ignored `.local/`—never commit or share them. Build the launcher with `cd launcher && cargo run`. For this website, see [horizon-rust/horizon-site](https://github.com/horizon-rust/horizon-site#readme).

## Parity harnesses and standards

A **parity harness** (`tools/test_*_parity.py`) runs identical inputs against Horizon and vanilla 26.4.1 bytecode and asserts matching outputs.

- **Read vanilla first.** Query bytecode with `python3 tools/rea_vanilla.py method net.minecraft.world.level.block.DispenserBlock dispenseFrom` and cite the vanilla classes/methods you followed in your PR.
- **Test gameplay changes with a harness.** Add or extend a harness for gameplay fixes, and run `python3 tools/parity.py` ([parity workflow](https://github.com/horizon-rust/horizon/blob/main/docs/parity-workflow.md)).
- **Horizon-only UI/features** follow [the design system](https://github.com/horizon-rust/horizon/blob/main/docs/design-system.md) and stay off by default where they alter the vanilla look.
- **Rust for everything players run.** Python and Java are restricted to developer tools and harness drivers.

## Opening a pull request

1. **Run self-checks:** Execute `python3 tools/pr_ready.py` (checks `rustfmt`, `clippy -D warnings`, touched crate tests, Python tests, and public-tree hygiene; add `--harnesses` to run affected harnesses locally) and paste its summary block into your PR.
2. **Keep PRs focused:** One change per PR, under ~3,000 lines of code (exclusions in [CONTRIBUTING.md](https://github.com/horizon-rust/horizon/blob/main/CONTRIBUTING.md#pull-requests)).
3. **CI and parity:** The [checks workflow](https://github.com/horizon-rust/horizon/actions/workflows/ci.yml) selects jobs from changed files ([runner inventory](https://github.com/horizon-rust/horizon/blob/main/docs/ci-runners.md)). For fork parity runs, see [the parity job](https://github.com/horizon-rust/horizon/blob/main/docs/release-flow.md#the-parity-job).
4. **Labels and edits:** `feature` for player-facing additions, `skip-release` for internal-only changes, none for fixes. Tick **Allow edits by maintainers** so small follow-ups can be pushed directly.

Merged player changes batch into Nightlies after passing smoke tests with no open `release-blocker` issues ([release flow](https://github.com/horizon-rust/horizon/blob/main/docs/release-flow.md)).

## What never goes in git

Never commit Mojang game files, decompiled sources, or prepared `.local/` data. `tools/check_public_tree.py` enforces this on every PR, and `git config core.hooksPath .githooks` runs it locally before each commit. Tracked Java is restricted to Horizon's own `dev/horizonlab` namespace.

See [CONTRIBUTING.md](https://github.com/horizon-rust/horizon/blob/main/CONTRIBUTING.md) for the condensed checklist.
