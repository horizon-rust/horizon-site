"use client";

import { useEffect } from "react";

// Browsers carry fragments across redirects but never send them to the server.
// Keep old section bookmarks useful without interfering with release or staff links.
function followBookmark() {
  const { hash } = window.location;
  if (hash === "#parity") window.location.replace("/docs/how-horizon-is-built#how-changes-are-checked");
  if (hash === "#people" || hash.startsWith("#people-")) window.location.replace("/people" + (hash === "#people" ? "" : hash));
  if (hash === "#report") window.location.replace("/docs/troubleshooting#report");
  if (hash === "#contribute" || hash === "#board") window.location.replace("/docs/contributing");
  if (hash === "#hub-contributors") window.location.replace("/#contributors");
}

export function LegacyBookmarks() {
  useEffect(() => {
    followBookmark();
    window.addEventListener("hashchange", followBookmark);
    return () => window.removeEventListener("hashchange", followBookmark);
  }, []);
  return null;
}
