import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { hand, display, accent, sans } from "../ui";
import { supa, BUCKET } from "./supa";
import { getWeather, dailyFor, advice, bestDay } from "./weather";
import INSPO from "./inspiration.json";
import { searchPlaces, publicPhoto } from "./places";
import { loveNote } from "./loveNotes";
import IDEAS from "./ideas.json";
import Slides from "./Slides";
import GUIDE from "./guide.json";
import { ShareBtn } from "./share";
import { accepted, readMeta, fingerprint, thumbnail, savePhoto, likelyActivity, MAX_BYTES } from "./media";

// The trip as a moodboard: a camera-roll strip on top, then one scrapbook page per day.
// Tick a place, tap its camera to add a photo; photos land taped on that day's page as instax prints.
const Wrap = styled.div`
  .mb-btn { background: linear-gradient(180deg, #f6e3a6, #e8c26b); border: 0; border-radius: 999px; color: #3a2a12; cursor: pointer; font-family: ${sans}; font-weight: 600; padding: .7rem 1.3rem; }
  .mb-link { background: none; border: 0; color: inherit; cursor: pointer; font: inherit; opacity: .6; padding: 0 .3rem; text-decoration: underline; }
  .mb-small { font-size: .78rem; opacity: .8; }

  .roll { background: #15110d; border-radius: 6px; box-shadow: 0 16px 40px rgba(0,0,0,.5); margin: 0 0 2.4rem; padding: 26px 0; position: relative; }
  .roll::before, .roll::after { background: repeating-linear-gradient(90deg, #f3efe2 0 10px, transparent 10px 22px); content: ""; height: 8px; left: 0; opacity: .75; position: absolute; right: 0; -webkit-mask: linear-gradient(#000,#000); }
  .roll::before { top: 9px; } .roll::after { bottom: 9px; }
  .roll .head { align-items: center; display: flex; flex-wrap: wrap; gap: 1rem; justify-content: space-between; padding: 0 1.2rem 1rem; }
  .roll h3 { font-family: ${hand}; font-size: 1.7rem; margin: 0; }
  .strip { display: flex; gap: 12px; overflow-x: auto; padding: 4px 1.2rem 10px; scroll-snap-type: x proximity; }
  .frame { background: #0b0907; border: 1px solid #3a3027; flex: 0 0 150px; scroll-snap-align: start; }
  .frame .im { aspect-ratio: 3/4; background: #231c15 center/cover; cursor: zoom-in; display: grid; place-items: center; }
  .frame select { background: #231c15; border: 0; color: #f3efe2; font-size: .75rem; padding: .35rem; width: 100%; }
  .empty { font-family: ${hand}; font-size: 1.4rem; opacity: .7; padding: .6rem 1.2rem; }
  .drop.over { outline: 2px dashed #e8c26b; outline-offset: -8px; }

  .hero { background: #1b1510 center/cover; border-radius: 3px; box-shadow: 0 22px 50px rgba(0,0,0,.5); color: #fffdf8; margin: 0 0 1.6rem; min-height: clamp(170px, 26vw, 280px); overflow: hidden; position: relative; }
  .hero::after { background: linear-gradient(180deg, rgba(10,7,4,.15) 30%, rgba(10,7,4,.82)); content: ""; inset: 0; position: absolute; }
  .hero .txt { bottom: 0; left: 0; padding: clamp(1.2rem, 4vw, 2.4rem); position: absolute; right: 0; z-index: 1; }
  .hero h2 { font-family: ${display}; font-size: clamp(2rem, 6vw, 4rem); letter-spacing: -.02em; line-height: 1.02; margin: 0 0 .3rem; text-shadow: 0 2px 18px rgba(0,0,0,.6); }
  .hero p { font-family: ${accent}; font-size: clamp(1.1rem, 2.6vw, 1.5rem); font-style: italic; margin: 0; text-shadow: 0 1px 12px rgba(0,0,0,.7); }
  .hero .by { bottom: .5rem; font-size: .68rem; opacity: .75; position: absolute; right: .8rem; z-index: 1; }

  .now { background: #f4ecd8; border-left: 6px solid #b88a2a; border-radius: 4px; box-shadow: 0 14px 36px rgba(0,0,0,.4); color: #3a2a12; display: block; margin: 0 0 1.2rem; padding: 1rem 3rem 1.1rem 1.3rem; position: relative; text-decoration: none; }
  .now:hover { background: #fffdf8; }
  .now.live { border-left-color: #c2410c; }
  .now .lab { font: 700 .72rem 'DM Sans', sans-serif; letter-spacing: .18em; opacity: .7; text-transform: uppercase; }
  .now .when { font-size: .82rem; margin: .25rem 0 .1rem; opacity: .75; }
  .now .big { font-family: ${display}; font-size: clamp(1.6rem, 4.4vw, 2.3rem); line-height: 1.12; }
  .now .then { font-family: ${hand}; font-size: 1.25rem; margin-top: .3rem; }
  .now .meta2 { font-size: .8rem; margin-top: .4rem; opacity: .7; }
  .now .go { font-size: 2rem; opacity: .5; position: absolute; right: 1.1rem; top: 50%; transform: translateY(-50%); }
  .eatday { margin: -.4rem 0 1.4rem; }
  .eatday .dnote { font-family: ${accent}; font-size: 1.2rem; font-style: italic; margin: 0 0 .7rem; }
  .eatday .picks { display: grid; gap: .6rem; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); }
  .eatday .pk { background: #fffdf8; border-radius: 4px; box-shadow: 0 2px 8px rgba(58,42,18,.15); color: inherit; display: block; padding: .6rem .8rem; text-decoration: none; }
  a.pk:hover { background: #fff; box-shadow: 0 4px 12px rgba(58,42,18,.25); }
  .eatday .pk small { font: 700 .62rem 'DM Sans', sans-serif; letter-spacing: .14em; opacity: .6; text-transform: uppercase; }
  .eatday .pk b { display: block; font-family: ${display}; font-size: 1.05rem; margin: .1rem 0; }
  .eatday .pk span { display: block; font-size: .78rem; line-height: 1.35; opacity: .8; }
  .eatday .pk i { color: #7a4f0e; font-size: .74rem; font-style: normal; }
  .eatday .extra { font-size: .85rem; margin: .7rem 0 0; opacity: .85; }
  .place { scroll-margin-top: 6.5rem; }
  .flash { animation: flashIn 2.2s ease; }
  @keyframes flashIn { 0%, 60% { box-shadow: 0 0 0 4px #f6e3a6, 0 0 30px 6px rgba(246,227,166,.6); } 100% { box-shadow: 0 0 0 0 rgba(246,227,166,0); } }
  .badge { background: rgba(58,42,18,.12); border-radius: 999px; font: 700 .62rem 'DM Sans', sans-serif; letter-spacing: .14em; padding: .2rem .65rem; text-transform: uppercase; }
  .badge.now { background: #c2410c; color: #fff; }
  .page.istoday { outline: 3px solid #c2410c; outline-offset: 4px; }
  .earlier { margin-top: 2rem; }
  .earlier summary { cursor: pointer; font-family: ${hand}; font-size: 1.6rem; margin-bottom: 1rem; }
  .page { scroll-margin-top: 5.5rem; }
  .jump { display: flex; flex-wrap: wrap; gap: .5rem; margin: 0 0 1.4rem; }
  .jump a { background: rgba(14,10,6,.7); border: 1px solid rgba(246,227,166,.4); border-radius: 999px; color: #f3efe2; font: 500 .82rem 'DM Sans', sans-serif; padding: .35rem .95rem; text-decoration: none; }
  .bgsw { background: rgba(14,10,6,.7); border: 1px solid rgba(246,227,166,.4); border-radius: 999px; display: inline-flex; margin-left: auto; padding: 2px; }
  .bgsw button { background: none; border: 0; border-radius: 999px; color: #f3efe2; cursor: pointer; font: 500 .8rem 'DM Sans', sans-serif; padding: .3rem .85rem; }
  .bgsw button[aria-pressed="true"] { background: #f6e3a6; color: #3a2a12; }
  .jump a:hover { background: #f6e3a6; color: #3a2a12; }
  .sechead { font-family: ${display}; font-size: 1.9rem; margin: 2.2rem 0 1.2rem; scroll-margin-top: 5.5rem; }
  #essentials, #photos, #ideas { scroll-margin-top: 5.5rem; }
  .ideas summary { background: rgba(14,10,6,.7); border: 1px solid rgba(246,227,166,.4); border-radius: 999px; cursor: pointer; display: inline-block; font: 500 .9rem 'DM Sans', sans-serif; list-style: none; margin: 0 0 1rem; padding: .5rem 1.1rem; }
  .ideas summary::-webkit-details-marker { display: none; }
  .ideas summary::after { content: ' ⌄'; }
  .ideas[open] summary::after { content: ' ⌃'; }
  .inspo { background: #2a2118 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.8' numOctaves='3'/%3E%3CfeColorMatrix values='0 0 0 0 .9 0 0 0 0 .7 0 0 0 0 .4 0 0 0 .18 0'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E"); border-radius: 4px; box-shadow: inset 0 0 40px rgba(0,0,0,.55), 0 16px 40px rgba(0,0,0,.45); margin: 0 0 2.4rem; padding: 1.4rem 1rem 1.6rem; }
  .inspo h3 { font-family: ${hand}; font-size: 1.8rem; margin: 0 0 .2rem 1rem; }
  .inspo .sub { font-size: .8rem; margin: 0 0 1.4rem 1rem; opacity: .7; }
  .inspo .grid { display: flex; flex-wrap: wrap; gap: 1.8rem 1.2rem; justify-content: center; }
  .inspo .insta { cursor: pointer; width: min(44%, 210px); }
  .inspo .insta small { color: #5a4a2c; display: block; font-family: ${sans}; font-size: .65rem; letter-spacing: .08em; padding-bottom: .6rem; text-align: center; text-transform: uppercase; }
  .inspo .setcover { background: rgba(255,253,248,.92); border: 0; border-radius: 999px; bottom: 4.2rem; color: #3a2a12; cursor: pointer; font-size: .7rem; opacity: 0; padding: .25rem .6rem; position: absolute; right: 16px; transition: opacity .2s; }
  .inspo .insta:hover .setcover, .inspo .insta:focus-within .setcover, .inspo .setcover:focus { opacity: 1; }
  @media (hover: none) { .inspo .setcover { opacity: 1; } }

  .best { font-family: ${accent}; font-size: 1.3rem; font-style: italic; margin: 0 0 1.6rem; }

  .page { contain-intrinsic-size: auto 900px; content-visibility: auto; background: #f4ecd8 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .4 0 0 0 0 .3 0 0 0 0 .2 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E"); border-radius: 3px; box-shadow: 0 22px 50px rgba(0,0,0,.5); color: #3a2a12; margin: 0 0 3rem; padding: clamp(1.2rem, 3vw, 2.2rem); position: relative; }
  .page:nth-of-type(odd) { transform: rotate(-.35deg); } .page:nth-of-type(even) { transform: rotate(.3deg); }
  .page .tape { background: rgba(232,194,107,.55); height: 26px; left: 50%; position: absolute; top: -12px; transform: translateX(-50%) rotate(-2deg); width: 120px; }
  .dh { align-items: baseline; display: flex; flex-wrap: wrap; gap: .4rem 1rem; margin-bottom: 1.4rem; }
  .dh .n { font-family: ${display}; font-size: clamp(2.4rem, 6vw, 3.6rem); line-height: 1; }
  .dh .w { font-size: .72rem; letter-spacing: .18em; text-transform: uppercase; }
  .dh .t { font-family: ${hand}; font-size: 1.8rem; }
  .dh .wx { font-family: ${hand}; font-size: 1.25rem; margin-left: auto; opacity: .8; }
  .cols { display: grid; gap: 2rem 2.4rem; grid-template-columns: minmax(0, 1fr) 360px; margin-top: 1rem; }
  @media (max-width: 900px) { .cols { grid-template-columns: 1fr; } }
  .rh { align-items: center; display: flex; justify-content: space-between; margin-bottom: .9rem; }
  .rh span { font-family: ${hand}; font-size: 1.3rem; opacity: .75; }
  .play { background: #3a2a12; border: 0; border-radius: 999px; color: #f4ecd8; cursor: pointer; font: 600 .78rem ${sans}; padding: .4rem .9rem; }
  .play[aria-pressed="true"] { background: #b88a2a; }
  .reel { -webkit-mask-image: linear-gradient(transparent, #000 5%, #000 93%, transparent); mask-image: linear-gradient(transparent, #000 5%, #000 93%, transparent); height: clamp(420px, 64vh, 640px); overflow-y: auto; padding: 1rem 0 1.4rem; scrollbar-color: #b88a2a transparent; scrollbar-width: thin; }
  .love { font-family: ${accent}; font-size: 1.08rem; font-style: italic; line-height: 1.35; margin: .35rem 0 0; }
  .tipline { font-size: .74rem; line-height: 1.4; margin: .45rem 0 0; opacity: .65; }
  .toast { align-items: center; background: #1b1510; border: 1px solid rgba(246,227,166,.4); border-radius: 999px; bottom: 1.2rem; box-shadow: 0 10px 30px rgba(0,0,0,.5); color: #f3efe2; display: flex; font: .9rem ${sans}; gap: 1rem; left: 50%; padding: .6rem 1.1rem; position: fixed; transform: translateX(-50%); z-index: 1100; }
  .toast button { background: none; border: 0; color: #f6e3a6; cursor: pointer; font: 700 .9rem ${sans}; text-decoration: underline; }

  .place { align-items: center; border-bottom: 1px dashed rgba(58,42,18,.3); display: flex; gap: .7rem; padding: .5rem 0; }
  .tick { background: none; border: 2px solid #3a2a12; border-radius: 50%; cursor: pointer; flex: 0 0 30px; height: 30px; position: relative; width: 30px; }
  .tick[aria-checked="true"] { background: #3a2a12; }
  .tick[aria-checked="true"]::after { border: solid #f4ecd8; border-width: 0 3px 3px 0; content: ""; height: 13px; left: 9px; position: absolute; top: 4px; transform: rotate(45deg); width: 7px; }
  .place .nm { background: none; border: 0; color: inherit; cursor: pointer; text-align: left; flex: 1; font-family: ${hand}; font-size: 1.55rem; line-height: 1.1; }
  .place .nm small { display: block; font: .8rem 'DM Sans', sans-serif; opacity: .6; }
  .place .chev { font-size: 1.1rem; opacity: .5; }
  .drawer { background: rgba(255,253,248,.7); border-radius: 4px; margin: .2rem 0 .6rem 2.4rem; padding: .8rem .9rem; }
  .drawer .dbtns { align-items: center; display: flex; flex-wrap: wrap; gap: .6rem; }
  .drawer .dbtns .mb-btn { text-decoration: none; }
  .drawer .cam { background: none; border: 1.5px solid #3a2a12; border-radius: 999px; color: #3a2a12; cursor: pointer; font: .82rem 'DM Sans', sans-serif; padding: .35rem .85rem; }
  .drawer h5 { font: 700 .68rem 'DM Sans', sans-serif; letter-spacing: .14em; margin: 1rem 0 .4rem; opacity: .65; text-transform: uppercase; }
  .drawer ul { list-style: none; margin: 0; padding: 0; }
  .drawer li { align-items: center; border-top: 1px dashed rgba(58,42,18,.2); display: flex; gap: .6rem; padding: .5rem 0; }
  .drawer li div { flex: 1; }
  .drawer li b { display: block; font-family: ${display}; font-size: 1rem; }
  .drawer li span { font-size: .8rem; opacity: .8; }
  .drawer li a { color: #7a4f0e; font-size: .8rem; white-space: nowrap; }
  .drawer li button { background: none; border: 1.5px solid #3a2a12; border-radius: 999px; color: #3a2a12; cursor: pointer; font: .76rem 'DM Sans', sans-serif; padding: .25rem .7rem; }
  .drawer li button:disabled { background: #3a2a12; color: #f4ecd8; }
  .drawer .src { font-size: .68rem; margin: .5rem 0 0; opacity: .65; }
  .drawer .src a { color: inherit; }
  .place.done .nm { opacity: .5; text-decoration: line-through; }
  .place.skip .nm { opacity: .35; }
  .place .cam { background: none; border: 1.5px solid #3a2a12; border-radius: 999px; color: #3a2a12; cursor: pointer; font-family: ${sans}; font-size: .8rem; padding: .3rem .8rem; white-space: nowrap; }
  .place .cam:hover { background: #3a2a12; color: #f4ecd8; }
  .page .mb-link { color: #3a2a12; }
  .page .add .mb-btn { flex: 0 0 auto; }
  .add { display: flex; gap: .5rem; margin-top: .8rem; }
  .add input { background: rgba(255,255,255,.55); border: 1px solid rgba(58,42,18,.4); border-radius: 4px; color: inherit; flex: 1; font: inherit; padding: .5rem .7rem; }
  .tip { border-left: 3px solid #b88a2a; font-family: ${accent}; font-size: 1.15rem; font-style: italic; margin: .9rem 0 0; padding-left: .7rem; }

  .story { list-style: none; margin: 0; padding: 0 0 0 2rem; position: relative; }
  .story::before { border-left: 2px dashed rgba(58,42,18,.45); bottom: .6rem; content: ""; left: 11px; position: absolute; top: .6rem; }
  .story .node { padding: 0 0 2rem; position: relative; }
  .story .dot { background: #f4ecd8; border: 2px solid #3a2a12; border-radius: 50%; color: #3a2a12; font: 700 .72rem ${sans}; height: 24px; left: -2rem; line-height: 20px; position: absolute; text-align: center; top: 0; width: 24px; }
  .story .done .dot { background: #3a2a12; color: #f4ecd8; }
  .story .t { font-family: ${hand}; font-size: 1.4rem; line-height: 1.15; margin-bottom: .3rem; }
  .story .done .t { opacity: .6; }
  .story .addr { font-size: .74rem; opacity: .65; }
  .story .insta { margin: 1.5rem .4rem .6rem 0; min-width: 0; width: 170px; }
  .insta.pub { outline: 1px dashed rgba(58,42,18,.35); outline-offset: 3px; }
  .insta.pub small { color: #5a4a2c; display: block; font: .62rem ${sans}; letter-spacing: .06em; padding-bottom: .5rem; text-align: center; text-transform: uppercase; }
  .daynote { background: none; border: 0; border-bottom: 1px solid rgba(58,42,18,.3); color: #3a2a12; font-family: ${hand}; font-size: 1.45rem; line-height: 1.6rem; margin-top: .6rem; min-height: 3.6rem; padding: 0; resize: vertical; width: 100%; }
  .daynote:focus { outline: 1px dashed rgba(58,42,18,.4); }
  .find { margin-top: .8rem; position: relative; }
  .find input { background: rgba(255,255,255,.6); border: 1px solid rgba(58,42,18,.4); border-radius: 4px; color: inherit; font: inherit; padding: .55rem .8rem; width: 100%; }
  .find ul { background: #fffdf8; border: 1px solid rgba(58,42,18,.3); border-radius: 4px; box-shadow: 0 10px 24px rgba(0,0,0,.25); left: 0; list-style: none; margin: 2px 0 0; padding: 0; position: absolute; right: 0; z-index: 5; }
  .find li button { background: none; border: 0; border-bottom: 1px solid rgba(58,42,18,.12); color: #3a2a12; cursor: pointer; display: block; font: inherit; padding: .5rem .8rem; text-align: left; width: 100%; }
  .find li button:hover { background: #f4ecd8; }
  .find li small { display: block; font-size: .72rem; opacity: .65; }
  .insta { background: #fffdf8; color: #3a2a12; box-shadow: 0 8px 18px rgba(0,0,0,.35); cursor: zoom-in; padding: 10px 10px 0; position: relative; width: min(46%, 190px); min-width: 140px; }
  .insta .im { aspect-ratio: 1; background: #d9d2c0 center/cover; display: grid; place-items: center; }
  .insta .cap { color: #3a2a12; font-family: ${hand}; font-size: 1.35rem; font-weight: 600; line-height: 1.1; min-height: 1.4rem; padding: .5rem .2rem; text-align: center; }
  .insta::before { background: rgba(232,194,107,.6); content: ""; height: 18px; left: 50%; position: absolute; top: -9px; transform: translateX(-50%) rotate(3deg); width: 64px; }

  .fade { transition: opacity .6s; } .fade.off { opacity: 0; pointer-events: none; }
  .box { -webkit-; background: rgba(8,8,16,.35); display: grid; inset: 0; padding: 1rem; place-items: center; position: fixed; z-index: 1000; }
  .box .in { background: #fffdf8; color: #3a2a12; max-height: 94vh; max-width: min(94vw, 760px); overflow: auto; padding: 14px 14px 10px; }
  .box img, .box video { display: block; max-height: 70vh; max-width: 100%; margin: 0 auto; }
  .box input { background: none; border: 0; border-bottom: 1px solid rgba(58,42,18,.4); color: inherit; font-family: ${hand}; font-size: 1.5rem; margin: .6rem 0; padding: .3rem; text-align: center; width: 100%; }
  .box .row { display: flex; gap: .8rem; justify-content: center; }
  .q { font-size: .85rem; margin: 0 1.2rem .6rem; }
`;

