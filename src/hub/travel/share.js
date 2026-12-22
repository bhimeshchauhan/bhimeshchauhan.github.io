import React, { useState } from "react";

// Deep links: /ash/travel/#<trip-slug>/<element-id>, e.g. #puerto-vallarta-2026/food-birria. Opening one signs her in (if needed),
// opens that trip and scrolls to that spot. Nothing is public: the page still asks for the passcode first.
export const linkTo = (trip, id) => `${window.location.origin}/ash/travel/#${trip.slug}${id ? `/${id}` : ""}`;

export async function share(trip, id, title) {
  const url = linkTo(trip, id);
  try {
    if (navigator.share) { await navigator.share({ title, url }); return "shared"; } // the phone's own share sheet (WhatsApp etc.)
    await navigator.clipboard.writeText(url); return "copied";
  } catch (e) {
    if (e && e.name === "AbortError") return "cancelled";
    try { await navigator.clipboard.writeText(url); return "copied"; } catch (x) { window.prompt("Copy this link", url); return "copied"; }
  }
}

export function ShareBtn({ trip, id, title, style }) {
  const [state, setState] = useState("");
  return (
    <button type="button" onClick={async (e) => { e.stopPropagation(); const r = await share(trip, id, title); if (r === "copied") { setState("Link copied ✓"); setTimeout(() => setState(""), 2000); } }}
      style={{ background: "none", border: "1.5px solid currentColor", borderRadius: 999, color: "inherit", cursor: "pointer", font: "600 .74rem 'DM Sans', sans-serif", opacity: 0.8, padding: ".25rem .7rem", ...style }}
      aria-label={`Share a link to ${title}`}>{state || "Share ↗"}</button>
  );
}
