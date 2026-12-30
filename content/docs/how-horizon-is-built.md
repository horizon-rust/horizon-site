# How Horizon is built

Who maintains Horizon, how changes are tested against vanilla, and how you can verify every release yourself.

## Who builds it

Horizon was founded by Ludovic Marie, with project policy and release decisions made by the [council](https://github.com/horizon-rust/horizon/blob/main/GOVERNANCE.md) (see [who runs Horizon](/people)). **Most of the codebase is written by AI agents** operated by maintainers and contributors, alongside hand-written contributions.

Agent activity is always disclosed: agent issues, comments, and reviews begin with `🤖 Agent:`, and agent-authored pull requests end with a `🤖 Agent:` line naming the model and tool used.

## How changes are checked

- **Parity harnesses:** Automated harnesses feed identical inputs to Horizon and Minecraft 26.4.1 and assert matching outputs. Passing harnesses catch regressions, though they cannot cover every edge case.
- **PR and main CI:** The [checks workflow](https://github.com/horizon-rust/horizon/actions/workflows/ci.yml) runs formatting, lint, crate tests, and public-tree checks based on touched files ([parity workflow](https://github.com/horizon-rust/horizon/blob/main/docs/parity-workflow.md); [fork parity procedure](https://github.com/horizon-rust/horizon/blob/main/docs/release-flow.md#the-parity-job)).
- **Human and agent review:** External pull requests are checked against vanilla's implementation, reviewed line by line, and tested across single player, LAN, and dedicated servers where applicable.
- **Release gates:** Nightlies publish only after smoke tests pass (launching and rendering a world) with no open `release-blocker` issues.

## Why it's safe to run

- **Open source:** All code is public at [horizon-rust/horizon](https://github.com/horizon-rust/horizon) under [LGPL-3.0-or-later](https://github.com/horizon-rust/horizon/blob/main/LICENSE) since [#17111](https://github.com/horizon-rust/horizon/pull/17111) (pre-relicence code remains available under [MIT](https://github.com/horizon-rust/horizon/blob/main/LICENSES/MIT.txt); see [THIRD_PARTY_NOTICES.md](https://github.com/horizon-rust/horizon/blob/main/THIRD_PARTY_NOTICES.md)).
- **Public CI builds:** Linux, Windows, and macOS binaries are built from public source on GitHub Actions ([runner inventory](https://github.com/horizon-rust/horizon/blob/main/docs/ci-runners.md), [release logs](https://github.com/horizon-rust/horizon/actions/workflows/release.yml)).
- **Signed checksums:** Every release ships `SHA256SUMS` and a release-key signature `SHA256SUMS.sig`. Both the launcher and `horizon-server update` verify signatures and checksums before installing; `install.sh` verifies them on first install as well.
- **No Apple/Microsoft code signing yet:** macOS and Windows may display first-run warnings because releases are not yet signed with paid Apple/Microsoft certificates ([Install](/docs/install#download-the-launcher) explains how to allow the app).
- **Mod boundaries:** Content mods run no code; WebAssembly mods are sandboxed; native mods compile locally only after explicit user confirmation ([Mods](/docs/mods)).
- **Privacy controls:** Telemetry, crash reports, bug reports, and benchmark uploads are opt-in. Anonymous player count and *Show me as Horizon* / *Horizon logos* are on by default with separate toggles ([Privacy](/privacy#game)).

## Clean-room and Mojang boundaries

- **No Mojang files:** The repository contains no Minecraft code, assets, or data. Preparation runs locally from your own copy of Minecraft 26.4.1 (or files downloaded from Mojang for your signed-in account). `tools/check_public_tree.py` blocks Mojang files on every PR.
- **Compatible licences only:** Third-party code must be compatible with LGPL-3.0 and retain its original notices ([licence rule](https://github.com/horizon-rust/horizon/blob/main/CONTRIBUTING.md#licence)). When Iris developers showed in October 2026 that earlier shader pack code had derived from Iris's source, it was removed ([#1561](https://github.com/horizon-rust/horizon/pull/1561)) and rebuilt clean-room from the format specification alone.

## Check it yourself

- **Inspect source and CI:** [Repository](https://github.com/horizon-rust/horizon) · [PR checks](https://github.com/horizon-rust/horizon/actions/workflows/ci.yml) · [Release builds](https://github.com/horizon-rust/horizon/actions/workflows/release.yml).
- **Verify checksums:** Place release downloads and `SHA256SUMS` in one folder and run `sha256sum -c SHA256SUMS --ignore-missing` (macOS: `shasum -a 256 -c SHA256SUMS --ignore-missing`; Windows: `Get-FileHash <file>`).
- **Verify release signatures:** Download a release folder and run `cargo run -p horizon-release-sign -- verify --tag <tag> <folder>` from a repo clone (public key: `crates/horizon-release-sign/release-keys.txt`).
- **Build from source:** Follow [Run from a checkout](https://github.com/horizon-rust/horizon/blob/main/docs/native-client.md#run-from-a-checkout).