const D = (iso) => new Date(iso + "T12:00:00");
const wd = (iso) => D(iso).toLocaleDateString("en-US", { weekday: "long" });
const md = (iso) => D(iso).toLocaleDateString("en-US", { month: "long", day: "numeric" });
const hm = (l) => { const h = +l.slice(11, 13); return `${h % 12 || 12}:${l.slice(14, 16)} ${h < 12 ? "AM" : "PM"}`; };
const span = (a, b) => (a.slice(0, 7) === b.slice(0, 7) ? `${md(a)}–${+b.slice(8)}` : `${md(a)} – ${md(b)}`) + `, ${b.slice(0, 4)}`;
// pacing for a mother and daughter: tips come only from this day's own plan and forecast
const pace = (list, dw) => {
  const out = [], live = list.filter((a) => a.status !== "skipped" && !/pack|early night|journey home/i.test(a.title)), moves = live.filter((a) => a.kind === "outdoor").length; // only real outdoor stops count towards the heat tip, not flights or transfers
  if (live.length >= 7) out.push({ id: "full", text: `A full day: ${live.length} stops. Mark one or two as "if we feel like it" and keep a proper rest after lunch, so there's energy left for the evening.` });
  if (dw && dw.hi >= 27 && moves >= 3) out.push({ id: "heat", text: `Up to ${Math.round(dw.hi)}° today. Do the walking in the morning and again near sunset; shade and a siesta in between.` });
  return out;
};
const tilt = (id) => { let s = 0; for (const c of id) s += c.charCodeAt(0); return ((s % 9) - 4) * 0.9; };

