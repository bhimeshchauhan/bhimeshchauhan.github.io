// Ash's hub. Everything lives under one unlisted address:
//  - it is NOT linked from the public site, NOT in the sitemap or robots.txt, and every page is noindex/nofollow;
//  - the analytics tag skips it (gatsby-config.js);
//  - BUT this repository is public, so anything committed here (letters, photos, art) can be read on GitHub.
// To change the address, rename src/pages/<this folder> and static/<this folder>, and update HUB below.
export const HUB = "/ash";
export const hubPath = (p = "") => `${HUB}${p}`;

export const rooms = [
  { key: "career", path: "/career/", title: "Career", icon: "compass", art: "wanderer", blurb: "Programs, deadlines and a plan, one step at a time." },
  { key: "travel", path: "/travel/", title: "Travel", icon: "compass", art: "wanderer", blurb: "Trips, photos and a story that writes itself as you go." },
  { key: "outdoors", path: "/outdoors/", title: "Outdoors", icon: "mountain", art: "cypress", blurb: "Trails, ski days and checklists." },
  { key: "practice", path: "/practice/", title: "Practice", icon: "brush", art: "bellows", blurb: "Violin, boxing, painting, skiing. Log it, watch it grow." },
  { key: "music", path: "/music/", title: "Music", icon: "note", art: "lilies", blurb: "A raga for this hour, and where to listen next." },
  { key: "watch", path: "/watch-read/", title: "Watch & Read", icon: "moon", art: "nightmare", blurb: "The lists, and a pick for tonight." },
  { key: "gallery", path: "/gallery/", title: "Gallery", icon: "star", art: "starry", blurb: "Paintings you'd love, and why." },
  { key: "games", path: "/games/", title: "Games", icon: "paw", art: "lilies", blurb: "Find the cat. Match the memories." },
  { key: "sky", path: "/sky/", title: "Our Sky", icon: "star", art: "starry", blurb: "The real stars over Vancouver the night we met. Play it, and draw ours." },
  { key: "studio", path: "/studio/", title: "Studio", icon: "brush", art: "kiss", blurb: "A pinboard that is all yours. Drag, write, pin, rearrange." },
  { key: "together", path: "/together/", title: "Together", icon: "heart", art: "wanderer", blurb: "Our bucket list, pinned up like a scrapbook." },
  { key: "notes", path: "/notes/", title: "Notes", icon: "envelope", art: "kiss", blurb: "Letters, our timeline, and countdowns." }
];

// The top bar shows these few groups (with the rooms in a dropdown) instead of one long row of links.
export const groups = [
  { key: "grow", title: "Grow", rooms: ["career", "practice", "outdoors", "travel"] },
  { key: "unwind", title: "Unwind", rooms: ["music", "watch", "gallery", "games", "studio"] },
  { key: "us", title: "Us", rooms: ["together", "sky", "notes"] }
];

// Each room gets its own colour world (accent gold/gold2, card tint) and its own weather (see Ambient.js).
export const themes = {
  career: { fx: "fog", gold: "#a9c4ee", gold2: "#d9e6fa", card: "20, 32, 66", ambient: "fog" },
  practice: { fx: "punch", gold: "#ff9b6b", gold2: "#ffd0b0", card: "56, 18, 14", ambient: "embers" },
  outdoors: { fx: "wind", gold: "#9fd08a", gold2: "#d4efc4", card: "12, 42, 28", ambient: "leaves" },
  music: { fx: "ripple", gold: "#7fd6dd", gold2: "#c9f1f4", card: "8, 44, 58", ambient: "notes" },
  watch: { fx: "lantern", gold: "#ff6b78", gold2: "#ffc2c8", card: "44, 8, 14", ambient: "flicker" },
  gallery: { fx: "swirl", gold: "#e8c26b", gold2: "#f6e3a6", card: "34, 26, 20", ambient: "motes" },
  games: { fx: "prism", gold: "#ff8fcf", gold2: "#ffd0ea", card: "52, 16, 62", ambient: "confetti" },
  studio: { fx: "gild", gold: "#f4b6c8", gold2: "#fde0e8", card: "52, 22, 36", ambient: "sparkle" },
  travel: { fx: "wind", gold: "#f0b56b", gold2: "#ffdcae", card: "36, 28, 20", ambient: "motes" },
  together: { fx: "drift", gold: "#ffc48a", gold2: "#ffe3c4", card: "52, 30, 22", ambient: "hearts" },
  sky: { fx: "twinkle", gold: "#b3b0ff", gold2: "#dedcff", card: "20, 16, 64", ambient: "shoot" },
  notes: { fx: "candle", gold: "#f0aec3", gold2: "#fbd9e3", card: "56, 14, 32", ambient: "petals" }
};

// The short note written across the doors on the way into each room. Written in your voice as a first draft: change any of them.
export const doorNotes = {
  home: "Hello baby. Come in, this whole sky is yours, jaan.",
  career: "My smart jaan. The world needs that kind heart of yours.",
  practice: "Wobbly notes and all, baby. You're getting so good.",
  outdoors: "Boots on, jaan. Let's go be tiny under a big mountain.",
  music: "Put it on, baby. Close your eyes. Just feel it.",
  watch: "Come here, Weenie. Blanket up, lights down, hold on tight.",
  gallery: "Look slow, my baby love. Pretty things for my pretty girl.",
  games: "Go play, Weenie. Be silly. Nobody's watching but me.",
  studio: "Make a mess, baby girl. Nobody is grading this one.",
  travel: "Go see it, baby. I want every little detail when you are back.",
  together: "Where to next, jaan? Our map has so much space left.",
  sky: "The night we met is up there, baby. Go find it.",
  notes: "Every word in here is for you, my little Pooh."
};
// Written the way he talks to her: baby, jaan, my baby love, Weenie, my little Pooh. The pen is the Satisfy script, which draws a capital "I" like a "J", so keep a capital I out of these notes.
