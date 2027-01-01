# Install and first launch

Download the launcher, install a Horizon build, and run the one-time game preparation from your copy of Minecraft: Java Edition 26.4.1. Setup takes a few minutes.

## What you need

- **A Microsoft account that owns Minecraft: Java Edition.** The launcher requires an eligible signed-in account to start the game.
- **Minecraft: Java Edition 26.4.1 game files.** After signing in, the launcher downloads what it needs from Mojang or reuses an existing 26.4.1 installation to prepare its own resources.
- **Java 25 (JDK), for preparation only.** The game and server run without Java. The launcher automatically uses Minecraft's bundled Java 25 or downloads it from Mojang; a local JDK such as [Eclipse Temurin 25](https://adoptium.net/temurin/releases/?version=25) also works.
- **A [supported system](/docs/#supported-systems).** Vulkan or OpenGL on Linux and Windows (plus DirectX 12 on Windows), and Metal on macOS.

## Download the launcher

Use the [Download button on the home page](/) to get the right package for your OS, or pick one from [launcher releases](https://github.com/horizon-rust/horizon/releases?q=launcher&expanded=true):

| System | Package & setup |
| --- | --- |
| **Linux (x86-64)** | Download `horizon-launcher-linux-x86_64.tar.gz`, extract it, and run `horizon-launcher`. |
| **macOS (Apple Silicon / Intel)** | Download `horizon-launcher-macos-arm64.dmg` (M1+) or `horizon-launcher-macos-x64.dmg` (Intel). Drag **Horizon** into **Applications** and open it from there. Because the app is not notarized with a paid Apple developer account, on macOS 14 and earlier right-click → **Open** → **Open**; on macOS 15+, open it once, then go to **System Settings → Privacy & Security → Open Anyway**. |
| **Windows (x64 / ARM64)** | Run `horizon-launcher-setup.exe` (`horizon-launcher-setup-arm64.exe` on Windows on ARM). Installs per-user without admin rights and self-updates. For a portable copy, extract `horizon-launcher-windows-x64.zip` (**Extract All**) and run `horizon-launcher.exe` from the extracted folder. |

You can [verify any release download](/docs/how-horizon-is-built#check-it-yourself) with its `SHA256SUMS` and `SHA256SUMS.sig` files. The launcher verifies signatures and checksums automatically when installing game builds.

## First launch

1. Open the launcher. On **Play**, click **Choose a version** if none is installed yet, then install the latest build on **Versions**.
2. Sign in with your Microsoft account that owns Minecraft: Java Edition and click **Play**. If 26.4.1 files are not present, the launcher downloads and prepares them automatically. To reuse an existing Minecraft folder, click **Choose…** next to the Minecraft folder and select **Prepare**.
3. Wait a few minutes until it reads **Prepared for Minecraft 26.4.1**, then click **Play**.

Worlds, options, and logs live in the shared game folder outside individual builds, so updating or removing builds never touches your saves:

| System | Game folder |
| --- | --- |
| **Linux** | `~/.local/share/horizon` |
| **macOS** | `~/Library/Application Support/horizon` |
| **Windows** | `%APPDATA%\horizon` |

> **Signing in.** When signed out, the launcher shows **Sign in to play**—click **Open link**, enter the shown code in your browser, and the launcher continues automatically. Once an owning account is signed in, you can also play under an offline name.

## Updating

- **Horizon builds:** The launcher checks for new Nightlies on startup and every 30 minutes. Enable **Install new versions automatically** to download builds in the background. Instances set to **Latest** follow the stream; pinned instances stay on their chosen build and are protected from pruning.
- **The launcher:** Self-updates from its own releases. When **A new version is available** appears, click **Update** (or close the launcher to apply on next launch).

### Stuck on an old launcher?

Self-updating requires write access to the launcher's location. Running directly from a macOS `.dmg`, leaving the app inside **Downloads** (macOS App Translocation), or launching from inside an unextracted Windows `.zip` blocks updates. Launchers 0.2.41 and older only report this in **Settings**; newer launchers show **Download again** in the sidebar.

If your launcher is older than the latest [launcher release](https://github.com/horizon-rust/horizon/releases?q=launcher&expanded=true), download and reinstall it once into **Applications** (macOS) or an extracted/installed folder (Windows). Your instances, worlds, and settings remain intact.

## Nightlies and pinned builds

Game Nightlies carry a date and build identifier (useful in bug reports). In an instance's version picker, choose **Latest** or pin a specific build. Enable **Show outdated Minecraft versions** in launcher settings to view older downloadable Minecraft versions; installed or pinned builds always remain available.

## Something went wrong?

See [Logs, crashes and bug reports](/docs/troubleshooting).
