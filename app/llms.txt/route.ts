import { getDocs, type Doc } from "@/components/docs-data";
import { codeUrl, REPO_URL } from "@/components/code-host";
import { getCodeHost } from "@/components/github-releases";
import { DISCORD_URL, SPONSOR_URL } from "@/components/links";
import { absolute, MC_VERSION, SITE_URL } from "@/components/site";

const PAGES = [
  ["Download", "/download", "the Horizon launcher for Windows, macOS and Linux, chosen for the visitor's computer"],
  ["Download and releases", "/releases", "every game, launcher and nightly release, with notes and downloads"],
  ["Benchmarks", "/benchmarks", "Horizon against Minecraft: Java Edition 26.3 on a ThinkPad, a Mac mini and a gaming desktop"],
  ["Mods", "/mods", "mods, modpacks and resource packs made for Horizon, each reviewed before it was listed"],
  ["People", "/people", "Horizon’s council, team, moderators and support staff"],
  ["Market", "/market", "live prices on the Official Horizon SMP"],
  ["Players", "/stats", "how many people play Horizon right now"],
];

export async function GET() {
  const [docs, host] = await Promise.all([getDocs(), getCodeHost()]);
  const groups = new Map<string, Doc[]>();
  for (const doc of docs) groups.set(doc.group, [...(groups.get(doc.group) ?? []), doc]);

  const lines = [
    "# Horizon",
    "",
    `> Horizon is Minecraft: Java Edition ${MC_VERSION} rewritten from scratch in Rust, sometimes called Minecraft Rust Edition. It is free, open source under the GNU LGPL v3 or later (earlier code stays available under the MIT licence), and unofficial: it is not approved by or associated with Mojang or Microsoft.`,
    "",
    "- Players install it with the Horizon launcher, for Windows x64 and ARM64, macOS on Apple Silicon and Intel, and Linux x86-64.",
    `- It contains no Minecraft code, assets or data. It builds its game files from the player's own legally obtained copy of Minecraft: Java Edition ${MC_VERSION}, on their computer.`,
    "- It reads the same worlds, plays by the same rules and generates the same terrain as the Java game. Differential harnesses feed the same inputs to Horizon and to vanilla and compare the results.",
    "- Forge, NeoForge, Fabric and Quilt mods do not run in it. It has its own mod system, and the launcher can carry over the content of some Java mods.",
    `- Players sign in with a Microsoft account that owns Java Edition, and it joins servers that check accounts (online mode) as vanilla does. Vanilla ${MC_VERSION} clients can join a Horizon server.`,
    `- Founded by Ludovic Marie and built by the Horizon Team and its contributors, governed by the Horizon Council and supported via Open Collective (fiscally hosted by Open Source Collective): ${SPONSOR_URL}. Source code: ${codeUrl(REPO_URL, host)}. Community: ${DISCORD_URL}.`,
    "",
    "## Pages",
    "",
    `- [Home](${SITE_URL}): what Horizon is and where to download the launcher`,
    ...PAGES.map(([title, path, about]) => `- [${title}](${absolute(path)}): ${about}`),
    ...[...groups].flatMap(([group, pages]) => [
      "",
      `## Docs: ${group}`,
      "",
      ...pages.map((doc) => `- [${doc.title}](${absolute(doc.path)})${doc.description ? `: ${doc.description}` : ""}`),
    ]),
    "",
  ];

  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
