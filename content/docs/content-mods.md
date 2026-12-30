# Content mods

A content mod adds blocks, items, recipes, loot tables, tags, and structures using data and asset files only—no Rust code and no compiler. Each block or item inherits from a vanilla template and overrides only what differs, using standard Minecraft 26.4.1 data pack and resource pack formats.

## Project layout

A content mod is a folder during development and a `.hmod` zip when shared. Example layout for a `ruby` mod:

```text
ruby/
├── horizon-mod.toml
├── data/ruby/horizon/block/ruby_block.json         block definition
├── data/ruby/horizon/item/ruby.json                item definition
├── data/ruby/recipe/ruby_block.json                crafting recipes
├── data/ruby/recipe/ruby_from_ruby_block.json
├── data/ruby/loot_table/blocks/ruby_block.json     block drops
├── data/minecraft/tags/block/mineable/pickaxe.json vanilla tag additions
├── data/minecraft/tags/block/needs_iron_tool.json
├── assets/ruby/blockstates/ruby_block.json         models & textures
├── assets/ruby/models/block/ruby_block.json
├── assets/ruby/models/item/ruby.json
├── assets/ruby/items/ruby.json
├── assets/ruby/items/ruby_block.json
├── assets/ruby/textures/block/ruby_block.png
├── assets/ruby/textures/item/ruby.png
└── assets/ruby/lang/en_us.json                     display names
```

## The manifest

Place `horizon-mod.toml` at the mod root:

```toml
id = "ruby"
name = "Ruby"
version = "0.1.0"
description = "A ruby gem and a block of ruby"
authors = ["You"]
api = "0.2"
side = "both"
capabilities = ["registries"]
```

| Key | Purpose |
| --- | --- |
| `id` | 1–64 characters (`a-z`, `0-9`, `_`). Namespace for blocks/items (`ruby:ruby_block`) and key in `horizon-mods.txt`. Keep it stable once published. |
| `name`, `description`, `authors` | Shown on the **Mods** screen and registry. |
| `version` | Semver string such as `0.1.0`. Must increase on each published release. |
| `api` | `"0.2"`, the content mod format version. |
| `side` | `"client"` (default), `"both"`, or `"server"`. |
| `capabilities` | `["registries"]`. |
| `namespaces` | Optional list of additional namespaces owned by this mod (see [Namespaces](#namespaces)). |

Unknown keys are rejected as errors.

## Blocks

Create `data/<id>/horizon/block/<name>.json` to register `<id>:<name>`. It inherits behaviour, block states, and collision shapes from `template`:

```json
{
  "template": "minecraft:iron_block",
  "properties": {
    "hardness": 4.0,
    "light": 3,
    "sounds": "minecraft:amethyst_block",
    "map_color": 28
  }
}
```

| Key | Meaning |
| --- | --- |
| `template` | Vanilla block to copy (e.g. `minecraft:iron_block`, `minecraft:oak_door`, `minecraft:diamond_ore`). |
| `properties.hardness` | Mining time (`-1` for unbreakable). |
| `properties.explosion_resistance` | Blast resistance. |
| `properties.light` | Emitted light level (`0`–`15`). |
| `properties.requires_tool` | When `true`, drops nothing unless mined with a matching tagged tool. |
| `properties.friction` | Surface slipperiness (ice is `0.98`). |
| `properties.map_color` | Vanilla map colour id (`0`–`61`). |
| `properties.sounds` | Vanilla block whose sound group to reuse. |
| `item` | Set to `false` to skip generating a matching block item (defaults to `true`). |

Any omitted property falls back to the template's value.

## Items

Create `data/<id>/horizon/item/<name>.json` to register `<id>:<name>`:

```json
{ "template": "minecraft:diamond", "rarity": "uncommon" }
```

Optional overrides include `max_stack_size` (`1`–`99`) and `rarity` (`common`, `uncommon`, `rare`, or `epic`).

## Recipes, loot, tags, models, and structures

Everything else uses vanilla 26.4.1 formats (the [Minecraft Wiki data pack guide](https://minecraft.wiki/w/Data_pack) applies):

- **Recipes and loot tables:** `data/<id>/recipe/` and `data/<id>/loot_table/`.
- **Tags:** Put your own in `data/<id>/tags/`, vanilla additions in `data/minecraft/tags/`, and cross-mod convention tags in `data/c/tags/`. Tags append by default; `"replace": true` clears earlier entries and logs a notice.
- **Models, block states, and textures:** `assets/<id>/`, supporting vanilla parents such as `minecraft:block/cube_all`.
- **Translations:** `assets/<id>/lang/en_us.json` (e.g. `"block.ruby.ruby_block": "Block of Ruby"`).
- **Structures:** Content mods can ship structures, template pools, and structure sets in their namespace, and inject pieces into vanilla villages or other mods' pools. See the Modding Book's [content mods chapter](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/content-mods.md).

## Namespaces

Your files live under `assets/<id>/` and `data/<id>/`, plus `data/minecraft/tags/`, `data/c/tags/`, and `assets/minecraft/atlases/`.

If you are porting a Java mod whose files use additional namespaces, declare them in `horizon-mod.toml`:

```toml
namespaces = ["kaisyn", "towns_and_towers"]
```

Declared namespaces work like your primary `id` ([Namespaces and limits](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/content-mods.md#namespaces-and-limits)). `minecraft`, `c`, and `horizon` cannot be claimed, and two enabled mods cannot own the same namespace—Horizon keeps the first and logs the conflict.

## Limits and multiplayer

- **Package limits:** Vanilla resource-name characters only; up to 65,536 files, 16 MiB per file, and 512 MiB total.
- **Fault tolerance:** Unreadable asset or data files (bad JSON, typos in recipes) are logged and skipped while the rest of the mod loads. Unknown keys in block or item definitions refuse the mod and display the reason on its row in **Mods**.
- **Multiplayer:** Server and clients must run the same registry-adding content mods. Players with mismatched blocks, items, effects, entity types, or menus are refused on join ([Modpacks registry rules](https://github.com/horizon-rust/horizon/blob/main/docs/modpacks.md#registries-02-data-driven-blocks-items-and-mob-effects)).

## Start a content mod

Install `cargo horizon-mod` (requires [Rust](https://rustup.rs)) and scaffold a starter mod:

```sh
cargo install --locked --git https://github.com/horizon-rust/horizon cargo-horizon-mod
cargo horizon-mod new my-blocks
```

This creates a working mod with a **Glowing Amethyst** block, complete with block state, model, item model, name, loot table, recipe, and pickaxe tag.

## Try it and share it

**Iterate locally:** In the launcher's **Settings → Game arguments**, add `--dev-mod "/path/to/ruby"` and press **Play** (remove it when done). If you build `horizon-client` from source, `cargo horizon-mod run --game <path>` packages and launches automatically. Restart the game after editing files.

**Package and verify:**

```sh
cargo horizon-mod build
cargo horizon-mod check target/horizon-mod/ruby.hmod
```

`build` validates your files and creates `target/horizon-mod/<id>.hmod`. `check` runs the same verification the registry uses. Players drop the `.hmod` into `horizon-mods/` ([Mods](/docs/mods)), or install it once you [publish it](/docs/publish-a-mod).

Need custom behaviour like a HUD, command, or event hook? Pair your content with a [code mod](/docs/make-a-mod), and check the [Modding roadmap](/docs/modding-roadmap) for upcoming data-driven templates.

Next: [Test a mod](/docs/test-a-mod).
