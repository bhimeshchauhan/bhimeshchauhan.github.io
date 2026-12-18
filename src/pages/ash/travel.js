import React from "react";
import HubLayout from "../../hub/HubLayout";
import { themes } from "../../hub/config";
import Travel from "../../hub/travel/Travel";

// No hero: the zoomable map is the front door. Trips open by zooming into them.
export default function TravelPage() {
  return (
    <HubLayout current="travel" title="Travel" theme={themes.travel}>
      <Travel />
    </HubLayout>
  );
}
