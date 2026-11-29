import React from "react";
import Room from "../../hub/Room";
import Studio from "../../hub/Studio";

export default function StudioPage() {
  return (
    <Room roomKey="studio" art="kiss" kicker="Studio" title="Pin your own" lede="A board that's all yours: notes, photos, paintings, stickers. Move everything wherever it feels right.">
      <Studio />
    </Room>
  );
}
