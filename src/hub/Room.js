import React from "react";
import { motion } from "framer-motion";
import HubLayout from "./HubLayout";
import { ArtHero } from "./motion";
import { byId } from "./artworks";
import { rooms, themes } from "./config";
import { Wrap, Catalog, H1, Section, accent } from "./ui";

// Every room opens with its own painting. `kicker` is the small label, `lede` is one short line.
export default function Room({ roomKey, art, title, kicker, lede, children }) {
  const n = rooms.findIndex((r) => r.key === roomKey) + 1;
  return (
    <HubLayout current={roomKey} title={title} theme={themes[roomKey]}>
      <ArtHero art={byId[art]} liquid fx={(themes[roomKey] || {}).fx}>
        <Wrap>
          <div>
            {kicker ? <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: 0, ease: [0.22, 1, 0.36, 1] }}><Catalog><b>{n ? `Nº ${String(n).padStart(2, "0")}` : "Nº"}</b>{kicker}</Catalog></motion.div> : null}
            <H1 style={{ fontSize: "clamp(2.8rem, 9vw, 6.4rem)", letterSpacing: "-0.035em", margin: "0 0 0.9rem" }}>
              {title.split(" ").map((w, i) => (
                <span key={i} style={{ display: "inline-block", marginRight: "0.26em", overflow: "hidden", padding: "0.05em 0 0.14em", verticalAlign: "top" }}>
                  <motion.span style={{ display: "inline-block" }} initial={{ y: "115%", rotate: 4 }} animate={{ y: 0, rotate: 0 }} transition={{ duration: 0.4, delay: 0.02 + i * 0.04, ease: [0.22, 1, 0.36, 1] }}>{w}</motion.span>
                </span>
              ))}
            </H1>
            {lede ? <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.12, ease: [0.22, 1, 0.36, 1] }} style={{ color: "#f3efe2", fontFamily: accent, fontSize: "clamp(1.2rem, 2.8vw, 1.7rem)", fontStyle: "italic", lineHeight: 1.35, margin: 0, maxWidth: "34rem", textShadow: "0 1px 14px rgba(5,7,24,.9)" }}>{lede}</motion.p> : null}
          </div>
        </Wrap>
      </ArtHero>
      <Wrap><Section>{children}</Section></Wrap>
    </HubLayout>
  );
}
