# Performance

Horizon is engineered to run Minecraft with less memory, zero JVM garbage-collection pauses, and modern GPU utilization. Here is what Horizon does differently, what we have measured, and how to benchmark your own hardware.

## Why Horizon is fast

- **Native Rust binary:** Compiled directly for your CPU—no JVM warm-up and no GC stutters.
- **Vanilla-accurate simulation budget:** Mobs, minecarts, and dropped items outside simulation distance only evaluate despawn rules, matching vanilla.
- **Off-thread chunk pipeline:** Chunk generation, lighting, meshing, and disk saves run on background worker threads.
- **Batched GPU rendering:** Terrain sections share one vertex arena drawn via indirect multi-draw calls per pass, with frustum and cave culling.
- **Optional distant terrain:** [LOD distance](/docs/settings#distant-terrain-lod) renders up to 1024 chunks of terrain without simulating them.
- **Native dedicated server:** `horizon-server` runs without Java (see [Servers](#servers)).

## Client benchmarks

### Horizon vs. vanilla and Sodium

`tools/perf_bench.py` runs Horizon, vanilla 26.4.1, and vanilla with Sodium, Lithium, FerriteCore, and ImmediatelyFast on the same machine, world, camera path, and settings ([methodology](https://github.com/horizon-rust/horizon/blob/main/docs/benchmark.md)). Published comparisons—including scenes where Java is still faster—live on the [Benchmarks page](/benchmarks), along with hardware estimates and community submissions (shown once at least three installs share a GPU and CPU).

### Internal renderer progress (RTX 4080)

Comparing Horizon before and after renderer optimization across village, forest, ocean, and mountain flythroughs (`tools/graphics_bench.py`; full tables in [docs/graphics.md](https://github.com/horizon-rust/horizon/blob/main/docs/graphics.md#results)):

| Render distance | Scene | Before → After | Notes |
| --- | --- | --- | --- |
| **8 chunks** | Village | **363 → 2,409 FPS** | 1% lows improved from 21.6 to 160.8 FPS |
| **16 chunks** | Village / Forest | **8 → 1,041 FPS** / **28 → 316 FPS** | — |
| **32 chunks** | Village | **4 → 48 FPS** | Still stutters during chunk loading (tick-bound, not GPU-bound) |

### Benchmark your own machine

Close heavy apps, plug in laptops, and run:

```sh
horizon-launcher play --arg=--benchmark --arg=standard
```

- Pass `--arg=--render-distance --arg=16` to test a specific render distance (your other settings are used as-is and recorded in the report).
- Replace `standard` with `village`, `forest`, `ocean`, or `mountain` to fly a single scene.
- The benchmark creates a temporary `horizon-benchmark` world (never touching your saves), disables VSync/FPS caps for the run only, and exits automatically.

Reports are written as `.json` files ([format spec](https://github.com/horizon-rust/horizon/blob/main/docs/benchmark-report.md)) to:

| System | Benchmark folder |
| --- | --- |
| **Linux** | `~/.local/share/horizon/benchmarks` |
| **macOS** | `~/Library/Application Support/horizon/benchmarks` |
| **Windows** | `%APPDATA%\horizon\benchmarks` |

**Share your results** on the [Benchmarks page](/benchmarks) via `horizon-launcher data benchmark <report.json>` (previews stripped payload and asks before uploading; `horizon-launcher data allow benchmarks` opts into automatic uploads—see [Privacy](/privacy)), or drop the `.json` in Discord.

## Servers

Our four-way bot benchmark compared `horizon-server` against vanilla 26.3, Paper, and Fabric + Lithium on a 4-thread laptop CPU (i7-7500U) with 1–50 active bots exploring and walking around spawn:

| Metric | Horizon | Java servers (vanilla / Fabric+Lithium / Paper) |
| --- | --- | --- |
| **RAM (1 → 50 players)** | **0.7 → 1.1 GB** | 3.4–4.5 GB (4 GB heap) — **3.8×–4.8× more** |
| **Startup time** | **8–9 s** | 15 s (vanilla), 17 s (Fabric), 19–22 s (Paper) |
| **CPU (10+ players)** | **Lowest of all four** | Higher across all Java servers |
| **Slowest ticks (10+ players)** | **Shortest tail latency** | Longer spikes on Java servers |
| **50 players** | **20 TPS** | Paper: 20 TPS · Fabric+Lithium: 17 TPS · Vanilla: watchdog killed |

At low player counts (1–10), Paper and Fabric + Lithium had shorter average ticks than Horizon; from 25 players upward, Horizon beat both vanilla and Fabric + Lithium. For more than 50 active players, use a higher-core CPU. Full report: [benchmarks/server-four-way-2026-10-19](https://github.com/horizon-rust/horizon/blob/main/benchmarks/server-four-way-2026-10-19/README.md).

## Profiling frame spikes

Set `HORIZON_SPIKES=MS` to log what caused any frame slower than `MS` milliseconds (documented in [docs/graphics.md](https://github.com/horizon-rust/horizon/blob/main/docs/graphics.md#benchmark)).
