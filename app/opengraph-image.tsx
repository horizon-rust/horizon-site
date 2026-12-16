import { ogCard } from "@/components/og-card";
import { MC_VERSION } from "@/components/site";

export const alt = `Horizon: Minecraft: Java Edition ${MC_VERSION}, rebuilt in Rust`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return ogCard({ kicker: `Minecraft: Java Edition ${MC_VERSION}, written in Rust`, title: "The game you know,", accent: "rebuilt in Rust." });
}