// The day's story in a fixed-size panel with its own scroll. "Play" drifts it all the way down and back up; touching it takes over.
function Reel({ playing, onStop, children }) {
  const el = useRef();
  useEffect(() => {
    if (!playing) return;
    const box = el.current; let dir = 1, hold = 900, raf, last = performance.now(), acc = 0;
    const tick = (now) => {
      const dt = Math.min(64, now - last); last = now;
      if (hold > 0) hold -= dt;
      else { acc += dir * 0.045 * dt; const step = Math.trunc(acc); if (step) { box.scrollTop += step; acc -= step; }
        const max = box.scrollHeight - box.clientHeight;
        if (dir > 0 && box.scrollTop >= max - 1) { dir = -1; hold = 1500; } else if (dir < 0 && box.scrollTop <= 0) { dir = 1; hold = 1500; } }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  return <div className="reel" ref={el} onWheel={onStop} onTouchStart={onStop} onPointerDown={onStop}>{children}</div>;
}

export default function Board({ trip, userId, days, acts, setActs, photos, setPhotos, canEdit, isOwner, onMap, top, after }) {
  const [cover, setCoverState] = useState(trip.cover || "inspo:sunset-rocks");
  const [urls, setUrls] = useState({}), [queue, setQueue] = useState([]), [over, setOver] = useState(false), [wx, setWx] = useState(null), [look, setLook] = useState(null), [find, setFind] = useState({ day: null, q: "", hits: [], busy: false, none: false }), [pubs, setPubs] = useState({}), [notes, setNotes] = useState({}), [seen, setSeen] = useState(() => new Set()), [playing, setPlaying] = useState(null), [openStop, setOpenStop] = useState(null), [bg, setBg] = useState("map"), [toast, setToast] = useState(null), tt = useRef();
  const say = (msg, undo) => { clearTimeout(tt.current); setToast({ msg, undo }); tt.current = setTimeout(() => setToast(null), 7000); };
  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const pick = useRef(), target = useRef(null), photosRef = useRef(photos);
  photosRef.current = photos;

  useEffect(() => { if (trip.lat != null) getWeather(trip.lat, trip.lng, trip.timezone).then(setWx).catch(() => {}); }, [trip]);
  // signed URLs are fetched only for photos near the screen (and the open one / the cover), so a trip with hundreds of photos stays light
  const [want, setWant] = useState(() => new Set()), io = useRef();
  useEffect(() => {
    io.current = new IntersectionObserver((es) => { const add = []; es.forEach((e) => { if (e.isIntersecting) { add.push(e.target.dataset.pp); io.current.unobserve(e.target); } }); if (add.length) setWant((w) => new Set([...w, ...add])); }, { rootMargin: "700px" });
    return () => io.current.disconnect();
  }, []);
  const watch = (p) => (el) => { if (el && io.current) { el.dataset.pp = p.thumb_path || (p.is_video ? "" : p.storage_path); if (el.dataset.pp) io.current.observe(el); } };
  useEffect(() => {
    const extra = [look, cover.startsWith("photo:") && photos.find((p) => p.id === cover.slice(6))].filter((p) => p && !p.inspo).map((p) => p.thumb_path || (p.is_video ? null : p.storage_path)).filter(Boolean);
    const need = [...new Set([...want, ...extra])].filter((x) => x && !urls[x]);
    if (need.length) supa().storage.from(BUCKET).createSignedUrls(need, 3600).then(({ data }) => data && setUrls((u) => ({ ...u, ...Object.fromEntries(data.filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl])) })));
  }, [want, look, cover, photos]); // eslint-disable-line
  const src = (p) => urls[p.thumb_path || p.storage_path];
  // tell the map backdrop where to look: the city by default, a spot when a photo is open
  useEffect(() => {
    if (!onMap) return;
    const at = (p) => { if (p.pub) return p.act.lat != null ? p.act : null; if (p.inspo) return p.inspo.lat != null ? p.inspo : null; if (p.lat != null) return p; const a = acts.find((x) => x.id === p.activity_id); return a && a.lat != null ? a : null; };
    const spot = look && at(look);
    const pins = [...acts.filter((a) => a.lat != null).map((a) => ({ lat: a.lat, lng: a.lng, kind: "" })), ...photos.filter((p) => p.lat != null && p.location_source !== "unknown").map((p) => ({ lat: p.lat, lng: p.lng, kind: "photo" }))];
    if (spot) pins.push({ lat: spot.lat, lng: spot.lng, kind: "now" });
    onMap({ focus: spot ? { lat: spot.lat, lng: spot.lng, zoom: 15, beside: true } : trip.lat != null ? { lat: trip.lat, lng: trip.lng, zoom: 12 } : null, pins });
  }, [look, acts, photos, trip]); // eslint-disable-line
  const setCover = async (v) => { setCoverState(v); await supa().from("travel_trips").update({ cover: v }).eq("id", trip.id); };
  const coverInspo = cover.startsWith("inspo:") ? INSPO.find((x) => x.id === cover.slice(6)) : null;
  const coverPhoto = cover.startsWith("photo:") ? photos.find((p) => p.id === cover.slice(6)) : null;
  const coverUrl = coverPhoto ? src(coverPhoto) : (coverInspo || INSPO[0]).src;

  const patchAct = async (a, next) => { setActs((all) => all.map((x) => (x.id === a.id ? { ...x, ...next } : x))); await supa().from("travel_activities").update({ ...next, updated_at: new Date().toISOString() }).eq("id", a.id); };
  const toggle = (a) => {
    const prev = { status: a.status, actual_time: a.actual_time };
    patchAct(a, a.status === "completed" ? { status: "planned", actual_time: null } : { status: "completed", actual_time: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) });
    say(a.status === "completed" ? `Unticked ${a.title}` : `Been there: ${a.title}`, () => patchAct(a, prev));
  };
  const skip = (a) => { const prev = { status: a.status }; patchAct(a, { status: a.status === "skipped" ? "planned" : "skipped" }); say(a.status === "skipped" ? `Back on the list: ${a.title}` : `Skipped ${a.title}`, () => patchAct(a, prev)); };
  const setPhoto = async (p, next) => { setPhotos((ps) => ps.map((x) => (x.id === p.id ? { ...x, ...next } : x))); await supa().from("travel_photos").update(next).eq("id", p.id); };
  const attach = async (p, a) => { await setPhoto(p, { activity_id: a.id, day_id: a.day_id }); if (a.status !== "completed") patchAct(a, { status: "completed", actual_time: p.taken_local ? hm(p.taken_local) : null }); };
  // add a place: a picked search result (with its address and coordinates), or plain text if nothing matched
  const addPlace = async (day, hit) => {
    const title = (hit ? hit.title : find.q).trim(); if (!title) return;
    setFind({ day: null, q: "", hits: [], busy: false, none: false });
    const row = { trip_id: trip.id, day_id: day.id, title, note: hit?.address || "", lat: hit?.lat ?? null, lng: hit?.lng ?? null, origin: "discovered", status: "planned", position: 999, kind: "outdoor", original: { title } };
    const { data } = await supa().from("travel_activities").insert(row).select().single();
    if (data) { setActs((all) => [...all, data]); say(`Added ${title}`, async () => { await supa().from("travel_activities").delete().eq("id", data.id); setActs((all) => all.filter((x) => x.id !== data.id)); }); }
  };
  const typeFind = (day, q) => setFind({ day: day.id, q, hits: [], busy: q.trim().length > 2, none: false });
  useEffect(() => {
    if (!find.busy) return;
    const t = setTimeout(() => searchPlaces(find.q, trip.lat != null ? { lat: trip.lat, lng: trip.lng } : null).then((hits) => setFind((f) => (f.q === find.q ? { ...f, hits, busy: false, none: !hits.length } : f))).catch(() => setFind((f) => ({ ...f, busy: false, none: true }))), 400);
    return () => clearTimeout(t);
  }, [find.q, find.busy]); // eslint-disable-line
  const saveNote = async (d, v) => { setNotes((n) => ({ ...n, [d.id]: v })); await supa().from("travel_itinerary_days").update({ note: v }).eq("id", d.id); };
  // a public photo for each place with coordinates and no photo of hers, fetched only once its day is near the screen
  const ioDays = useRef();
  useEffect(() => {
    ioDays.current = new IntersectionObserver((es) => { const add = es.filter((e) => e.isIntersecting).map((e) => e.target.dataset.day); if (add.length) setSeen((x) => new Set([...x, ...add])); }, { rootMargin: "600px" });
    return () => ioDays.current.disconnect();
  }, []);
  useEffect(() => {
    acts.filter((a) => seen.has(a.day_id) && a.lat != null && pubs[a.id] === undefined && !photos.some((p) => p.activity_id === a.id)).forEach((a) => {
      setPubs((x) => ({ ...x, [a.id]: null }));
      // one of the hand-picked sample photos if it is this place, otherwise a public photo that names it
      const nm = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), mine = INSPO.find((x) => nm(a.title).includes(nm(x.place)) || nm(x.place).includes(nm(a.title)));
      if (mine) return setPubs((x) => ({ ...x, [a.id]: { src: mine.src, by: mine.by, license: mine.license, licenseUrl: mine.licenseUrl, page: mine.page } }));
      publicPhoto({ title: a.title, city: (trip.destination || "").split(",")[0], lat: a.lat, lng: a.lng }).then((r) => r && setPubs((x) => ({ ...x, [a.id]: r })));
    });
  }, [seen, acts]); // eslint-disable-line
  const remove = async (p) => { if (!window.confirm("Take this photo out of the journal?")) return; await supa().storage.from(BUCKET).remove([p.storage_path, p.thumb_path].filter(Boolean)); await supa().from("travel_photos").delete().eq("id", p.id); setPhotos((ps) => ps.filter((x) => x.id !== p.id)); setLook(null); };

  // ---- uploads: 2 at a time; a place's camera button links straight to that place ----
  const patchQ = (id, p) => setQueue((q) => q.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const run = async (it) => {
    patchQ(it.id, { state: "working", err: "" });
    try {
      if (!accepted(it.file)) throw new Error("Not a photo or video I can keep");
      if (it.file.size > MAX_BYTES) throw new Error("Larger than 500 MB");
      const fp = await fingerprint(it.file), meta = await readMeta(it.file), thumb = await thumbnail(it.file);
      if (photosRef.current.some((p) => p.sha256 === fp.sha256)) return patchQ(it.id, { state: "dup" });
      const row = await savePhoto({ sb: supa(), tripId: trip.id, userId, file: it.file, meta, fp, thumb, days, onProgress: (p) => patchQ(it.id, { p }) });
      setPhotos((ps) => [...ps, row]); patchQ(it.id, { state: "done", p: 1 });
      if (it.activity) await attach(row, it.activity);
    } catch (e) { patchQ(it.id, e.duplicate ? { state: "dup" } : { state: "error", err: e.message || "Upload failed" }); }
  };
  const add = (files, activity) => {
    const items = [...files].map((file) => ({ id: crypto.randomUUID(), file, state: "queued", p: 0, activity }));
    setQueue((q) => [...q.filter((x) => x.state !== "done" && x.state !== "dup"), ...items]);
    const todo = [...items]; [0, 1].forEach(async () => { for (let i = todo.shift(); i; i = todo.shift()) await run(i); });
  };
  const openPicker = (activity) => { target.current = activity || null; pick.current.click(); };

  const roll = useMemo(() => photos.filter((p) => !p.activity_id).sort((a, b) => (a.taken_local || "9").localeCompare(b.taken_local || "9")), [photos]);

  const iso = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  const nowD = new Date(), today = iso(nowD), tomorrow = iso(new Date(nowD.getTime() + 864e5));
  const liveDays = days.filter((d) => d.day >= today), pastDays = days.filter((d) => d.day < today);
  const focus = liveDays[0] || null, tag = (day) => (day === today ? "Today" : day === tomorrow ? "Tomorrow" : day < today ? "Done" : "Up next");
  useEffect(() => { try { const v = localStorage.getItem("travel-backdrop"); if (v === "pictures") setBg("pictures"); } catch (e) { /* default: map */ } }, []);
  const chooseBg = (v) => { setBg(v); try { localStorage.setItem("travel-backdrop", v); } catch (e) { /* not remembered */ } };
  // pictures of the place: the sourced sample photos for Puerto Vallarta, otherwise her own photos once they've loaded
  const slideItems = /puerto vallarta/i.test(trip.destination || "") ? INSPO.map((x) => ({ src: x.src, title: x.title, note: x.note, credit: `Photo: ${x.by}, ${x.license}` })) : photos.filter((p) => !p.is_video && src(p)).map((p) => ({ src: src(p), title: p.caption || "", note: "" }));
  // jump links keep the address in step (#trip/section), so any spot can be shared
  const jump = (id) => (e) => { e.preventDefault(); const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); try { window.history.replaceState(null, "", `#${trip.slug}/${id}`); } catch (x) { /* no history */ } };
  // opening a shared link: wait for the page to fill in, then go to the spot (and open it if it is a stop)
  useEffect(() => {
    if (!days.length || !acts.length) return undefined;
    let t;
    const go = () => {
      const want = (window.location.hash || "").slice(1).split("/")[1]; if (!want) return;
      clearInterval(t); let tries = 0;
      t = setInterval(() => { const el = document.getElementById(want); if (el || ++tries > 14) { clearInterval(t); if (!el) return; if (want.startsWith("stop-")) setOpenStop(want.slice(5)); el.scrollIntoView({ block: "start" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 2400); } }, 300);
    };
    go(); window.addEventListener("hashchange", go);
    return () => { clearInterval(t); window.removeEventListener("hashchange", go); };
  }, [days.length, acts.length]); // eslint-disable-line
  const city = (trip.destination || "").split(",")[0];
  // opens the maps app with her own location as the start; a picked place is searched by name, otherwise by its coordinates
  const hasPlace = (a) => a.lat != null || !!a.note;
  const dirUrl = (a) => hasPlace(a) ? `https://www.google.com/maps/dir/?api=1&destination=${a.note && a.lat == null ? encodeURIComponent(`${a.note} ${city}`) : `${a.lat},${a.lng}`}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.title} ${city}`)}`;
  const mapUrl = (name) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${city}`)}`;
  const ideasFor = (a) => IDEAS.find((g) => new RegExp(g.match, "i").test(a.title));
  const pickIdea = (a, name) => patchAct(a, { note: name });
  const dayView = (d) => {
        const list = acts.filter((a) => a.day_id === d.id), shots = photos.filter((p) => p.activity_id && list.some((a) => a.id === p.activity_id)).sort((a, b) => (a.taken_local || "").localeCompare(b.taken_local || "")), dw = wx && dailyFor(wx, d.day), tips = [...(wx ? advice(wx, d.day, list).filter((t) => t.id === "rain") : []), ...pace(list, dw)].slice(0, 1);
        return (
          <section className={`page${d.day === today ? " istoday" : ""}`} id={`day-${d.day}`} key={d.id} data-day={d.id} ref={(el) => el && ioDays.current && ioDays.current.observe(el)}>
            <span className="tape" />
            <div className="dh"><span className="n">{md(d.day).replace(/^\w+ /, "")}</span><span className="w">{wd(d.day)} · {md(d.day).split(" ")[0]}</span><span className="t">{d.title}</span>{d.day <= tomorrow || (focus && d.id === focus.id) ? <span className={`badge ${d.day === today ? "now" : ""}`}>{tag(d.day)}</span> : null}
              {dw ? <span className="wx">{Math.round(dw.lo)}–{Math.round(dw.hi)}°C · rain {dw.rain}%</span> : null}</div>
            {/puerto vallarta/i.test(trip.destination || "") && GUIDE.perDay[days.findIndex((x) => x.id === d.id)] ? (() => { const g = GUIDE.perDay[days.findIndex((x) => x.id === d.id)]; return (
              <div className="eatday">
                <p className="dnote">{g.note}</p>
                {g.eat.length ? <div className="picks">{g.eat.map((e) => { const real = !/^Book /.test(e.name), inner = <><small>{e.slot}</small><b>{e.name}</b><span>{e.why}</span>{real ? <i>Map ↗</i> : null}</>; return real ? <a key={e.name} className="pk" href={mapUrl(e.name)} target="_blank" rel="noreferrer">{inner}</a> : <div key={e.name} className="pk">{inner}</div>; })}</div> : null}
                {g.extra ? <p className="extra">✦ {g.extra}</p> : null}
              </div>); })() : null}
            <div className="cols">
              <div>
                {list.map((a) => { const ig = ideasFor(a); return (
                  <React.Fragment key={a.id}>
                    <div id={`stop-${a.id}`} className={`place ${a.status === "completed" ? "done" : a.status === "skipped" ? "skip" : ""}`}>
                      <button className="tick" role="checkbox" aria-checked={a.status === "completed"} aria-label={`${a.title}: been there`} disabled={!canEdit} onClick={() => toggle(a)} />
                      <button className="nm" aria-expanded={openStop === a.id} onClick={() => setOpenStop(openStop === a.id ? null : a.id)}>{a.title}{a.note ? <small>{a.note}</small> : null}</button>
                      <span className="chev" aria-hidden="true">{openStop === a.id ? "⌃" : "⌄"}</span>
                    </div>
                    {openStop === a.id ? <div className="drawer">
                      <div className="dbtns">
                        <ShareBtn trip={trip} id={`stop-${a.id}`} title={a.title} />
                        <a className="mb-btn" href={dirUrl(a)} target="_blank" rel="noreferrer">{hasPlace(a) ? "Directions ↗" : "Search nearby ↗"}</a>
                        {canEdit ? <button className="cam" onClick={() => openPicker(a)}>📷 Add photo</button> : null}
                        {canEdit && a.status !== "completed" ? <button className="mb-link" onClick={() => skip(a)}>{a.status === "skipped" ? "Undo skip" : "Skip"}</button> : null}
                      </div>
                      {ig ? <><h5>{ig.title}</h5><ul>{ig.items.map((i) => (
                        <li key={i.name}><div><b>{i.name}</b><span>{i.why}</span></div>
                          <a href={mapUrl(i.name)} target="_blank" rel="noreferrer">Map ↗</a>
                          {canEdit ? <button onClick={() => pickIdea(a, i.name)} disabled={a.note === i.name}>{a.note === i.name ? "Picked ✓" : "Pick"}</button> : null}</li>))}</ul>
                        <p className="src">{ig.sources.map(([l, u], k) => <React.Fragment key={u}>{k ? " · " : ""}<a href={u} target="_blank" rel="noreferrer">{l}</a></React.Fragment>)}. Check hours before you go.</p></> : null}
                    </div> : null}
                  </React.Fragment>); })}
                {canEdit ? <div className="find">
                  <form onSubmit={(e) => { e.preventDefault(); const h = find.day === d.id && find.hits[0]; addPlace(d, h || null); }}>
                    <input placeholder="Search an address or place…" value={find.day === d.id ? find.q : ""} onChange={(e) => typeFind(d, e.target.value)} aria-label="Search an address or place to add" autoComplete="off" />
                  </form>
                  {find.day === d.id && (find.hits.length || find.busy || find.none) ? <ul role="listbox">
                    {find.busy ? <li><small style={{ padding: ".5rem .8rem" }}>Searching…</small></li> : null}
                    {find.hits.map((h, i) => <li key={i}><button type="button" onClick={() => addPlace(d, h)}><b>{h.title}</b><small>{h.address}</small></button></li>)}
                    {find.none ? <li><button type="button" onClick={() => addPlace(d, null)}><b>Add “{find.q.trim()}” as a note</b><small>No address found. It won't appear on the map.</small></button></li> : null}
                  </ul> : null}
                </div> : null}
                {tips.map((t) => <p className="tip" key={t.id}>{t.text}</p>)}
              </div>
              <div>
                <div className="rh"><span>The day, in order</span>{!reduceMotion ? <button className="play" aria-pressed={playing === d.id} onClick={() => setPlaying(playing === d.id ? null : d.id)}>{playing === d.id ? "❚❚ Pause" : "▶ Play the day"}</button> : null}</div>
                <Reel playing={playing === d.id} onStop={() => playing === d.id && setPlaying(null)}>
                <ol className="story" aria-label="The story of the day">
                  {list.map((a, i) => { const mine = photos.filter((p) => p.activity_id === a.id).sort((x, y) => (x.taken_local || "").localeCompare(y.taken_local || "")), pub = pubs[a.id]; return (
                    <li className={`node ${a.status === "completed" ? "done" : ""}`} key={a.id}>
                      <span className="dot">{i + 1}</span>
                      <div className="t">{a.title}{a.actual_time ? ` · ${a.actual_time}` : a.planned_time ? ` · ${a.planned_time}` : ""}</div>
                      {(() => { const n = loveNote(a.title); return n ? <><p className="love">{n.line}</p></> : null; })()}
                      {mine.map((p) => (
                        <figure className="insta" key={p.id} style={{ transform: `rotate(${tilt(p.id)}deg)` }} onClick={() => setLook(p)}>
                          <div className="im" ref={watch(p)} style={src(p) && !p.is_video ? { backgroundImage: `url(${src(p)})` } : null}>{!src(p) || p.is_video ? <span className="mb-small">{p.is_video ? "Video" : "Preview unavailable"}</span> : null}</div>
                          <figcaption className="cap">{p.caption}</figcaption>
                        </figure>))}
                      {!mine.length && pub ? <figure className="insta pub" style={{ transform: `rotate(${tilt(a.id)}deg)` }} onClick={() => setLook({ pub, act: a })}>
                        <div className="im" style={{ backgroundImage: `url(${pub.src})` }} role="img" aria-label={`Public photo of ${a.title}`} />
                        <small style={{ paddingTop: ".7rem" }}>Public photo · add yours</small>
                      </figure> : null}
                    </li>); })}
                </ol>
                </Reel>
                <textarea className="daynote" aria-label="One line to remember this day" placeholder="One line to remember today by…" defaultValue={notes[d.id] ?? d.note ?? ""} onBlur={(e) => e.target.value !== (notes[d.id] ?? d.note ?? "") && saveNote(d, e.target.value)} readOnly={!canEdit} />
              </div>
            </div>
          </section>);
  };

  return (
    <Wrap>
      {slideItems.length > 1 ? <Slides items={slideItems} on={bg === "pictures" && !look} /> : null}
      <div className={`fade ${look ? "off" : ""}`}>
      <input ref={pick} type="file" multiple accept="image/*,video/*" hidden onChange={(e) => { add(e.target.files, target.current); e.target.value = ""; }} />
      <header className="hero" style={{ backgroundImage: `url(${coverUrl})` }}>
        <div className="txt"><h2>{trip.title}</h2><p>{[trip.subtitle, trip.destination, span(trip.start_date, trip.end_date)].filter(Boolean).join(" · ")}</p></div>
        {coverInspo ? <span className="by">Photo: {coverInspo.by}, {coverInspo.license}</span> : null}
      </header>
      {(() => {
        if (!days.length) return null;
        if (!focus) return <a className="now done" href="#days"><div className="lab">What's next</div><div className="big">That's a wrap. Welcome home.</div><div className="meta2">Read the story, day by day</div></a>;
        const fl = acts.filter((a) => a.day_id === focus.id && a.status !== "skipped"), left = fl.filter((a) => a.status === "planned"), dw = wx && dailyFor(wx, focus.day);
        const n = Math.round((new Date(focus.day + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5), when = n <= 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`;
        return (
          <a className={`now${focus.day === today ? " live" : ""}`} href={`#day-${focus.day}`} onClick={jump(`day-${focus.day}`)}>
            <div className="lab">What's next</div>
            <div className="when">{when} · {wd(focus.day)}, {md(focus.day)} · {focus.title}</div>
            <div className="big">{left[0] ? left[0].title : "Everything is ticked off ✓"}</div>
            {left.length > 1 ? <div className="then">Then: {left.slice(1, 3).map((x) => x.title).join(" · ")}{left.length > 3 ? ` · +${left.length - 3} more` : ""}</div> : null}
            <div className="meta2">{dw ? `${Math.round(dw.lo)}–${Math.round(dw.hi)}°C, rain ${dw.rain}%` : ""}{dw && fl.length ? " · " : ""}{fl.length ? `${fl.length - left.length} of ${fl.length} done` : ""}</div>
            <span className="go" aria-hidden="true">›</span>
          </a>);
      })()}
      <nav className="jump" aria-label="Jump to">
        {focus ? <a href={`#day-${focus.day}`} onClick={jump(`day-${focus.day}`)}>{tag(focus.day)}</a> : null}<a href="#essentials" onClick={jump("essentials")}>Essentials</a><a href="#days" onClick={jump("days")}>Day by day</a><a href="#photos" onClick={jump("photos")}>Photos</a><a href="#foods" onClick={jump("foods")}>Must-try foods</a><a href="#events" onClick={jump("events")}>Suggested events</a><a href="#ideas" onClick={jump("ideas")}>Ideas</a>
        {slideItems.length > 1 ? <span className="bgsw" role="group" aria-label="Backdrop"><button aria-pressed={bg === "map"} onClick={() => chooseBg("map")}>Map</button><button aria-pressed={bg === "pictures"} onClick={() => chooseBg("pictures")}>Pictures</button></span> : null}
      </nav>
      {top}


      <h2 id="days" className="sechead">Day by day</h2>
      {liveDays.map(dayView)}
      {pastDays.length ? (liveDays.length ? <details className="earlier"><summary>Earlier days ({pastDays.length})</summary>{pastDays.map(dayView)}</details> : pastDays.map(dayView)) : null}
      <section id="photos" className={`roll drop ${over ? "over" : ""}`} aria-label="Camera roll" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); canEdit && add(e.dataTransfer.files); }}>
        <div className="head"><h3>Camera roll</h3>{canEdit ? <button className="mb-btn" onClick={() => openPicker(null)}>+ Add photos</button> : null}</div>
        {queue.length ? <div className="q" aria-live="polite">{queue.map((q) => <div key={q.id} style={{ display: "flex", gap: ".6rem", alignItems: "center" }}><span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{q.file.name}</span>{q.state === "working" || q.state === "queued" ? <progress value={q.p} max="1" style={{ width: 90 }} /> : null}<span>{{ done: "Added", dup: "Already here", queued: "Waiting", working: "Uploading", error: q.err }[q.state]}</span>{q.state === "error" ? <button className="mb-link" onClick={() => run(q)}>Retry</button> : null}</div>)}</div> : null}
        {roll.length ? <div className="strip">{roll.map((p) => { const g = likelyActivity(p, acts); return (
          <div className="frame" key={p.id}>
            <div className="im" ref={watch(p)} style={src(p) && !p.is_video ? { backgroundImage: `url(${src(p)})` } : null} onClick={() => setLook(p)}>{!src(p) || p.is_video ? <span className="mb-small">{p.is_video ? "Video" : "…"}</span> : null}</div>
            {canEdit ? <select aria-label="Which place?" value="" onChange={(e) => { const a = acts.find((x) => x.id === e.target.value); if (a) attach(p, a); }}>
              <option value="">{g ? `Is this ${g.title}?` : "Which place?"}</option>
              {g ? <option value={g.id}>Yes, {g.title}</option> : null}
              {acts.filter((a) => !p.day_id || a.day_id === p.day_id).map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select> : null}
          </div>); })}</div> : <p className="empty">{photos.length ? "Every photo has found its place." : "Your story is slowly taking shape. Add a photo whenever you like."}</p>}
      </section>

      {after}
      <details id="ideas" className="ideas"><summary>Ideas board: places I'd love you to see</summary>
      <section className="inspo" aria-label="Places to see">
        <p className="sub">A sample board to start with. Tap a print for the full picture. {isOwner ? "Tap “Make cover” to put one on the front." : ""}</p>
        <div className="grid">{INSPO.map((x, i) => (
          <figure className="insta" key={x.id} style={{ margin: 0, transform: `rotate(${tilt(x.id + i)}deg)` }} onClick={() => setLook({ inspo: x })}>
            <div className="im" style={{ backgroundImage: `url(${x.src})` }} role="img" aria-label={x.title} />
            <figcaption className="cap">{x.title}</figcaption><small>{x.note}</small>
            {isOwner ? <button className="setcover" onClick={(e) => { e.stopPropagation(); setCover("inspo:" + x.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{cover === "inspo:" + x.id ? "✓ Cover" : "Make cover"}</button> : null}
          </figure>))}</div>
      </section>

      </details>
      <p className="mb-small" style={{ textAlign: "center" }}>Suggestions only. Nothing is booked for you. Forecast: Open-Meteo{wx?.stale ? " (last saved copy)" : ""}.</p>

      </div>
      {toast && typeof document !== "undefined" ? createPortal(<Wrap><div className="toast" role="status"><span>{toast.msg}</span>{toast.undo ? <button onClick={() => { toast.undo(); setToast(null); }}>Undo</button> : null}</div></Wrap>, document.body) : null}
      {look && typeof document !== "undefined" ? createPortal(<Wrap><div className="box" role="dialog" aria-modal="true" onClick={() => setLook(null)}>
        {look.pub ? <div className="in" onClick={(e) => e.stopPropagation()}>
          <img src={look.pub.src} alt={`Public photo of ${look.act.title}`} />
          <p style={{ fontFamily: hand, fontSize: "1.6rem", margin: ".6rem 0 .1rem", textAlign: "center" }}>{look.act.title}</p>
          <p className="mb-small" style={{ textAlign: "center" }}>A public photo of this place, not yours yet. {look.pub.by ? `By ${look.pub.by} · ` : ""}{look.pub.license ? <a href={look.pub.licenseUrl} target="_blank" rel="noreferrer">{look.pub.license}</a> : null} · <a href={look.pub.page} target="_blank" rel="noreferrer">Wikimedia Commons</a></p>
          <div className="row"><button className="mb-btn" onClick={() => setLook(null)}>Close</button>{canEdit ? <button className="mb-link" style={{ color: "#3a2a12" }} onClick={() => { const a = look.act; setLook(null); openPicker(a); }}>Add my own photo here</button> : null}</div>
        </div> : look.inspo ? <div className="in" onClick={(e) => e.stopPropagation()}>
          <img src={look.inspo.src} alt={look.inspo.title} />
          <p style={{ fontFamily: hand, fontSize: "1.6rem", margin: ".6rem 0 .1rem", textAlign: "center" }}>{look.inspo.title}</p>
          <p className="mb-small" style={{ textAlign: "center" }}>Photo by {look.inspo.by} · <a href={look.inspo.licenseUrl} target="_blank" rel="noreferrer">{look.inspo.license}</a> · <a href={look.inspo.page} target="_blank" rel="noreferrer">Wikimedia Commons</a></p>
          <div className="row"><button className="mb-btn" onClick={() => setLook(null)}>Close</button>{isOwner ? <button className="mb-link" style={{ color: "#3a2a12" }} onClick={() => { setCover("inspo:" + look.inspo.id); setLook(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Make cover</button> : null}</div>
        </div> : <div className="in" onClick={(e) => e.stopPropagation()}>
          {src(look) && !look.is_video ? <img src={src(look)} alt={look.caption || "Trip photo"} /> : <p className="mb-small">{look.is_video ? "Videos are saved safely; previews come later." : "No preview."}</p>}
          {canEdit ? <input key={look.id} aria-label="Caption" placeholder={(loveNote((acts.find((x) => x.id === look.activity_id) || {}).title) || {}).line || "Write a little caption…"} defaultValue={look.caption} onBlur={(e) => e.target.value !== look.caption && setPhoto(look, { caption: e.target.value })} /> : <p style={{ fontFamily: hand, fontSize: "1.5rem", textAlign: "center" }}>{look.caption}</p>}
          <p className="mb-small" style={{ textAlign: "center" }}>{look.taken_local ? `${md(look.taken_local.slice(0, 10))} · ${hm(look.taken_local)} (${look.taken_source === "exif" ? "from the photo" : "estimated from the file date"})` : "No capture time"}{look.location_source === "metadata" ? " · GPS from the photo" : ""}</p>
          {canEdit && !look.caption && (loveNote((acts.find((x) => x.id === look.activity_id) || {}).title) || {}).line ? <p style={{ textAlign: "center", margin: 0 }}><button className="mb-link" style={{ color: "#3a2a12" }} onClick={() => setPhoto(look, { caption: loveNote(acts.find((x) => x.id === look.activity_id).title).line }).then(() => setLook(null))}>Use his caption</button></p> : null}
          <div className="row"><button className="mb-btn" onClick={() => setLook(null)}>Close</button>
            {isOwner && !look.is_video && src(look) ? <button className="mb-link" style={{ color: "#3a2a12" }} onClick={() => { setCover("photo:" + look.id); setLook(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Make cover</button> : null}
            {look.uploader === userId ? <button className="mb-link" style={{ color: "#3a2a12" }} onClick={() => remove(look)}>Delete</button> : null}</div>
        </div>}</div></Wrap>, document.body) : null}
    </Wrap>
  );
}
