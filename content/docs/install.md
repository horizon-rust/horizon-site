# Install and first launch

Download the launcher, let it install Horizon, then prepare the game from your own copy of Minecraft. It takes a few minutes, and you do the preparation once.

## What you need

- **A Microsoft account that owns Minecraft: Java Edition.** Like other launchers, Horizon's launcher plays only while such an account is signed in.
- **Minecraft: Java Edition 26.4.1 game files.** The launcher can download the files from Mojang after you sign in with an account that owns Java Edition, or reuse a compatible existing installation. It prepares its own game resources from them.
- **Java 25, a JDK**, for the one-time preparation only (the game itself needs no Java). Nothing to install: the launcher uses the Java the Minecraft launcher downloaded for 26.4.1, or downloads that same Java from Mojang. A JDK you installed yourself (for example [Eclipse Temurin 25](https://adoptium.net/temurin/releases/?version=25)) works too.
- **A computer on the [supported list](/docs/#supported-systems).** Horizon supports Vulkan and OpenGL on Linux and Windows, plus DirectX 12 on Windows. On macOS it requires Metal.

## Download the launcher

Get the newest launcher from the [Download button on the home page](/), which picks the right file for your system, or from [the launcher releases](https://github.com/horizon-rust/horizon/releases?q=launcher&expanded=true).

- **Linux:** download `horizon-launcher-linux-x86_64.tar.gz`, extract it and run `horizon-launcher`.
- **macOS:** download `horizon-launcher-macos-arm64.dmg` for Apple Silicon (M1 or newer), or `horizon-launcher-macos-x64.dmg` for an Intel Mac (Apple menu, **About This Mac**: "Chip" means Apple Silicon, "Processor" Intel). Open it and drag Horizon onto Applications, then open it from Applications, not from the disk image. The first time, macOS says it cannot check the app, because it is not signed with a paid Apple developer account. On macOS 14 and earlier, right-click Horizon, choose **Open**, then **Open** again. On macOS 15 and later, open it once, then go to **System Settings, Privacy & Security** and choose **Open Anyway**. After that it opens normally.
- **Windows:** download `horizon-launcher-setup.exe` and run it (on a Windows on ARM PC, such as a Snapdragon laptop, `horizon-launcher-setup-arm64.exe` runs natively; the x64 one works there too). It installs the launcher for your account (no administrator needed) with a Start menu shortcut, and the launcher updates itself from there; **Apps & features** removes it. If you'd rather not install it, `horizon-launcher-windows-x64.zip` holds the same launcher: extract it (right-click, **Extract All**) and run `horizon-launcher.exe` from the extracted folder, not from inside the ZIP, where Windows runs a temporary copy it throws away later.

You can [verify the launcher download](/docs/how-horizon-is-built#check-it-yourself) using the release’s `SHA256SUMS` and `SHA256SUMS.sig` files. When the launcher downloads a game release, it checks the signature on the checksum list and compares the download with its checksum before installing it.

## First launch

1. Open the launcher. On the **Play** page, if it says "No version installed yet", choose **Choose a version**. On the **Versions** page, install the newest one. The launcher installs it in its own folder.
2. Sign in with an account that owns Java Edition and choose **Play**. If the files are missing, the launcher can download them from Mojang and prepare them. To reuse an existing install, use **Choose…** next to the Minecraft folder and choose **Prepare**.
3. Wait a few minutes. When it says "Prepared for Minecraft 26.4.1", choose **Play**.

The game opens on vanilla's title screen. Your worlds, options and logs live in the game folder, which is not inside a version's folder, so updating or removing a version never touches them:

- Linux: `~/.local/share/horizon`
- macOS: `~/Library/Application Support/horizon`
- Windows: `%APPDATA%\horizon`

> **Sign in to play.** Without a signed-in account, the launcher shows **Sign in to play**. Choose **Open link**, enter the code it shows on Microsoft's page in your browser, and the launcher goes on by itself. Until an account that owns Java Edition is signed in, **Play** asks you to sign in instead of starting the game. Once one is, you can also play under an offline name.

## Updating

- **Horizon.** The launcher looks for a new Nightly when it starts and every 30 minutes while it is open. With **Install new versions automatically** on, it can install new builds. An instance set to **Latest** follows its selected stream; a pinned instance stays on its chosen build. Your worlds stay where they are. The launcher keeps builds that instances use when pruning older versions.
- **The launcher.** It updates itself from its own releases. When one is ready it says **A new version is available**: choose **Update**, the launcher closes, installs it and opens again. If you close it instead, the update goes in then and the next start is the new launcher.

### Stuck on an old launcher? Download it again once

A launcher can only update itself where it is allowed to write. One opened from the disk image, a Mac app that was never moved out of Downloads (macOS runs it from a read-only copy), or a ZIP opened on Windows without extracting it finds every update and cannot put it in place. Launcher 0.2.41 and older say so only in **Settings**, next to the launcher's version ("the update failed: …"), so nothing on the home screen tells you that it is stuck on an old version. Newer ones say it in the sidebar, with **Download again**.

Settings shows which launcher you have. If it is older than the newest [launcher release](https://github.com/horizon-rust/horizon/releases?q=launcher&expanded=true), download the launcher again from the home page and install it as described above: on macOS, drag it onto Applications and open it from there; on Windows, extract the ZIP first. Your instances, worlds and settings stay where they are, because they are not inside the launcher. You only do this once: from then on it updates itself.

## Nightlies and pinned builds

Game Nightlies are dated builds with an identifier you can include in a bug report. In an instance's version picker, choose **Latest** to follow Nightlies or select a specific build to pin it. An instance with a pin stays on that build as newer ones appear.

The picker can also show earlier Minecraft versions. Turn on **Show outdated Minecraft versions** in launcher settings to see older versions available for download. Installed or pinned older builds remain available. The launcher itself has separate numbered releases.

## Something went wrong

See [Logs, crashes and bug reports](/docs/troubleshooting).
