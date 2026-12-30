# Publish a mod

Horizon's mod registry ([horizon-rust/horizon-mods](https://github.com/horizon-rust/horizon-mods)) powers [playhorizon.dev/mods](/mods) and the launcher's **Mods** browser. Every download is verified against its registry SHA-256 before installation, and every new project is reviewed by a person.

## Before you submit

1. **Bump your version.** Set a unique `version` in `horizon-mod.toml` (e.g. `1.0.0`). Published files are immutable.
2. **Build the `.hmod`.** Run `cargo horizon-mod build` (add `--wasm` for WebAssembly mods) to produce `target/horizon-mod/<id>.hmod`.
3. **Run the registry check.** Confirm `cargo horizon-mod check target/horizon-mod/<id>.hmod` passes cleanly ([Test a mod](/docs/test-a-mod#check-it-as-the-registry-does)).
4. **Publish your source.** Host the source in a public repository under an [SPDX](https://spdx.org/licenses/) open-source licence (such as `MIT`, `Apache-2.0`, or `GPL-3.0-or-later`). Reviewers verify the package against your source.

## Sign it

Signing is optional but strongly recommended. Once your registry entry records a public key, all future updates must be signed by the matching secret key.

Install [minisign](https://jedisct1.github.io/minisign/) (`brew install minisign`, `scoop install minisign`, or your Linux package manager) and generate a key pair once:

```sh
minisign -G -p horizon-mods.pub -s horizon-mods.key
```

Back up `horizon-mods.key` and its passphrase safely; rotating a lost key requires manual maintainer help. Your public key is the last line of `horizon-mods.pub` (starting with `RW`).

Sign each release and verify it locally:

```sh
minisign -S -s horizon-mods.key -m target/horizon-mod/greeter.hmod
cargo horizon-mod check target/horizon-mod/greeter.hmod --key "RW…your public key…" --signature target/horizon-mod/greeter.hmod.minisig
```

## Submit via pull request

All `.hmod` mods and `.hshader` shader packs publish through a pull request on `horizon-rust/horizon-mods`:

1. Upload your `.hmod` (and `.minisig`, if signed) to a GitHub Release on your own repository.
2. Open a pull request on `horizon-rust/horizon-mods` adding or updating `mods/<id>.toml` with the new version, filename, and SHA-256.
3. Include the release download URL (`https://github.com/<you>/<repo>/releases/download/<tag>/<file>`) in the PR description.

Automation fetches the linked release asset, verifies its filename and SHA-256, stages it, and posts the `cargo horizon-mod check` report on your PR. External download hosts or PRs with more than three files are staged manually by a maintainer ([Staging by hand](https://github.com/horizon-rust/horizon-mods#staging-by-hand)). Full step-by-step instructions are in the [horizon-mods Submit guide](https://github.com/horizon-rust/horizon-mods#submit).

> The [legacy pack form](/mods/submit) accepts only `.hpack` modpacks and `.zip` resource, data, and shader packs.

## Review and publication

A human reviewer checks your PR, source code, and automated check report. Native mods receive a security review because they run with the player's permissions—clearly explain what your mod does and does not touch.

Once merged, your release publishes to `horizon-mods` within minutes, appears at `playhorizon.dev/mods/<id>`, and shows up in the launcher. See the [mod policy](/mods/policy) for what the registry accepts.

## Updates and fast-track packs

Publish updates by adding a new version to `mods/<id>.toml` in the same way. Only listed owners can add versions, and every code/content mod version is reviewed again.

Owner updates for **resource packs**, **`.hshader` shader packs**, and **data packs** auto-merge once automated checks pass, provided the PR is ready for review (not a draft), only adds versions to that entry, is opened by an account in `owner_ids`, and does not publish two versions on the same day. See the [mod index reference](/docs/api/mod-index) and [horizon-mods README](https://github.com/horizon-rust/horizon-mods#submit) for the exact rules.

## Legacy formats and shader packs

- **`.hnmod` mods:** Launchers from 0.2.70 onward do not load legacy `.hnmod` archives (`horizon-mixin.toml`, `compatibility.json`). Repackage as `.hmod` ([Make a mod](/docs/make-a-mod)) and publish a new version.
- **Shader packs:** Build Horizon shader packs with `horizon-shader` targeting [shader API 0.2](/docs/api/shaders); API 0.1 packs no longer load.

## Reports and takedowns

Anyone can report a listing from its registry page. Harmful projects are taken down: the launcher refuses their files and disables installed copies with an explanation.
