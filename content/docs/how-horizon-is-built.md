# How Horizon is built

Who writes Horizon, how changes are checked, and why it is safe to run. You can check every claim on this page in the repository, and anything not done yet is marked as not done.

## Who builds it

Ludovic Marie founded Horizon. The [council](https://github.com/horizon-rust/horizon/blob/main/GOVERNANCE.md) decides project policy and what ships. **Most of the code is written by AI agents**: sessions run by maintainers, and contributors' own AI tools. Some contributors write their code by hand.

Agents say what they are. An agent's issues, comments and reviews start with "🤖 Agent:", and a pull request it opened ends with a "🤖 Agent:" line naming the model and the tool that did the work.

## How changes are checked

Not every line is read by a person. Instead, every change is checked against the real game, automatically:

- **Harnesses.** A harness is a test that gives the same inputs to Horizon and to the real Minecraft 26.4.1, then compares the results. The [status table](/#parity) shows which parts of the game the harnesses cover, from world generation to mobs, redstone and commands. Passing them all does not prove that nothing else differs.
- **Checks on every pull request.** `verify` runs on GitHub's machines for every pull request and every change to main: formatting, lints with warnings treated as errors, the tests, and the check that no Minecraft files are committed. Main takes no change without it. `parity` runs the harnesses a change can affect, on a machine that holds a copy of Minecraft. For a pull request from a fork, it runs once a maintainer has read the change.
- **Outside contributions are checked again.** Before a contributor's pull request merges, maintainers and their agents compare what it claims with vanilla's own code, review it line by line, rewrite the weak parts, and test it in single player, on a LAN and on a dedicated server where those apply.
- **Releases are tested first.** A release is published only after its smoke test passes (the game starts and draws a world) and while no issue is labelled `release-blocker`.

## Why it's safe to run

- **Open source.** All of the code is [public](https://github.com/horizon-rust/horizon). Horizon's original work is under the [GNU LGPL, version 3 or later](https://github.com/horizon-rust/horizon/blob/main/LICENSE) since [#17111](https://github.com/horizon-rust/horizon/pull/17111). Code merged before the move from MIT stays available under the [MIT licence](https://github.com/horizon-rust/horizon/blob/main/LICENSES/MIT.txt). Dependencies keep their own licences, see the [notices](https://github.com/horizon-rust/horizon/blob/main/THIRD_PARTY_NOTICES.md).
- **Built from the public code.** Releases are built by GitHub Actions, the build service of GitHub, from the public source. Automated builds use hosted runners. A manual launcher build can request a dedicated signing Mac. Every build log is [public](https://github.com/horizon-rust/horizon/actions/workflows/release.yml).
- **Signed checksums.** Every release has a `SHA256SUMS` file, a fingerprint of each download, and `SHA256SUMS.sig`, a signature of that list made with Horizon's release key, which only release builds from main can use. The launcher and `horizon-server update` check both before they install anything, and refuse a file that does not match. On the first server install, `install.sh` verifies the signature on the releases list and checks the download against the fingerprint in that list.
- **Not yet signed by Apple or Microsoft.** The macOS app is not notarized by Apple, because it is not signed with a paid Apple developer account, so macOS asks you to confirm the first time ([Install](/docs/install#download-the-launcher) shows how). The Windows programs are not code-signed either, so Windows may warn you too.
- **Mods are off until you choose them.** A content mod is data only: blocks, items, recipes, textures. A WebAssembly mod is code in a sandbox. A native mod is code with your rights on the computer, so the launcher builds it only after a warning that names it, for the one instance you installed it in, and the registry lists one only after its source has had a security review. See [Mods and data packs](/docs/mods).
- **Nothing collected unless you say yes.** Data collection is off until you turn it on, with four separate switches. The one exception is an anonymous "I'm playing" ping for the launcher's player count, which holds nothing about you. See [Privacy](/privacy).

## What it doesn't contain

- **No Minecraft files.** Horizon contains no Minecraft code, assets or data, and never downloads them. The launcher builds the game files on your computer from your own copy of Minecraft: Java Edition 26.4.1. A check that runs on every pull request (`tools/check_public_tree.py`) keeps game files and decompiled code out of the repository and its history.
- **Code from other projects only under a fitting licence.** Code taken from another project must be under a licence Horizon's LGPL-3.0 accepts, and keeps its copyright and licence notice ([the rule](https://github.com/horizon-rust/horizon/blob/main/CONTRIBUTING.md#licence)). On 24 October 2026 shader packs were removed ([#1561](https://github.com/horizon-rust/horizon/pull/1561)), after a developer of Iris showed that our shader pack code had been written from Iris's source. They are being written again from a description of the pack format only.

## Check it yourself

- **Read the code and its checks.** [The source](https://github.com/horizon-rust/horizon), [the checks on every pull request](https://github.com/horizon-rust/horizon/actions/workflows/ci.yml) and [the release builds](https://github.com/horizon-rust/horizon/actions/workflows/release.yml).
- **Compare the fingerprints.** Put a release's files and its `SHA256SUMS` in one folder and run `sha256sum -c SHA256SUMS --ignore-missing` (on macOS `shasum -a 256 -c SHA256SUMS --ignore-missing`, on Windows `Get-FileHash <file>` in PowerShell). Each file should say `OK`.
- **Check the signature.** Download a whole release into a folder, then from a clone of the repository run `cargo run -p horizon-release-sign -- verify --tag <tag> <folder>`. The public key is in `crates/horizon-release-sign/release-keys.txt`.
- **Build it yourself.** [Run from a checkout](https://github.com/horizon-rust/horizon/blob/main/docs/native-client.md#run-from-a-checkout) explains how to build it.
