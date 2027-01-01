# Multiplayer

Play with friends directly from your single-player world, over LAN, or on vanilla and Horizon servers—including online-mode servers with secure chat. Realms is not supported yet.

## Play with friends from your own world

No dedicated server required:

1. In your world, open the pause menu, click the **Friends** button (two-person icon), and choose **Start Sharing**. Horizon opens the world and displays an **invite code** with **Copy Code**.
2. Share the code with your friends.
3. Friends click **Friends** on the title screen (or **Join a friend** on the launcher's **Play** page), paste the code, and click **Join**. Pasting the code into **Direct Connection** also works.

Traffic goes directly between players—there is no Horizon relay server in the middle. The invite code embeds your reachable addresses and a session encryption key, and expires as soon as you close the world or quit.

**Reachability:** The Play with Friends screen reports how friends can connect:

- **Same network or VPN (Tailscale, ZeroTier):** Works automatically.
- **Over the internet:** Horizon requests automatic port forwarding via UPnP. If your router blocks UPnP, forward **TCP port 25580** to your machine.
- **Behind CGNAT:** ISPs that share public IPv4 addresses block port forwarding; use a mesh VPN such as [Tailscale](https://tailscale.com) instead (Horizon includes your VPN address in the invite code automatically).

When signed in with a Microsoft account, your world verifies every guest's Minecraft account just like vanilla. Under an offline name, account checks are disabled—share codes only with people you trust. Guests can use all host workstations (crafter, loom, stonecutter, grindstone, anvil, smithing table, enchanting table, beacon, lectern, and cartography table).

## Open to LAN

**Open to LAN** in the pause menu works just like vanilla and broadcasts on your local network. Vanilla 26.4.1 clients can join Horizon LAN worlds, and Horizon can join vanilla LAN worlds. Signed-in hosts verify guest accounts; offline-name hosts run LAN in offline mode.

## Joining a server

The **Multiplayer** screen works like vanilla's (**Add Server**, **Direct Connection**, MOTD, and ping). Horizon joins vanilla 26.4.1 and 26.3 servers as well as Horizon servers.

- **Online mode:** Public servers verify ownership through Mojang. Signed-in Horizon clients join normally with signed chat for servers that require secure chat.
- **Offline mode:** Under an offline name, Horizon can only join `online-mode=false` servers. Only run offline servers on a trusted LAN or VPN (see [Host a server](/docs/hosting)).
- **Realms:** Not supported yet; the Realms button on the title screen is disabled.

## Vanilla players on a Horizon server

Vanilla 26.4.1 clients can join `horizon-server` directly, with full Microsoft authentication and secure chat in online mode.
