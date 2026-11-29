import React from "react";
import Room from "../../hub/Room";
import OurSky from "../../hub/OurSky";
import { Hand } from "../../hub/ui";

export default function Sky() {
  return (
    <Room roomKey="sky" art="starry" kicker="Our Sky" title="The night we met" lede="This is the real sky over Vancouver on August 20, 2026. Slide the night, play it, or draw a constellation that's ours.">
      <OurSky />
      <p style={{ color: "var(--muted)", fontSize: "0.85rem", marginTop: "2rem" }}>Positions are computed live from a 1,600-star catalogue, good to a fraction of a degree. <Hand>No planets yet.</Hand></p>
    </Room>
  );
}
