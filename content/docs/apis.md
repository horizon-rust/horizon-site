# APIs at a glance

Horizon is built to be extended and automated. Mods, shaders, AI agents, server panels, and launcher scripts each get a versioned API with an explicit stability level and a reference generated directly from code.

## API surfaces

| Surface | Audience | What it offers today | Stability |
| --- | --- | --- | --- |
| **Mods** | Mod authors | Unified `.hmod` packages (`api = "0.2"`): data-driven content mods, native Rust mods, and sandboxed WebAssembly mods on `horizon-mod-api` | experimental |
| **Shaders** | Shader authors | Shader API 0.2: WGSL passes on Horizon's renderer stages with typed inputs and options (0.1 packs no longer load) | shader API 0.2 |
| **Agent control** | AI agents, scripts, tests | `horizon-ctl` CLI and MCP server: 96 commands to inspect and drive the game | preview |
| **Servers** | Hosts, panels, bots | `horizon-server` CLI, `server.toml`, and local HTTP control API (`/api/v1`) | stable |
| **Launcher** | Agents, pack makers | `horizon-launcher` CLI (46 commands) and MCP server | preview |
| **Data formats** | Tooling | Benchmark reports, telemetry, settings, and release checksums (worlds use vanilla's format) | per format |

Explore the generated references in [the API portal](/docs/api), or jump to [Make a mod](/docs/make-a-mod), the [Modding roadmap](/docs/modding-roadmap), the [Modding Book](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md), [AI agents](/docs/agents), or [Host a server](/docs/hosting).

## Stability levels

- **Stable:** Additive changes only within a major version. Breaking changes ship under a new major version served alongside the old one for at least 180 days.
- **Preview:** Documented and tested; breaking changes move to a new minor line (e.g. `0.1` → `0.2`) after at least 30 days of overlap and deprecation.
- **Experimental:** Opt-in and may change between releases.

Each API tracks its own version independent of the game build. See [API stability and versioning](https://github.com/horizon-rust/horizon/blob/main/docs/api/stability.md).

## Design principles

- **Built for Horizon's architecture:** Rust, `wgpu`, and a dedicated server thread—not a clone of Java mod loaders or server wrappers. Vanilla Minecraft 26.4.1 remains the spec for game concepts (IDs, commands, data packs).
- **Safe by default, zero cost when unused:** Content mods execute no code; WebAssembly mods run sandboxed; native mods require explicit user trust before local compilation; control sockets bind strictly to localhost behind user-only permissions or tokens.
- **References that cannot drift:** CLI and HTTP references are generated from source tables and verified in CI so documentation stays in lockstep with the code.
