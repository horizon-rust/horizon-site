import type { NextConfig } from "next";

const development = process.env.NODE_ENV !== "production";
const perfCsp = [
  "default-src 'self'",
  `script-src 'self' 'wasm-unsafe-eval' 'unsafe-inline'${development ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self' http://127.0.0.1:* http://localhost:*",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingIncludes: {
    "/api/perf/**": ["./scripts/perf-validate.mjs", "./lib/perf/generated/horizon_perf.js", "./public/perf/horizon_perf.wasm"],
  },
  allowedDevOrigins: ["202.61.226.46"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com", pathname: "/u/**", search: "?v=4" },
      // The staff roster: Discord avatars, as Kira's /staff.json gives them (components/org-chart.ts checks the form).
      { protocol: "https", hostname: "cdn.discordapp.com", pathname: "/avatars/**", search: "?size=128" },
      { protocol: "https", hostname: "cdn.discordapp.com", pathname: "/embed/avatars/**", search: "" },
    ],
  },
  experimental: {
    agentFeedback: true,
    // Each language has its own root layout (app/(en), app/es), so unmatched addresses need app/global-not-found.tsx.
    globalNotFound: true,
  },
  async redirects() {
    return [
      { source: "/launcher", destination: "/docs/install", permanent: true },
      { source: "/server", destination: "/docs/hosting", permanent: true },
      { source: "/server.html", destination: "/docs/hosting", permanent: true },
      { source: "/hub", destination: "/releases", permanent: true },
      { source: "/roadmap", destination: "/releases", permanent: true },
      { source: "/hub/market", destination: "/market", permanent: true },
      // The shop is closed (council decision D31). Temporary, so the pages can come back with it.
      { source: "/terms", destination: "/shop", permanent: false },
      { source: "/refunds", destination: "/shop", permanent: false },
    ];
  },
  async rewrites() {
    // Browsers may still have the old permanent /staff/* → /hub/* redirects.
    // Serve those aliases in place so a cached redirect cannot loop or lose a setup fragment.
    return [
      { source: "/hub/appeal", destination: "/appeal" },
      { source: "/staff", destination: "/staff/sign-in" },
      { source: "/hub/staff-help", destination: "/staff/help" },
      { source: "/hub/:view(team|mod|sign-in|setup)", destination: "/staff/:view" },
    ];
  },
  async headers() {
    const privateHeaders = [
      { key: "Cache-Control", value: "no-store" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ];
    return [
      { source: "/perf/:path*", headers: [{ key: "Content-Security-Policy", value: perfCsp }] },
      { source: "/staff/:path*", headers: privateHeaders },
      { source: "/hub/:view(team|mod|sign-in|setup|staff-help)", headers: privateHeaders },
      { source: "/appeal", headers: privateHeaders },
      { source: "/hub/appeal", headers: privateHeaders },
      { source: "/apply", headers: privateHeaders },
      { source: "/mods/submit", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "Content-Security-Policy", value: "frame-ancestors 'none'" }] },
      { source: "/mods/:id/edit", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "Content-Security-Policy", value: "frame-ancestors 'none'" }] },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
