// Check the production server, including Next's routing order and the actual headers sent to browsers.
import assert from "node:assert/strict";

const base = process.argv[2] ?? "http://localhost:3000";
const get = (path) => fetch(new URL(path, base), { redirect: "manual" });

for (const [source, destination] of [["/hub", "/releases"], ["/roadmap", "/releases"], ["/hub/market", "/market"]]) {
  const response = await get(source);
  assert.equal(response.status, 308, source);
  assert.equal(new URL(response.headers.get("location"), base).pathname, destination, source);
  assert.equal((await get(destination)).status, 200, destination);
}

// A browser may have cached a permanent redirect from the first path to the second.
// Both must serve the page directly, including the private headers on the alias.
for (const [current, legacy, heading] of [
  ["/staff", "/hub/sign-in", "Staff sign-in"],
  ["/staff/sign-in", "/hub/sign-in", "Staff sign-in"],
  ["/staff/setup", "/hub/setup", "Your staff password"],
  ["/staff/team", "/hub/team", "Team dashboard"],
  ["/staff/mod", "/hub/mod", "Moderation dashboard"],
  ["/staff/help", "/hub/staff-help", "How this works"],
  ["/appeal", "/hub/appeal", "Appeal a ban"],
]) {
  for (const path of [current, legacy]) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get("cache-control"), /no-store/, path);
    assert.match(response.headers.get("x-robots-tag"), /noindex/, path);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer", path);
    assert.equal(response.headers.get("x-frame-options"), "DENY", path);
    assert.match(response.headers.get("content-security-policy"), /frame-ancestors 'none'/, path);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff", path);
    assert.ok((await response.text()).includes(`>${heading}</h1>`), path);
  }
}

assert.equal((await get("/staff/invalid")).status, 404, "/staff/invalid");

console.log("Public redirects and private pages passed.");
