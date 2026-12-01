import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors, useDraggable, useDroppable, pointerWithin, rectIntersection } from "@dnd-kit/core";
import { SortableContext, useSortable, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import useLocal from "../useLocal";
import { Eyebrow, H2, Lede, Reveal, display, hand } from "../ui";

// react-pageflip (StPageFlip) is browser-only, so it loads when a book is opened, never at build time.
const FlipBook = React.lazy(() => import("react-pageflip"));

// Public-domain books (Project Gutenberg), chosen for her: psychology, gothic horror, and wild places.
// The texts are served from static/ash/books/ and read in the page as a real book: the type is fitted to the
// screen, pages curl under a finger or a click, and it remembers where she stopped.
export const books = [
  { id: "1952", title: "The Yellow Wallpaper", author: "Charlotte Perkins Gilman", year: 1892, mins: 45, why: "A woman, a rest cure and a room. A short psychological horror that is really about how a mind gets treated." },
  { id: "43", title: "Strange Case of Dr Jekyll and Mr Hyde", author: "Robert Louis Stevenson", year: 1886, mins: 150, why: "The divided self, a century before psychology had words for it." },
  { id: "10007", title: "Carmilla", author: "Sheridan Le Fanu", year: 1872, mins: 170, why: "Gothic horror that came 25 years before Dracula, with a slow, strange friendship at its centre." },
  { id: "84", title: "Frankenstein", author: "Mary Shelley", year: 1818, mins: 420, why: "A monster, a creator and the question of who was really abandoned. Written by a nineteen-year-old." },
  { id: "345", title: "Dracula", author: "Bram Stoker", year: 1897, mins: 840, why: "Letters, diaries and dread. Best read by candlelight (the Watch & Read page has one)." },
  { id: "205", title: "Walden", author: "Henry David Thoreau", year: 1854, mins: 630, why: "Two years in a cabin by a pond. For the long-walk and quiet-morning side of her." },
  // BEGIN generated classics
  { id: "174", shelf: "classics", title: "The Picture of Dorian Gray", author: "Oscar Wilde", year: 1890, mins: 285, why: "A beautiful young man, a portrait that ages in his place, and what that bargain costs him." },
  { id: "1342", shelf: "classics", title: "Pride and Prejudice", author: "Jane Austen", year: 1813, mins: 485, why: "Sharp conversation, first impressions that are wrong, and the slowest, funniest love story." },
  { id: "1260", shelf: "classics", title: "Jane Eyre", author: "Charlotte Brontë", year: 1847, mins: 680, why: "An orphan who insists on being treated as an equal, and a house with a secret upstairs." },
  { id: "768", shelf: "classics", title: "Wuthering Heights", author: "Emily Brontë", year: 1847, mins: 430, why: "A wild, stormy love story on the Yorkshire moors that nobody comes out of unhurt." },
  { id: "1400", shelf: "classics", title: "Great Expectations", author: "Charles Dickens", year: 1861, mins: 665, why: "Pip, a mysterious benefactor and Miss Havisham's stopped clocks." },
  { id: "98", shelf: "classics", title: "A Tale of Two Cities", author: "Charles Dickens", year: 1859, mins: 505, why: "London and Paris in the French Revolution, and one of the most famous opening lines in English." },
  { id: "2554", shelf: "classics", title: "Crime and Punishment", author: "Fyodor Dostoevsky", year: 1866, mins: 755, why: "A murder told from inside the murderer's mind, and everything that follows." },
  { id: "1399", shelf: "classics", title: "Anna Karenina", author: "Leo Tolstoy", year: 1878, mins: 1310, why: "A love affair that costs a woman her place in society, set against a second, quieter marriage." },
  { id: "2600", shelf: "classics", title: "War and Peace", author: "Leo Tolstoy", year: 1869, mins: 2150, why: "Napoleon's invasion of Russia through five families. Huge, and worth the time." },
  { id: "135", shelf: "classics", title: "Les Misérables", author: "Victor Hugo", year: 1862, mins: 2155, why: "Jean Valjean, a loaf of bread and a lifetime of being hunted by the law." },
  { id: "2701", shelf: "classics", title: "Moby-Dick", author: "Herman Melville", year: 1851, mins: 815, why: "A whaling ship, a captain's obsession and a whale. Stranger and funnier than its reputation." },
  { id: "64317", shelf: "classics", title: "The Great Gatsby", author: "F. Scott Fitzgerald", year: 1925, mins: 180, why: "A summer on Long Island, a green light across the water and a dream that cannot be bought." },
  { id: "2852", shelf: "classics", title: "The Hound of the Baskervilles", author: "Arthur Conan Doyle", year: 1902, mins: 235, why: "Sherlock Holmes, a family curse and a phantom dog on a foggy moor." },
  { id: "2680", shelf: "classics", title: "Meditations", author: "Marcus Aurelius", year: 180, mins: 265, why: "A Roman emperor's private notes to himself on staying calm and being decent. Short entries, easy to dip into." },
  { id: "11", shelf: "classics", title: "Alice's Adventures in Wonderland", author: "Lewis Carroll", year: 1865, mins: 95, why: "A girl follows a white rabbit down a hole into a world where the logic keeps changing." },
  { id: "12", shelf: "classics", title: "Through the Looking-Glass", author: "Lewis Carroll", year: 1871, mins: 110, why: "Alice steps through the mirror and finds the whole country laid out like a chess game." },
  { id: "120", shelf: "classics", title: "Treasure Island", author: "Robert Louis Stevenson", year: 1883, mins: 245, why: "A map, a sea chest and Long John Silver. The pirate story all the others borrow from." },
  { id: "35", shelf: "classics", title: "The Time Machine", author: "H. G. Wells", year: 1895, mins: 120, why: "A traveller goes hundreds of thousands of years forward and finds the future stranger than he hoped." },
  { id: "36", shelf: "classics", title: "The War of the Worlds", author: "H. G. Wells", year: 1898, mins: 225, why: "Martians land in England. Told as a calm, eyewitness account of the end of the world." },
  { id: "514", shelf: "classics", title: "Little Women", author: "Louisa May Alcott", year: 1868, mins: 670, why: "Four sisters growing up, and Jo March trying to be a writer." },
  { id: "158", shelf: "classics", title: "Emma", author: "Jane Austen", year: 1815, mins: 585, why: "A confident matchmaker who is wrong about almost everything, including herself." },
  { id: "161", shelf: "classics", title: "Sense and Sensibility", author: "Jane Austen", year: 1811, mins: 445, why: "Two sisters, one sensible and one all feeling, and what each learns about love." },
  { id: "105", shelf: "classics", title: "Persuasion", author: "Jane Austen", year: 1817, mins: 310, why: "A second chance at love, eight years too late. Austen's quietest and most grown-up novel." },
  { id: "121", shelf: "classics", title: "Northanger Abbey", author: "Jane Austen", year: 1817, mins: 290, why: "A girl who has read too many gothic novels goes to stay at an old abbey." },
  { id: "1661", shelf: "classics", title: "The Adventures of Sherlock Holmes", author: "Arthur Conan Doyle", year: 1892, mins: 390, why: "Twelve short Holmes cases, easy to read one at a time." },
  { id: "244", shelf: "classics", title: "A Study in Scarlet", author: "Arthur Conan Doyle", year: 1887, mins: 160, why: "The first Sherlock Holmes story: how Holmes and Watson met." },
  { id: "33", shelf: "classics", title: "The Scarlet Letter", author: "Nathaniel Hawthorne", year: 1850, mins: 335, why: "A woman made to wear a letter A in a Puritan town, and the secret nobody names." },
  { id: "219", shelf: "classics", title: "Heart of Darkness", author: "Joseph Conrad", year: 1899, mins: 140, why: "A river journey into the Congo and into what people will do when nobody is watching. Short and dense." },
  { id: "209", shelf: "classics", title: "The Turn of the Screw", author: "Henry James", year: 1898, mins: 150, why: "A governess, two children and a ghost that may or may not be real. A psychological ghost story." },
  { id: "175", shelf: "classics", title: "The Phantom of the Opera", author: "Gaston Leroux", year: 1910, mins: 315, why: "A masked figure under the Paris Opera House and the singer he will not let go." },
  { id: "164", shelf: "classics", title: "Twenty Thousand Leagues Under the Sea", author: "Jules Verne", year: 1870, mins: 400, why: "Captain Nemo and the Nautilus, and a journey through the whole ocean." },
  { id: "103", shelf: "classics", title: "Around the World in Eighty Days", author: "Jules Verne", year: 1872, mins: 245, why: "A bet, a stopwatch and a gentleman who never panics." },
  { id: "113", shelf: "classics", title: "The Secret Garden", author: "Frances Hodgson Burnett", year: 1911, mins: 285, why: "A lonely girl finds a locked garden on a Yorkshire estate and slowly brings it back." },
  { id: "160", shelf: "classics", title: "The Awakening", author: "Kate Chopin", year: 1899, mins: 240, why: "A wife in 1890s Louisiana starts to want a life of her own." },
  { id: "696", shelf: "classics", title: "The Castle of Otranto", author: "Horace Walpole", year: 1764, mins: 140, why: "The first gothic novel: a cursed castle, a giant helmet and a family curse." },
  { id: "2147", shelf: "classics", title: "The Works of Edgar Allan Poe, Vol. 1", author: "Edgar Allan Poe", year: 1884, mins: 380, why: "Tales of mystery and dread, including some of the best-known short horror ever written." },
  { id: "844", shelf: "classics", title: "The Importance of Being Earnest", author: "Oscar Wilde", year: 1895, mins: 80, why: "A comedy of two men who invent people to get out of their duties. Very quick." },
  { id: "45", shelf: "classics", title: "Anne of Green Gables", author: "L. M. Montgomery", year: 1908, mins: 375, why: "A talkative orphan girl arrives on Prince Edward Island and changes everyone." },
  { id: "215", shelf: "classics", title: "The Call of the Wild", author: "Jack London", year: 1903, mins: 115, why: "A pampered dog is stolen and sent to the Klondike, and slowly becomes wild." },
  { id: "2591", shelf: "classics", title: "Grimms' Fairy Tales", author: "Jacob and Wilhelm Grimm", year: 1812, mins: 345, why: "The old, darker versions of the tales you know. Short and easy to dip into." },
  // END generated classics
  // The letters shelf: real, public-domain correspondence in the spirit of Letters of Note (which is itself copyrighted, so it is linked, not copied).
  { id: "60433", shelf: "letters", title: "Letters to Fanny Brawne", author: "John Keats", year: 1820, mins: 110, why: "Love letters written in 1819 and 1820, the last two years before he died. Short, raw and open-hearted." },
  { id: "35977", shelf: "letters", title: "Letters of Abelard and Heloise", author: "Peter Abelard & Héloïse", year: 1713, mins: 195, why: "A twelfth-century scholar and his former pupil, writing across a lifetime. This is the 1713 English translation." },
  { id: "16182", shelf: "letters", title: "The Browning Letters, Vol. 1", author: "Robert Browning & Elizabeth Barrett", year: 1899, mins: 780, why: "Two poets who fell in love almost entirely on paper, from their first letters in January 1845." },
  { id: "73891", shelf: "letters", title: "The Browning Letters, Vol. 2", author: "Robert Browning & Elizabeth Barrett", year: 1899, mins: 780, why: "The second volume of the same correspondence, 1845 to 1846." },
  { id: "42078", shelf: "letters", title: "The Letters of Jane Austen", author: "Jane Austen", mins: 285, why: "Her own everyday letters, mostly to her sister Cassandra: news, gossip and teasing in the voice behind the novels." },
  { id: "3193", shelf: "letters", title: "The Letters of Mark Twain, Vol. 1", author: "Mark Twain", mins: 180, why: "Letters from 1853 to 1866: a young printer on the road, and the writer who takes the name Mark Twain." },
  { id: "9863", shelf: "letters", title: "The Letters of Robert Burns", author: "Robert Burns", mins: 470, why: "The Scottish poet writing to friends, patrons and the women he loved, frank and quick-tempered and funny." }
];


// The book texts live in a public Supabase Storage bucket (ash-books), one file per book, and are fetched only when she opens one.
const BOOKS_URL = process.env.GATSBY_BOOKS_URL || "https://svrkaceygixujjakhfsl.supabase.co/storage/v1/object/public/ash-books/";
// Her private book is served by an edge function that only answers a request carrying the secret key. A device gets the key once, by
// opening the key link (/ash/watch-read/#key=...); it is then kept in that device's localStorage and the hash is removed from the address bar.
const PRIVATE_URL = process.env.GATSBY_PRIVATE_BOOK_URL || "https://svrkaceygixujjakhfsl.functions.supabase.co/ash-private-book";
const KEY_NAME = "ash-hub-private-key";
const readKey = () => { try { return window.localStorage.getItem(KEY_NAME) || ""; } catch (e) { return ""; } };
const okText = (r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))));
// On a machine that has the file locally (the git-ignored private folder) read that; everywhere else ask the function with the key.
function fetchBook(book) {
  if (!book.private) return fetch(`${BOOKS_URL}${book.id}.txt`).then(okText);
  const remote = () => fetch(`${PRIVATE_URL}?book=${encodeURIComponent(book.id)}&v=${book.v || 1}`, { headers: { "x-ash-key": readKey() } }).then(okText);
  return fetch(`/ash/private/${book.id}.txt`).then((r) => (r.ok && !/html/i.test(r.headers.get("content-type") || "") ? r.text() : Promise.reject(new Error("no local file")))).catch(remote);
}

const BODY = `"Literata", Georgia, "Iowan Old Style", serif`;
const isHeading = (p) => /^[A-Z0-9 .,'’:;—-]{3,60}$/.test(p) || /^[IVXLC]{1,7}$/.test(p) || (/^(CHAPTER|Chapter|BOOK|PART|STAVE) /.test(p) && p.length < 70);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Turn a Gutenberg text into a flat word list (w), with a flag for "this word opens a paragraph" (ps)
// and "this word belongs to a heading" (hd). Pages are then cut from this by measuring, not by counting characters.
function tokenize(raw) {
  let t = raw.replace(/\r/g, "").replace(/_/g, "");
  const s = t.search(/\*\*\* ?START OF[^\n]*\n/);
  if (s >= 0) t = t.slice(t.indexOf("\n", s) + 1);
  const e = t.search(/\*\*\* ?END OF/);
  if (e >= 0) t = t.slice(0, e);
  t = t.replace(/\[Illustration[^\]]*\]/g, "");
  // Drop the transcribers' credits and notes that sit between Gutenberg's header and the book itself.
  const paras = t.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter((p) => p && !/^(Produced by|E-text prepared by|Transcriber|\[Transcriber|This file was produced|Updated editions)/i.test(p));
  const w = [];
  const ps = [];
  const hd = [];
  paras.forEach((p) => {
    const h = isHeading(p) ? 1 : 0;
    p.split(" ").forEach((word, k) => { w.push(word); ps.push(k === 0 ? 1 : 0); hd.push(h); });
  });
  return { w, ps, hd };
}

// The HTML of the words [a, b) as a page. The same string is measured and shown, so what fits is exactly what prints.
function pageHtml(T, a, b) {
  const groups = [];
  let cur = null;
  for (let i = a; i < b; i += 1) {
    if (!cur || T.ps[i]) { cur = { h: T.hd[i], cont: !cur && !T.ps[i], w: [] }; groups.push(cur); }
    cur.w.push(T.w[i]);
  }
  // The drop cap belongs to the first real paragraph of prose, not the title lines above it.
  const drop = a === 0 ? groups.findIndex((g) => !g.h && g.w.length >= 15) : -1;
  return groups.map((g, j) => `<p class="${g.h ? "rd-h" : g.cont ? "rd-c" : j === drop ? "rd-first" : ""}">${esc(g.w.join(" "))}</p>`).join("");
}

const cache = new Map();

// Cut the book into pages that exactly fill the text box: grow or shrink the word count until the box just fits.
async function paginate(box, T, key, stop, onProgress) {
  if (cache.has(key)) return cache.get(key);
  const N = T.w.length;
  const fits = (a, b) => { box.innerHTML = pageHtml(T, a, b); return box.scrollHeight <= box.clientHeight; };
  const out = [];
  let s = 0;
  let guess = 150;
  while (s < N) {
    if (stop.current) return null;
    const maxC = N - s;
    let lo = 0;
    let hi = maxC + 1;
    let c = Math.min(guess, maxC);
    for (;;) {
      if (fits(s, s + c)) lo = c; else hi = c;
      if (hi - lo <= 1) break;
      c = hi > maxC ? Math.min(maxC, lo + Math.max(6, lo >> 2)) : (lo + hi) >> 1;
    }
    lo = Math.max(lo, 1);
    out.push({ a: s, b: s + lo });
    s += lo;
    guess = lo;
    if (out.length % 20 === 0) {
      onProgress(s / N);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  cache.set(key, out);
  return out;
}

const themes = {
  paper: { desk: "#1d1410", page: "#f6efdc", fg: "#2b2216", mute: "#8a7a5c", edge: "#d9ccaa", cover: "#5a1d22", gild: "#e8c26b", cap: "#7a2a30" },
  night: { desk: "#06091c", page: "#151b3b", fg: "#e6e2f3", mute: "#8e97c2", edge: "#232c5c", cover: "#101a46", gild: "#c9b8ff", cap: "#c9b8ff" }
};

const Shell = styled(motion.div)`
  background: radial-gradient(ellipse at 50% 40%, ${(p) => p.$t.desk}, #000 140%); bottom: 0; display: flex; flex-direction: column; left: 0; padding-bottom: env(safe-area-inset-bottom); position: fixed; right: 0; top: 0; z-index: 80;
  .rd-bar, .rd-desk, .rd-foot { position: relative; z-index: 1; }
  .rd-leaf { position: relative; }
  .rd-ribbon { background: #c8323c; clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%); height: 46px; position: absolute; right: 18px; top: -2px; width: 16px; z-index: 3; }
  .rd-marks { background: rgba(14, 12, 24, 0.94); border: 1px solid rgba(232, 194, 107, 0.4); border-radius: 14px; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6); max-height: 50vh; max-width: min(420px, 92vw); overflow-y: auto; padding: 6px; position: absolute; right: clamp(10px, 3vw, 24px); top: 58px; z-index: 5; }
  .rd-mk { align-items: center; display: flex; gap: 4px; }
  .rd-mk button { background: none; border: 0; border-radius: 10px; color: #f0e6cc; cursor: pointer; font: inherit; font-size: 0.84rem; line-height: 1.35; min-height: 44px; padding: 6px 10px; text-align: left; }
  .rd-mk button:first-child { flex: 1; } .rd-mk button:hover { background: rgba(255, 255, 255, 0.08); }
  .rd-bar { align-items: center; display: flex; gap: 0.5rem; padding: 0.6rem clamp(10px, 3vw, 24px); }
  .rd-ttl { color: #f0e6cc; flex: 1; font-family: ${display}; font-size: 1rem; font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rd-bar button[aria-pressed="true"] { background: #c8323c; border-color: #c8323c; }
  .rd-bar button { background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(240, 230, 204, 0.35); border-radius: 999px; color: #f0e6cc; cursor: pointer; font: inherit; font-size: 0.9rem; min-height: 44px; min-width: 44px; padding: 0 0.7rem; }
  .rd-desk { align-items: center; display: flex; flex: 1; justify-content: center; min-height: 0; padding: 0 clamp(6px, 2.5vw, 28px); position: relative; }
  .rd-stage { filter: drop-shadow(0 26px 50px rgba(0, 0, 0, 0.6)); position: relative; }
  .rd-measure { left: -99999px; overflow: hidden; pointer-events: none; position: absolute; top: 0; visibility: hidden; }
  .rd-sheet { background: ${(p) => p.$t.page}; overflow: hidden; }
  .rd-leaf { color: ${(p) => p.$t.fg}; display: flex; flex-direction: column; height: 100%; width: 100%; }
  .rd-leaf.l { box-shadow: inset -22px 0 26px -18px rgba(0, 0, 0, 0.3); }
  .rd-leaf.r { box-shadow: inset 22px 0 26px -18px rgba(0, 0, 0, 0.3); }
  .rd-text { font-family: ${BODY}; font-size: ${(p) => p.$size}px; hyphens: auto; line-height: 1.6; overflow: hidden; text-align: ${(p) => (p.$justify ? "justify" : "left")}; -webkit-hyphens: auto; }
  .rd-text p { color: inherit; font-family: inherit; font-size: 1em; line-height: inherit; margin: 0; text-indent: 1.4em; }
  .rd-text p.rd-first, .rd-text p.rd-c { text-indent: 0; }
  .rd-text p.rd-first::first-letter { color: ${(p) => p.$t.cap}; float: left; font-family: ${BODY}; font-size: 3.5em; font-weight: 600; line-height: 0.82; padding: 0.04em 0.09em 0 0; }
  .rd-text p.rd-h { font-family: ${display}; font-weight: 600; letter-spacing: 0.06em; margin: 0.8em 0; text-align: center; text-indent: 0; }
  .rd-folio { color: ${(p) => p.$t.mute}; font-family: ${BODY}; font-size: 0.78rem; height: 30px; padding-top: 6px; text-align: center; }
  .rd-cover { align-items: center; background: ${(p) => p.$t.cover}; border: 1px solid rgba(0, 0, 0, 0.4); box-shadow: inset 0 0 0 7px ${(p) => p.$t.cover}, inset 0 0 0 8px ${(p) => p.$t.gild}99; color: ${(p) => p.$t.gild}; display: flex; flex-direction: column; height: 100%; justify-content: center; padding: 12%; text-align: center; width: 100%; }
  .rd-cover .t { font-family: ${display}; font-size: clamp(1.3rem, 5.4vw, 2rem); font-weight: 600; line-height: 1.15; }
  .rd-cover .a { font-family: ${BODY}; font-size: 0.9rem; letter-spacing: 0.18em; margin-top: 1.1rem; opacity: 0.85; text-transform: uppercase; }
  .rd-cover .o { font-size: 1.4rem; margin: 1.2rem 0 0; opacity: 0.8; }
  .rd-cover.back { opacity: 0.95; }
  .rd-end { align-items: center; color: ${(p) => p.$t.mute}; display: flex; font-family: ${BODY}; font-style: italic; height: 100%; justify-content: center; text-align: center; }
  .rd-load { color: #f0e6cc; font-family: ${BODY}; text-align: center; }
  .rd-retry { background: #f0e6cc; border: 0; border-radius: 999px; color: #2b2216; cursor: pointer; font: inherit; font-weight: 700; min-height: 40px; padding: 0 1.1rem; }
  .rd-load i { background: rgba(255, 255, 255, 0.15); border-radius: 3px; display: block; height: 4px; margin: 0.7rem auto 0; overflow: hidden; width: 160px; }
  .rd-load i b { background: #e8c26b; display: block; height: 100%; }
  .rd-foot { padding: 0.35rem clamp(10px, 3vw, 24px) 0.7rem; }
  .rd-scrub { appearance: none; background: rgba(255, 255, 255, 0.16); border-radius: 999px; cursor: pointer; display: block; height: 6px; margin: 0.2rem 0 0.6rem; width: 100%; }
  .rd-scrub::-webkit-slider-thumb { appearance: none; background: #e8c26b; border: 3px solid #1d1410; border-radius: 50%; height: 22px; width: 22px; }
  .rd-scrub::-moz-range-thumb { background: #e8c26b; border: 3px solid #1d1410; border-radius: 50%; height: 18px; width: 18px; }
  .rd-nav { align-items: center; display: flex; gap: 0.8rem; }
  .rd-info { color: #cbbf9f; flex: 1; font-size: 0.85rem; text-align: center; }
  .rd-nav button { background: #f0e6cc; border: 0; border-radius: 999px; color: #2b2216; cursor: pointer; font: inherit; font-weight: 700; min-height: 46px; padding: 0 1.2rem; }
  .rd-nav button:disabled { opacity: 0.3; }
`;

// Scenery behind the reader: every book gets a scene that suits its story, and it answers each page turn
// (a flash of lightning, a gust of petals, a flutter of bats...). Pure CSS and the Web Animations API, so nothing is downloaded.
const fall = keyframes`0% { opacity: 0; transform: translate3d(0, -12vh, 0) rotate(0deg); } 10% { opacity: 1; } 90% { opacity: 1; } 100% { opacity: 0; transform: translate3d(var(--sx), 112vh, 0) rotate(300deg); }`;
const rainfall = keyframes`0% { opacity: 0; transform: translate3d(0, -12vh, 0) skewX(-12deg); } 10% { opacity: 1; } 100% { opacity: 0.2; transform: translate3d(-40px, 112vh, 0) skewX(-12deg); }`;
const rise = keyframes`0% { opacity: 0; transform: translate3d(0, 108vh, 0); } 15% { opacity: 0.9; } 100% { opacity: 0; transform: translate3d(var(--sx), -12vh, 0); }`;
const drift = keyframes`0% { opacity: 0; transform: translate3d(-12vw, 0, 0); } 10% { opacity: 0.9; } 50% { transform: translate3d(50vw, -9vh, 0); } 90% { opacity: 0.9; } 100% { opacity: 0; transform: translate3d(112vw, 6vh, 0); }`;
const fogmove = keyframes`0% { transform: translate3d(-14%, 0, 0); } 50% { transform: translate3d(14%, -4%, 0); } 100% { transform: translate3d(-14%, 0, 0); }`;
const twinkle = keyframes`0%, 100% { opacity: 0.15; transform: scale(0.7); } 50% { opacity: 1; transform: scale(1.15); }`;
const SCENES = {
  storm: { c: ["#070c16", "#1c2b3d"], glyph: "│", motion: "rain", n: 46, color: "rgba(170, 200, 235, 0.55)", size: [14, 26], burst: "⚡" },
  bats: { c: ["#120208", "#3d0a16"], glyph: "🦇", motion: "drift", n: 8, color: "#fff", size: [18, 30], burst: "🦇" },
  petals: { c: ["#241018", "#58263a"], glyph: "✿", motion: "fall", n: 22, color: "#f6b5c4", size: [12, 24], burst: "✿" },
  snow: { c: ["#0a1626", "#2a4566"], glyph: "❄", motion: "fall", n: 30, color: "#e8f2ff", size: [10, 20], burst: "❄" },
  sea: { c: ["#03111f", "#0b3d5e"], glyph: "○", motion: "rise", n: 26, color: "rgba(190, 230, 255, 0.6)", size: [8, 22], burst: "○" },
  leaves: { c: ["#09190f", "#215030"], glyph: "🍃", motion: "fall", n: 16, color: "#fff", size: [14, 24], burst: "🍃" },
  fog: { c: ["#0f1013", "#2d3036"], glyph: "●", motion: "fog", n: 7, color: "rgba(220, 225, 235, 0.09)", size: [180, 320], burst: "✦" },
  stars: { c: ["#04051a", "#1b1b52"], glyph: "✦", motion: "twinkle", n: 34, color: "#fff4c8", size: [6, 16], burst: "✦" },
  gold: { c: ["#090909", "#2e2610"], glyph: "✦", motion: "twinkle", n: 28, color: "#e6c35a", size: [8, 18], burst: "✦" },
  cards: { c: ["#1b0a2b", "#4a1262"], glyph: "♠", motion: "fall", n: 14, color: "#f0d0ff", size: [16, 28], burst: "♥" },
  letters: { c: ["#18110b", "#3a2a1b"], glyph: "✉︎", motion: "fall", n: 14, color: "#f0e0c0", size: [14, 24], burst: "♥" },
  glyph: { c: ["#140f0c", "#2b1f18"], glyph: "✦", motion: "fall", n: 12, color: "#e8c26b", size: [10, 18], burst: "✦" }
};
const SCENE_OF = { "84": "storm", "768": "storm", "2852": "storm", "345": "bats", "10007": "bats", "43": "fog", "174": "fog", "175": "fog", "1661": "fog", "244": "fog", "1260": "fog", "121": "fog", "1952": "glyph", "696": "bats", "209": "fog", "2147": "bats",
  "1342": "petals", "158": "petals", "161": "petals", "105": "petals", "514": "petals", "60433": "petals", "16182": "petals", "73891": "petals", "35977": "petals", "42078": "petals", "9863": "leaves", "3193": "sea",
  "1399": "snow", "215": "snow", "2701": "sea", "1184": "sea", "120": "sea", "164": "sea", "103": "stars", "205": "leaves", "113": "leaves", "45": "leaves", "11": "cards", "12": "cards", "35": "stars", "36": "stars", "64317": "gold", "135": "fog", "2600": "snow", "2554": "fog", "98": "fog", "1400": "fog", "219": "sea", "160": "petals", "844": "gold", "2591": "leaves", "2680": "stars", "5200": "fog", "33": "fog" };
const SceneBox = styled.div`
  inset: 0; overflow: hidden; pointer-events: none; position: absolute; transition: background 1.2s; z-index: 0;
  i { animation-iteration-count: infinite; animation-timing-function: linear; font-style: normal; line-height: 1; position: absolute; top: 0; will-change: transform, opacity; }
  .rain { animation-name: ${rainfall}; } .fall { animation-name: ${fall}; } .rise { animation-name: ${rise}; } .drift { animation-name: ${drift}; }
  .fog { animation-name: ${fogmove}; animation-timing-function: ease-in-out; border-radius: 50%; filter: blur(46px); } .twinkle { animation-name: ${twinkle}; animation-timing-function: ease-in-out; }
  .flash { background: #cfe2ff; inset: 0; opacity: 0; position: absolute; }
  @media (prefers-reduced-motion: reduce) { i { animation: none; opacity: 0.35; } }
`;
function Scene({ kind, progress, flipKey }) {
  const sc = SCENES[kind] || SCENES.glyph;
  const box = useRef(null);
  const bits = useMemo(() => Array.from({ length: sc.n }, (_, k) => {
    const r = (a) => { const x = Math.sin((k + 1) * a) * 10000; return x - Math.floor(x); };
    return { left: r(12.9898) * 100, delay: -r(78.233) * 18, dur: 9 + r(37.719) * 12, size: sc.size[0] + r(4.1414) * (sc.size[1] - sc.size[0]), sx: `${(r(9.13) - 0.5) * 160}px`, top: r(5.5) * 100 };
  }), [kind]); // eslint-disable-line
  // a burst on every page turn
  useEffect(() => {
    const el = box.current;
    if (!flipKey || !el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (kind === "storm") { const f = el.querySelector(".flash"); if (f) f.animate([{ opacity: 0 }, { opacity: 0.38 }, { opacity: 0.08 }, { opacity: 0.26 }, { opacity: 0 }], { duration: 650 }); }
    const made = [];
    for (let k = 0; k < 12; k += 1) {
      const b = document.createElement("span");
      b.textContent = sc.burst; b.setAttribute("aria-hidden", "true");
      const side = k % 2 ? 1 : -1;
      b.style.cssText = `position:absolute;top:${30 + Math.random() * 40}%;left:${50 + side * (14 + Math.random() * 6)}%;font-size:${16 + Math.random() * 16}px;color:${sc.color};opacity:0`;
      el.appendChild(b); made.push(b);
      b.animate([{ opacity: 0, transform: "translate(0,0) scale(0.6) rotate(0deg)" }, { opacity: 0.95, offset: 0.2 }, { opacity: 0, transform: `translate(${side * (90 + Math.random() * 260)}px, ${(Math.random() - 0.7) * 320}px) scale(1.2) rotate(${(Math.random() - 0.5) * 240}deg)` }], { duration: 1100 + Math.random() * 500, easing: "ease-out" }).onfinish = () => b.remove();
    }
    return () => made.forEach((b) => b.remove());
  }, [flipKey]); // eslint-disable-line
  return (
    <SceneBox ref={box} aria-hidden="true" style={{ background: `linear-gradient(${150 + progress * 60}deg, ${sc.c[0]}, ${sc.c[1]})` }}>
      {bits.map((b, k) => (
        <i key={k} className={sc.motion} style={{ left: `${b.left}%`, top: sc.motion === "fog" || sc.motion === "twinkle" ? `${b.top}%` : 0, fontSize: b.size, color: sc.color, animationDelay: `${b.delay}s`, animationDuration: `${sc.motion === "fog" ? 26 + b.dur : sc.motion === "twinkle" ? 3 + b.dur / 3 : sc.motion === "rain" ? 1.1 + b.dur / 14 : b.dur}s`, "--sx": b.sx, ...(sc.motion === "fog" ? { width: b.size, height: b.size * 0.6, background: sc.color, left: `${b.left - 15}%` } : {}) }}>{sc.motion === "fog" ? "" : sc.glyph}</i>
      ))}
      <div className="flash" />
    </SceneBox>
  );
}

const Sheet = React.forwardRef(function Sheet({ html, n, side, padX, padT, textH, hard, marked, children }, ref) {
  return (
    <div ref={ref} className="rd-sheet" data-density={hard ? "hard" : "soft"}>
      {children || (
        <div className={`rd-leaf ${side}`} style={{ padding: `${padT}px ${padX}px 0` }}>
          <div className="rd-text" lang="en" style={{ height: textH }} dangerouslySetInnerHTML={{ __html: html }} />
          <div className="rd-folio">{n}</div>
          {marked && <i className="rd-ribbon" aria-hidden="true" />}
        </div>
      )}
    </div>
  );
});

function Reader({ book, saved, setSaved, marks, setMarks, onStart, onFinish, onClose }) {
  const [T, setT] = useState(null);
  const [err, setErr] = useState(false);
  const [tries, setTries] = useState(0);
  const [flips, setFlips] = useState(0);
  const [showMarks, setShowMarks] = useState(false);
  const [theme, setTheme] = useLocal("ash-hub-reader-theme2", "paper");
  const [size, setSize] = useLocal("ash-hub-reader-size3", typeof window !== "undefined" && window.innerWidth < 600 ? 18 : 19);
  const [desk, setDesk] = useState(null);
  const [pages, setPages] = useState(null);
  const [prog, setProg] = useState(0);
  const [cur, setCur] = useState(0);
  const deskRef = useRef(null);
  const measureRef = useRef(null);
  const bookRef = useRef(null);
  const tok = useRef((saved[book.id] && saved[book.id].t) || 0);

  // The real size of the reading area decides the page size: one page on a phone, a spread on a wide screen.
  useEffect(() => {
    const el = deskRef.current;
    if (!el) return undefined;
    let timer;
    const read = () => { const cs = getComputedStyle(el); setDesk({ w: Math.floor(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), h: Math.floor(el.clientHeight) }); };
    read();
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(read, 160); });
    ro.observe(el);
    return () => { clearTimeout(timer); ro.disconnect(); };
  }, []);

  useEffect(() => {
    let live = true;
    fetchBook(book).then((t) => live && setT(tokenize(t))).catch(() => live && setErr(true));
    return () => { live = false; };
  }, [book.id, tries]);

  const wide = !!desk && desk.w >= 880;
  const pw = desk ? Math.max(220, Math.floor(Math.min(wide ? desk.w / 2 : desk.w, desk.h / 1.42, 560))) : 0;
  const ph = desk ? Math.floor(Math.min(desk.h, pw * 1.7)) : 0;
  const padX = pw < 420 ? 20 : pw < 520 ? 30 : 42;
  const padT = pw < 420 ? 22 : 34;
  const textW = pw - padX * 2;
  const textH = ph - padT - 34;

  // Set the type: wait for the fonts, then fit words to the box. Re-runs when the size, the screen or the font size changes,
  // and keeps her place by remembering the word she was on rather than the page number.
  useEffect(() => {
    if (!T || !pw || !measureRef.current) return undefined;
    const stop = { current: false };
    setPages(null);
    setProg(0);
    (async () => {
      try { await Promise.all([document.fonts.load(`${size}px Literata`), document.fonts.load(`italic 3em "Bodoni Moda"`), document.fonts.ready]); } catch (e) { /* fall back to the system serif */ }
      if (stop.current) return;
      const out = await paginate(measureRef.current, T, `${book.id}|${size}|${textW}|${textH}`, stop, setProg);
      if (out && !stop.current) {
        let lo = 0;
        for (let k = 0; k < out.length; k += 1) if (out[k].a <= tok.current) lo = k;
        setCur(tok.current > 0 ? lo + 1 : 0);
        setPages(out);
      }
    })();
    return () => { stop.current = true; };
  }, [T, pw, textW, textH, size, book.id]);

  const total = pages ? pages.length + 2 + ((pages.length + 2) % 2) : 0;
  const lib = () => (bookRef.current && bookRef.current.pageFlip ? bookRef.current.pageFlip() : null);
  const onFlip = useCallback((e) => {
    setCur(e.data);
    setFlips((n) => n + 1);
    if (pages && e.data >= 1 && e.data <= pages.length) {
      tok.current = pages[e.data - 1].a;
      setSaved((s) => ({ ...s, [book.id]: { t: tok.current, pct: Math.round((tok.current / T.w.length) * 100) } }));
      if (onStart) onStart(book.id);
      if (onFinish && e.data + (wide ? 1 : 0) >= pages.length) onFinish(book.id);
    }
  }, [pages, T, book.id, wide]); // eslint-disable-line
  const jump = (v) => { setCur(v); const f = lib(); if (f) f.turnToPage(v); };
  useEffect(() => {
    const k = (e) => { const f = lib(); if (e.key === "ArrowRight" && f) f.flipNext(); else if (e.key === "ArrowLeft" && f) f.flipPrev(); else if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);

  const t = themes[theme] || themes.paper;
  const ready = pages && pages.length;
  const pageIdxOf = (tk) => { let lo = 0; if (pages) for (let k = 0; k < pages.length; k += 1) if (pages[k].a <= tk) lo = k; return lo; };
  const curPage = ready && cur >= 1 && cur <= pages.length ? pages[cur - 1] : null;
  const hereMark = curPage ? marks.find((m) => m.t >= curPage.a && m.t < curPage.b) : null;
  const toggleMark = () => {
    if (!curPage) return;
    if (hereMark) setMarks((l) => l.filter((m) => m.t !== hereMark.t));
    else setMarks((l) => [...l, { t: curPage.a, pct: Math.round((curPage.a / T.w.length) * 100), text: `${T.w.slice(curPage.a, curPage.a + 9).join(" ")}…` }]);
  };
  const goMark = (m) => { jump(pageIdxOf(m.t) + 1); setShowMarks(false); };
  const sceneKind = SCENE_OF[book.id] || (book.shelf === "letters" ? "letters" : "glyph");
  // Only the pages near the open one carry text, so a 900-page book stays light; the rest are blank until she turns near them.
  const near = (idx) => Math.abs(idx - cur) <= 6;
  const leaves = ready ? [
    <Sheet key="front" hard>
      <div className="rd-cover"><div className="t">{book.title}</div><div className="a">{book.author}</div><div className="o">✦</div></div>
    </Sheet>,
    ...pages.map((p, k) => (
      <Sheet key={k} marked={marks.some((m) => m.t >= p.a && m.t < p.b)} n={k + 1} side={(k + 1) % 2 === 1 ? "l" : "r"} padX={padX} padT={padT} textH={textH} html={near(k + 1) ? pageHtml(T, p.a, p.b) : ""} />
    )),
    ...((pages.length + 2) % 2 === 1 ? [<Sheet key="blank"><div className="rd-end">·</div></Sheet>] : []),
    <Sheet key="back" hard>
      <div className="rd-cover back"><div className="o">✦</div><div className="a">The end</div></div>
    </Sheet>
  ] : [];
  const info = !ready ? "" : cur === 0 ? "Tap or drag the page to turn it" : cur > pages.length ? "The end" : `Page ${cur} of ${pages.length} · ${Math.round((pages[cur - 1].a / T.w.length) * 100)}%`;
  return createPortal(
    <Shell $t={t} $size={size} $justify={pw >= 480} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} role="dialog" aria-label={`Reading ${book.title}`}>
      <Scene kind={sceneKind} progress={ready ? Math.min(1, cur / Math.max(1, pages.length)) : 0} flipKey={flips} />
      <div className="rd-bar">
        <span className="rd-ttl">{book.title}</span>
        <button type="button" aria-label="Smaller text" onClick={() => setSize((s) => Math.max(14, s - 1))}>A−</button>
        <button type="button" aria-label="Larger text" onClick={() => setSize((s) => Math.min(30, s + 1))}>A+</button>
        <button type="button" aria-label="Switch page colour" onClick={() => setTheme((x) => (x === "paper" ? "night" : "paper"))}>{theme === "paper" ? "☾" : "☀"}</button>
        <button type="button" aria-label={hereMark ? "Remove the bookmark on this page" : "Bookmark this page"} aria-pressed={!!hereMark} disabled={!curPage} onClick={toggleMark}>🔖</button>
        <button type="button" aria-label="Show my bookmarks" aria-expanded={showMarks} disabled={!marks.length} onClick={() => setShowMarks((v) => !v)}>{marks.length}</button>
        <button type="button" onClick={onClose}>Close</button>
      </div>
      {showMarks && (
        <div className="rd-marks" role="list">
          {[...marks].sort((a, b) => a.t - b.t).map((m) => (
            <div className="rd-mk" role="listitem" key={m.t}>
              <button type="button" onClick={() => goMark(m)}>Page {pageIdxOf(m.t) + 1} · {m.pct}% — {m.text}</button>
              <button type="button" aria-label="Remove this bookmark" onClick={() => setMarks((l) => l.filter((x) => x.t !== m.t))}>×</button>
            </div>
          ))}
        </div>
      )}
      <div className="rd-desk" ref={deskRef}>
        {pw > 0 && <div className="rd-measure rd-text" ref={measureRef} style={{ height: textH, width: textW }} aria-hidden="true" />}
        {err && <p className="rd-load">The book didn't load. Check your connection, then <button type="button" className="rd-retry" onClick={() => { setErr(false); setTries((n) => n + 1); }}>try again</button>.</p>}
        {!err && !ready && <p className="rd-load">Setting the type…<i><b style={{ width: `${Math.round(prog * 100)}%` }} /></i></p>}
        {ready && (
          <Suspense fallback={<p className="rd-load">Opening…</p>}>
            <div className="rd-stage" style={{ height: ph, width: wide ? pw * 2 : pw }}>
              <FlipBook
                key={`${pw}x${ph}x${size}x${pages.length}`}
                ref={bookRef}
                width={pw} height={ph} size="fixed" minWidth={pw} maxWidth={pw} minHeight={ph} maxHeight={ph}
                showCover usePortrait startPage={cur} startZIndex={0} autoSize={false} drawShadow maxShadowOpacity={0.5} showPageCorners
                flippingTime={900} mobileScrollSupport={false} swipeDistance={18} clickEventForward={false} useMouseEvents disableFlipByClick={false}
                className="" style={{}} onFlip={onFlip}
              >
                {leaves}
              </FlipBook>
            </div>
          </Suspense>
        )}
      </div>
      <div className="rd-foot">
        <input className="rd-scrub" type="range" min={0} max={Math.max(total - 1, 0)} value={Math.min(cur, Math.max(total - 1, 0))} disabled={!ready} onChange={(e) => jump(Number(e.target.value))} aria-label="Jump to a page" />
        <div className="rd-nav">
          <button type="button" disabled={!ready || cur === 0} onClick={() => lib() && lib().flipPrev()}>← Back</button>
          <span className="rd-info">{info}</span>
          <button type="button" disabled={!ready || cur >= total - 1} onClick={() => lib() && lib().flipNext()}>Next →</button>
        </div>
      </div>
    </Shell>,
    document.body
  );
}

// Every book gets a look of its own: cloth colour, a motif and a short spine title, chosen to feel like the story.
const NEUTRAL = { bg: "linear-gradient(90deg,#4a2f20,#5e3b27 40%,#3e2619)", fg: "#f0e2c4", band: "#c9a05a", mark: "✦" };
const LOOK = {
  "1952": { short: "Yellow Wallpaper", bg: "repeating-linear-gradient(90deg,#c9a62b 0 6px,#b08f1d 6px 8px,#c9a62b 8px 14px,#9c7f18 14px 15px)", fg: "#2f2204", band: "#6b5610", mark: "❋" },
  "43": { short: "Jekyll & Hyde", bg: "linear-gradient(180deg,#e9e1cf 0 48%,#10130f 48%)", fg: "#1c241b", fg2: "#e9e1cf", band: "#6a7a5a", mark: "◐" },
  "10007": { short: "Carmilla", bg: "linear-gradient(90deg,#3a0610,#5c0d1b 50%,#2c040c)", fg: "#e8c26b", band: "#e8c26b", mark: "♱" },
  "84": { short: "Frankenstein", bg: "linear-gradient(90deg,#1d2a2a,#31443f 50%,#1a2524)", fg: "#cfe8d8", band: "#8fd0b0", mark: "⚡︎" },
  "345": { short: "Dracula", bg: "linear-gradient(90deg,#0a0507,#1b070b 50%,#070304)", fg: "#e23b4a", band: "#8c1620", mark: "✠" },
  "205": { short: "Walden", bg: "linear-gradient(180deg,#2f5a37,#1f3f28 70%,#2a6a78)", fg: "#e6f0d4", band: "#9fcf8f", mark: "❦" },
  "174": { short: "Dorian Gray", bg: "linear-gradient(90deg,#2a1240,#43206a 50%,#230e37)", fg: "#f1d98a", band: "#f1d98a", mark: "❖" },
  "1342": { short: "Pride & Prejudice", bg: "linear-gradient(90deg,#e7c0c4,#f1d3d2 50%,#dca9b0)", fg: "#5c2430", band: "#a8505f", mark: "❀" },
  "1260": { short: "Jane Eyre", bg: "linear-gradient(90deg,#3b3a40,#55525a 50%,#2f2e34)", fg: "#f4c98a", band: "#e0904a", mark: "✺" },
  "768": { short: "Wuthering Heights", bg: "linear-gradient(90deg,#2a2640,#413a63 50%,#221f36)", fg: "#d6c9f2", band: "#8d7fc4", mark: "☁︎" },
  "1400": { short: "Great Expectations", bg: "linear-gradient(90deg,#1c3a30,#2a5645 50%,#17302a)", fg: "#e8dcb0", band: "#c9b266", mark: "◷" },
  "98": { short: "Two Cities", bg: "linear-gradient(180deg,#1f3b82 0 33%,#f1ece0 33% 66%,#b3262e 66%)", fg: "#151515", band: "#151515", mark: "⚜︎" },
  "2554": { short: "Crime & Punishment", bg: "linear-gradient(90deg,#26282c,#3a3d44 50%,#1f2125)", fg: "#e9e6df", band: "#b3262e", mark: "✕" },
  "28054": { short: "Karamazov", bg: "linear-gradient(90deg,#3a2414,#5a381c 50%,#2e1c10)", fg: "#f0d48a", band: "#f0d48a", mark: "☦︎" },
  "1399": { short: "Anna Karenina", bg: "linear-gradient(90deg,#7a1522,#9d1f30 50%,#650f1b)", fg: "#f4efe6", band: "#f4efe6", mark: "❄︎" },
  "2600": { short: "War and Peace", bg: "linear-gradient(90deg,#14233f,#1f3560 50%,#101c33)", fg: "#e6c97a", band: "#e6c97a", mark: "⚔︎" },
  "1184": { short: "Monte Cristo", bg: "linear-gradient(180deg,#0e3a5c,#0a2a45)", fg: "#f0d48a", band: "#f0d48a", mark: "♛" },
  "135": { short: "Les Misérables", bg: "linear-gradient(90deg,#3c4a5c,#566a80 50%,#33404f)", fg: "#f4efe6", band: "#c8323c", mark: "✦" },
  "2701": { short: "Moby-Dick", bg: "linear-gradient(180deg,#0b2742,#0f3a63 60%,#0a2038)", fg: "#f1f4f6", band: "#cfe3f0", mark: "⚓︎" },
  "64317": { short: "Great Gatsby", bg: "linear-gradient(90deg,#08090b,#14161a 50%,#08090b)", fg: "#e6c35a", band: "#e6c35a", mark: "◈" },
  "2852": { short: "Baskervilles", bg: "linear-gradient(180deg,#8c9a8c,#566656 60%,#2e3a30)", fg: "#10170f", band: "#10170f", mark: "☾" },
  "5200": { short: "The Metamorphosis", bg: "linear-gradient(90deg,#4a3a1c,#6a5226 50%,#3c2f16)", fg: "#e6d3a0", band: "#a8884a", mark: "❈" },
  "2680": { short: "Meditations", bg: "linear-gradient(90deg,#d9d2c3,#ece6d8 50%,#c9c1b0)", fg: "#3a3428", band: "#8a806a", mark: "☉" },
  "60433": { short: "Fanny Brawne", bg: "linear-gradient(90deg,#bcd2e6,#d7e5f2 50%,#a9c2da)", fg: "#1e3552", band: "#4d7098", mark: "✎", font: "hand" },
  "35977": { short: "Abelard & Heloise", bg: "linear-gradient(90deg,#e3cf9f,#efdfb4 50%,#d2bb84)", fg: "#5a1d22", band: "#8a2a30", mark: "✉︎", font: "hand" },
  "16182": { short: "Browning I", bg: "linear-gradient(90deg,#8a1f3a,#a8304f 50%,#741830)", fg: "#f6dfe3", band: "#f6dfe3", mark: "❦", font: "hand" },
  "great-letters": { short: "Great Letters", bg: "linear-gradient(90deg,#ecdfc0,#f6ecd2 50%,#e0cfa6)", fg: "#b3262e", band: "#b3262e", mark: "✉︎", font: "hand" },
  "73891": { short: "Browning II", bg: "linear-gradient(90deg,#8a1f3a,#a8304f 50%,#741830)", fg: "#f6dfe3", band: "#f6dfe3", mark: "❦", font: "hand" },
  "42078": { short: "Austen's Letters", bg: "linear-gradient(90deg,#efd3d6,#f6e2e0 50%,#e3bcc2)", fg: "#5c2430", band: "#a8505f", mark: "✉︎", font: "hand" },
  "3193": { short: "Twain's Letters", bg: "linear-gradient(90deg,#1d4a44,#2b6a62 50%,#18403b)", fg: "#f1ead2", band: "#e6d9a8", mark: "✎", font: "hand" },
  "9863": { short: "Burns's Letters", bg: "repeating-linear-gradient(90deg,#8a1c1c 0 8px,#1d4a2a 8px 12px,#8a1c1c 12px 20px,#111a33 20px 23px)", fg: "#fbf1d4", band: "#e6c470", mark: "❁", font: "hand" }
};
const PALETTES = [["#1f3b4d", "#f0e2c4", "#d8b66a"], ["#4a1f2b", "#f2d9c4", "#e0a15a"], ["#2f4a2f", "#eef0d8", "#c8d08a"], ["#3b2f5c", "#efe6ff", "#c4b0f0"], ["#5a3a1c", "#f6e6c6", "#d9a45a"], ["#1c2f2f", "#d8f0e8", "#7fcfb4"], ["#6a2a22", "#fbe9d8", "#f0b27a"], ["#25304a", "#e6ecff", "#9fb4f0"]];
const MARKS = ["✦", "❦", "❖", "☙", "✿", "♣", "✧", "❂"];
const SHORT = { "11": "Wonderland", "12": "Looking-Glass", "120": "Treasure Island", "35": "Time Machine", "36": "War of the Worlds", "514": "Little Women", "158": "Emma", "161": "Sense & Sensibility", "105": "Persuasion", "121": "Northanger Abbey", "1661": "Sherlock Holmes", "244": "Study in Scarlet", "33": "Scarlet Letter", "219": "Heart of Darkness", "209": "Turn of the Screw", "175": "The Phantom", "164": "20,000 Leagues", "103": "80 Days", "113": "Secret Garden", "160": "The Awakening", "696": "Otranto", "2147": "Edgar Allan Poe", "844": "Being Earnest", "45": "Green Gables", "215": "Call of the Wild", "2591": "Grimm", "1322": "Leaves of Grass" };
const look = (b) => {
  if (LOOK[b.id]) return { ...NEUTRAL, ...LOOK[b.id] };
  const h = hash(b.id);
  const [c, fg, band] = PALETTES[h % PALETTES.length];
  return { ...NEUTRAL, short: SHORT[b.id], bg: `linear-gradient(90deg, ${c}, color-mix(in srgb, ${c} 80%, white) 50%, ${c})`, fg, band, mark: MARKS[(h >> 3) % MARKS.length] };
};
const hash = (id) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) >>> 0;

const flicker = keyframes`0%,100% { transform: scale(1, 1) translateX(0); opacity: 1; } 30% { transform: scale(0.92, 1.08) translateX(-0.5px); opacity: 0.9; } 60% { transform: scale(1.06, 0.95) translateX(0.6px); opacity: 1; }`;

const Case = styled.div`
  clear: both; display: flow-root; position: relative; width: 100%;
  .bk-frame { background: linear-gradient(90deg, #2b190e, #4c301c 5%, #3a2314 95%, #24130a); border-radius: 12px 12px 4px 4px; box-shadow: 0 40px 80px rgba(0, 0, 0, 0.6), inset 0 0 0 1px rgba(255, 255, 255, 0.07); padding: 0 18px; }
  .bk-cornice { background: linear-gradient(180deg, #7a4d2b, #55341d 60%, #2f1b0e); border-radius: 8px 8px 0 0; box-shadow: 0 8px 14px rgba(0, 0, 0, 0.5), inset 0 2px 0 rgba(255, 255, 255, 0.22); height: 30px; margin: 0 -24px; position: relative; }
  .bk-cornice::after { background: linear-gradient(90deg, transparent, rgba(232, 194, 107, 0.5), transparent); bottom: 7px; content: ""; height: 1px; left: 10%; position: absolute; right: 10%; }
  .bk-back { background: radial-gradient(110% 80% at 50% 0%, rgba(255, 196, 120, 0.12), transparent 62%), repeating-linear-gradient(90deg, #1d110a 0 54px, #22150d 54px 56px), #1a0f09; box-shadow: inset 0 26px 40px rgba(0, 0, 0, 0.7), inset 18px 0 30px rgba(0, 0, 0, 0.55), inset -18px 0 30px rgba(0, 0, 0, 0.55); padding: 0 clamp(10px, 2.4vw, 30px); }
  .bk-row { align-items: flex-end; display: flex; gap: 3px; padding-top: 38px; position: relative; }
  .bk-plank { background: repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.06) 0 3px, transparent 3px 11px), linear-gradient(180deg, #b0763f, #80522b 40%, #55341c 80%, #3a2313); box-shadow: 0 18px 26px rgba(0, 0, 0, 0.6), inset 0 3px 0 rgba(255, 255, 255, 0.28), inset 0 -2px 0 rgba(0, 0, 0, 0.4); height: 28px; margin: 0 calc(-1 * clamp(10px, 2.4vw, 30px)); position: relative; z-index: 2; }
  .bk-scroll { overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
  .bk-scroll::-webkit-scrollbar { display: none; }
  .bk-inner { min-width: max-content; }
  .bk-scroll .bk-plank { margin: 0; }
  .bk-tag { align-items: center; align-self: flex-end; background: linear-gradient(90deg, #b88a3c, #e6c470 45%, #a07424); border-radius: 2px; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.4), 3px 0 8px rgba(0, 0, 0, 0.4); color: #2a1a06; display: flex; flex: none; font-size: 0.62rem; font-weight: 700; justify-content: center; letter-spacing: 0.22em; margin: 0 6px; padding: 14px 0; text-transform: uppercase; width: 28px; writing-mode: vertical-rl; }
  .bk-decor { align-self: flex-end; flex: 1; display: flex; justify-content: flex-end; align-items: flex-end; min-width: 0; gap: 18px; padding-right: 8px; }
  .bk-candle { position: relative; width: 26px; }
  .bk-candle .bk-wax { background: linear-gradient(90deg, #d8cdb0, #f6efdc 45%, #c5b894); border-radius: 3px 3px 1px 1px; height: 58px; margin-top: 30px; }
  .bk-candle .bk-flame { animation: ${flicker} 1.7s ease-in-out infinite; background: radial-gradient(ellipse at 50% 75%, #fff6c8, #ffbf47 45%, rgba(255, 140, 40, 0) 72%); border-radius: 50% 50% 50% 50% / 62% 62% 38% 38%; height: 28px; left: 7px; position: absolute; top: 0; transform-origin: 50% 90%; width: 12px; }
  .bk-candle .bk-glow { background: radial-gradient(circle, rgba(255, 190, 90, 0.34), transparent 66%); height: 190px; left: -82px; pointer-events: none; position: absolute; top: -70px; width: 190px; }
  .bk-stack { display: flex; flex-direction: column; gap: 2px; }
  .bk-stack i { border-radius: 2px 3px 3px 2px; box-shadow: inset 0 3px 5px rgba(255, 255, 255, 0.2), inset 0 -3px 5px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(0, 0, 0, 0.35); display: block; height: 26px; }
  .bk-plant { align-items: center; display: flex; flex-direction: column; position: relative; width: 74px; }
  .bk-plant .bk-lf { background: linear-gradient(135deg, #5aa25a, #2f6a3a); border-radius: 0 100% 0 100%; height: 44px; position: absolute; width: 22px; }
  .bk-plant .bk-pot { background: linear-gradient(90deg, #8a3b25, #b5532f 50%, #75301f); border-radius: 3px 3px 10px 10px; height: 38px; margin-top: 44px; width: 46px; }
  .bk-mini { display: grid; gap: 0; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .bk-mini .bk-cell { min-width: 0; }
  .bk-mini .bk-cell + .bk-cell { border-left: 6px solid #3a2314; box-shadow: inset 6px 0 10px rgba(0, 0, 0, 0.35); }
  .bk-mini.bk-stack1 { grid-template-columns: minmax(0, 1fr); }
  .bk-mini.bk-stack1 .bk-cell + .bk-cell { border-left: 0; box-shadow: none; }
  .bk-ghost { border: 1px dashed rgba(232, 194, 107, 0.28); border-radius: 3px; box-sizing: border-box; }
  .bk-mine { transition: background 0.2s; }
  .bk-mine.bk-over { background: rgba(232, 194, 107, 0.1); outline: 1px dashed rgba(232, 194, 107, 0.6); outline-offset: -3px; }
  .bk-back.bk-over { outline: 2px dashed rgba(232, 194, 107, 0.5); outline-offset: -8px; }
  .bk-empty { align-self: center; color: rgba(240, 230, 204, 0.4); font-size: 0.85rem; font-style: italic; padding-left: 12px; }
`;

const Spine = styled(motion.button)`
  background: ${(p) => p.$l.bg}, repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.04) 0 1px, transparent 1px 3px); border: 0; border-radius: 3px 3px 2px 2px; box-shadow: inset 4px 0 6px rgba(255, 255, 255, 0.2), inset -4px 0 7px rgba(0, 0, 0, 0.5), 7px 0 12px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(0, 0, 0, 0.4); color: ${(p) => p.$l.fg}; cursor: pointer; display: flex; flex: none; flex-direction: column; align-items: center; justify-content: space-between; height: ${(p) => p.$h}px; overflow: hidden; padding: 0 0 12px; position: relative; transform: rotate(${(p) => p.$lean}deg); transform-origin: bottom left; width: ${(p) => p.$w}px;
  &::before { background: linear-gradient(90deg, rgba(255, 255, 255, 0.22), transparent 22%, transparent 66%, rgba(0, 0, 0, 0.38)); content: ""; inset: 0; pointer-events: none; position: absolute; }
  .bk-cap { background: rgba(0, 0, 0, 0.32); display: block; height: 9px; width: 100%; }
  .bk-band { background: ${(p) => p.$l.band}; box-shadow: 0 1px 0 rgba(255, 255, 255, 0.25), 0 -1px 0 rgba(0, 0, 0, 0.35); display: block; height: 4px; margin: 7px 0; width: 78%; }
  .bk-mk { color: ${(p) => p.$l.fg2 || p.$l.fg}; font-size: ${(p) => Math.round(p.$w * 0.4)}px; line-height: 1; margin-top: 4px; }
  .bk-tt { color: ${(p) => p.$l.fg2 || p.$l.fg}; flex: 1; font-family: ${(p) => (p.$l.font === "hand" ? hand : display)}; font-size: ${(p) => p.$fs}px; font-weight: 600; letter-spacing: 0.02em; line-height: 1.25; margin: 6px 0; max-width: 100%; overflow: hidden; text-align: center; text-orientation: mixed; white-space: nowrap; text-shadow: 0 1px 0 rgba(0, 0, 0, 0.35); writing-mode: vertical-rl; }
  .bk-au { color: ${(p) => p.$l.fg}; font-size: 0.62rem; letter-spacing: 0.16em; opacity: 0.85; text-transform: uppercase; writing-mode: vertical-rl; }
  .bk-rib { background: #c8323c; border-radius: 0 0 2px 2px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5); height: 32px; position: absolute; right: 8px; top: 9px; width: 8px; z-index: 2; }
  &:focus-visible { outline: 2px solid #e8c26b; outline-offset: 2px; }
`;

const Backdrop = styled(motion.div)`
  align-items: center; background: rgba(5, 3, 6, 0.72); backdrop-filter: blur(6px); display: flex; inset: 0; justify-content: center; padding: 16px; position: fixed; z-index: 70;
  .panel { align-items: center; background: #1d130d; border: 1px solid rgba(232, 194, 107, 0.25); border-radius: 14px; box-shadow: 0 40px 90px rgba(0, 0, 0, 0.7); color: #f0e6cc; display: flex; gap: clamp(18px, 4vw, 40px); max-height: 92vh; max-width: 720px; overflow-y: auto; padding: clamp(18px, 4vw, 34px); width: 100%; }
  .cover { aspect-ratio: 2 / 3; background: ${(p) => p.$l.bg}; border-radius: 3px 8px 8px 3px; box-shadow: inset 10px 0 12px -6px rgba(0, 0, 0, 0.55), inset 0 0 0 1px rgba(0, 0, 0, 0.3), 0 24px 44px rgba(0, 0, 0, 0.6); color: ${(p) => p.$l.fg}; flex: none; overflow: hidden; position: relative; width: clamp(150px, 30vw, 220px); }
  .cover::before { border: 1px solid ${(p) => p.$l.band}; border-radius: 2px; content: ""; inset: 14px 12px 14px 22px; opacity: 0.7; position: absolute; }
  .cover .in { align-items: center; display: flex; flex-direction: column; height: 100%; justify-content: center; padding: 12% 14% 12% 20%; position: relative; text-align: center; }
  .cover .m { font-size: 2rem; line-height: 1; margin-bottom: 0.8rem; }
  .cover .t { color: ${(p) => p.$l.fg2 || p.$l.fg}; font-family: ${(p) => (p.$l.font === "hand" ? hand : display)}; font-size: clamp(1.05rem, 3.2vw, 1.45rem); font-weight: 600; line-height: 1.15; }
  .cover .a { font-size: 0.66rem; letter-spacing: 0.18em; margin-top: 0.9rem; opacity: 0.85; text-transform: uppercase; }
  .info { flex: 1; min-width: 0; }
  .info h3 { color: #f4ead0; font-family: ${display}; font-size: 1.4rem; margin: 0.2rem 0 0.4rem; }
  .info p { color: #d8ccaf; line-height: 1.55; margin: 0 0 0.7rem; }
  .info .meta { color: #a89c80; font-size: 0.85rem; }
  .info .acts { align-items: center; display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1rem; }
  .info .go { align-items: center; background: linear-gradient(135deg, #f7b2a8, #e8707e); border: 0; border-radius: 999px; box-shadow: 0 8px 22px rgba(232, 112, 126, 0.35); color: #3a1218; cursor: pointer; display: inline-flex; font: inherit; font-weight: 700; min-height: 46px; padding: 0 1.5rem; text-decoration: none; }
  .info .chips { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.6rem; }
  .info .chips button { background: none; border: 1px solid rgba(240, 230, 204, 0.3); border-radius: 999px; color: #d8ccaf; cursor: pointer; font: inherit; font-size: 0.82rem; min-height: 38px; padding: 0 0.85rem; }
  .info .chips button.on { background: #e8c26b; border-color: #e8c26b; color: #2a1a06; font-weight: 700; }
  @media (max-width: 560px) { .info .chips { justify-content: center; } }
  .info .x { background: none; border: 1px solid rgba(240, 230, 204, 0.35); border-radius: 999px; color: #f0e6cc; cursor: pointer; font: inherit; min-height: 44px; padding: 0 1.1rem; }
  @media (max-width: 560px) { .panel { flex-direction: column; text-align: center; } .info .acts { justify-content: center; } }
`;

const PLACES = [["reading", "Reading now"], ["next", "Up next"], ["done", "Finished"], ["library", "Put back"]];

function BookSheet({ b, saved, at, onPlace, onRead, onClose }) {
  const l = look(b);
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const sv = saved[b.id];
  return createPortal(
    <Backdrop $l={l} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="panel" role="dialog" aria-label={b.title} initial={{ y: 40, opacity: 0, rotateX: 12 }} animate={{ y: 0, opacity: 1, rotateX: 0 }} exit={{ y: 30, opacity: 0 }} transition={{ type: "spring", stiffness: 240, damping: 24 }} onClick={(e) => e.stopPropagation()}>
        <div className="cover"><div className="in"><div className="m">{l.mark}</div><div className="t">{b.title}</div><div className="a">{b.author}</div></div></div>
        <div className="info">
          <Eyebrow>{b.author}{b.year ? ` · ${b.year}` : ""}</Eyebrow>
          <h3>{b.title}</h3>
          <p>{b.why}</p>
          <p className="meta">{b.mins ? `About ${b.mins >= 120 ? `${Math.round(b.mins / 60)} hours` : `${b.mins} minutes`}` : ""}{sv && sv.pct ? ` · ${sv.pct}% read` : ""}</p>
          <div className="chips" role="group" aria-label="Move this book">
            {PLACES.map(([key, label]) => <button key={key} type="button" className={at === key ? "on" : ""} aria-pressed={at === key} onClick={() => onPlace(key)}>{label}</button>)}
          </div>
          <div className="acts">
            <button className="go" type="button" onClick={() => onRead(b)}>{sv && sv.t ? "Continue reading" : "Read"}</button>
            <button className="x" type="button" onClick={onClose}>Close</button>
          </div>
        </div>
      </motion.div>
    </Backdrop>,
    document.body
  );
}

// Her private copy: it lives in the private ash-private bucket and the shelf shows it only on a device that has the key (or the git-ignored local file).
const PRIVATE_BOOK = { id: "great-letters", private: true, v: 4, // bump v when the text is replaced, so devices do not keep an old cached copy
   shelf: "letters", title: "A Treasury of the World's Great Letters", author: "M. Lincoln Schuster", year: 1940, mins: 575, why: "The big 1940 anthology of letters from ancient days to his own time, with Schuster's notes on who wrote them and why. Her private copy: it opens only on devices that have the key." };
const BY_ID = Object.fromEntries([...books, PRIVATE_BOOK].map((b) => [b.id, b]));
const PERSONAL = [["reading", "Reading now"], ["next", "Up next"], ["done", "Finished"]];

const GROUPS = [{ key: "books", label: "Gothic & wild" }, { key: "classics", label: "Classics" }, { key: "letters", label: "Letters" }];

// Size a spine from its book: thicker for longer books, a little variety in height, the odd one leaning.
function dims(b, k) {
  const h = hash(b.id);
  const title = look(b).short || b.title;
  const w = Math.round((48 + Math.min(40, (b.mins || 150) / 16) + (h % 6)) * k);
  const ht = Math.round((296 + (h % 6) * 12) * k);
  // Room left for the title once the caps, bands, motif and author are placed; the font shrinks to fit, it never wraps.
  const room = ht - 9 - 30 - (w * 0.4 + 8) - (b.author.split(" ").pop().length * 9 + 14) - 26;
  const fs = Math.max(10, Math.min(Math.round(17 * (k < 1 ? 0.92 : 1)), Math.floor(room / (title.length * 0.6))));
  return { w, ht, fs, lean: h % 11 === 0 ? 6 : 0 };
}

const Decor = ({ n, k }) => {
  if (n % 3 === 0) return <div className="bk-candle" style={{ transform: `scale(${k})`, transformOrigin: "bottom right" }}><div className="bk-glow" /><div className="bk-flame" /><div className="bk-wax" /></div>;
  if (n % 3 === 1) return (
    <div className="bk-stack" style={{ transform: `scale(${k})`, transformOrigin: "bottom right" }}>
      <i style={{ background: LOOK["2701"].bg, width: 128 }} /><i style={{ background: LOOK["1342"].bg, marginLeft: 10, width: 112 }} /><i style={{ background: LOOK["1260"].bg, marginLeft: 4, width: 120 }} />
    </div>
  );
  return (
    <div className="bk-plant" style={{ transform: `scale(${k})`, transformOrigin: "bottom right" }}>
      <span className="bk-lf" style={{ left: 12, top: 4, transform: "rotate(-38deg)" }} /><span className="bk-lf" style={{ left: 26, top: -8, transform: "rotate(8deg)" }} /><span className="bk-lf" style={{ left: 40, top: 6, transform: "rotate(48deg)" }} /><div className="bk-pot" />
    </div>
  );
};

// One spine: the same face on the shelf, in the lifted drag copy and everywhere else.
function SpineBtn({ b, k, started, lifted, onOpen }) {
  const l = look(b);
  const d = dims(b, k);
  const title = l.short || b.title;
  return (
    <Spine type="button" $l={l} $w={d.w} $h={d.ht} $fs={d.fs} $lean={lifted ? -3 : d.lean}
      style={lifted ? { boxShadow: "0 30px 40px rgba(0, 0, 0, 0.55), inset 4px 0 6px rgba(255, 255, 255, 0.2), inset -4px 0 7px rgba(0, 0, 0, 0.5)", cursor: "grabbing" } : undefined}
      whileHover={lifted ? undefined : { y: -18 }} whileTap={lifted ? undefined : { scale: 0.97 }} transition={{ type: "spring", stiffness: 320, damping: 20 }}
      onClick={onOpen} aria-label={`${b.title} by ${b.author}`}>
      <i className="bk-cap" />
      <i className="bk-band" />
      <span className="bk-mk" aria-hidden="true">{l.mark}</span>
      <span className="bk-tt">{title}</span>
      <span className="bk-au">{b.author.split(" ").pop()}</span>
      <i className="bk-band" />
      {started && <i className="bk-rib" aria-hidden="true" />}
    </Spine>
  );
}

// Library books can be picked up; the whole library is the drop zone that puts them back.
function LibSpine({ b, k, started, onOpen }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: b.id, data: { k } });
  return (
    <div ref={setNodeRef} {...listeners} style={{ alignSelf: "flex-end", flex: "none", opacity: isDragging ? 0.25 : 1, touchAction: "manipulation" }}>
      <SpineBtn b={b} k={k} started={started} onOpen={onOpen} />
    </div>
  );
}

// Books on her own shelves can also be reordered by dragging along the shelf.
function ShelfSpine({ b, k, started, onOpen }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: b.id, data: { k } });
  return (
    <div ref={setNodeRef} {...listeners} style={{ alignSelf: "flex-end", flex: "none", opacity: isDragging ? 0.25 : 1, touchAction: "manipulation", transform: CSS.Translate.toString(transform), transition }}>
      <SpineBtn b={b} k={k} started={started} onOpen={onOpen} />
    </div>
  );
}

// Where a library book was taken from: a dashed outline the same size, so putting it back is obvious.
function Ghost({ b, k }) {
  const d = dims(b, k);
  return <div className="bk-ghost" aria-hidden="true" style={{ alignSelf: "flex-end", flex: "none", height: d.ht, width: d.w }} />;
}

function MyShelf({ id, label, ids, k, narrow, saved, onOpen }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const tall = Math.round(356 * k) + 38;
  return (
    <div className="bk-cell">
      <div className="bk-scroll">
        <div className="bk-inner">
        <div ref={setNodeRef} className={`bk-row bk-mine${isOver ? " bk-over" : ""}`} style={{ minHeight: tall }}>
          <div className="bk-tag" style={{ height: Math.max(120, Math.round(170 * k)) }}>{label}</div>
          <SortableContext items={ids} strategy={horizontalListSortingStrategy}>
            {ids.map((bid) => <ShelfSpine key={bid} b={BY_ID[bid]} k={k} started={!!(saved[bid] && saved[bid].t > 0)} onOpen={() => onOpen(BY_ID[bid])} />)}
          </SortableContext>
          {!ids.length && <span className="bk-empty">Drag a book here</span>}
        </div>
        <div className="bk-plank" />
        </div>
      </div>
    </div>
  );
}

function LibZone({ innerRef, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: "library" });
  return <div className={`bk-back${isOver ? " bk-over" : ""}`} ref={(n) => { setNodeRef(n); innerRef.current = n; }}>{children}</div>;
}

const collide = (args) => { const hits = pointerWithin(args); return hits.length ? hits : rectIntersection(args); };

export default function Books() {
  const [open, setOpen] = useState(null);
  const [pick, setPick] = useState(null);
  const [active, setActive] = useState(null);
  const [saved, setSaved] = useLocal("ash-hub-reader-v3", {});
  const [allMarks, setAllMarks] = useLocal("ash-hub-bookmarks-v1", {});
  const [shelves, setShelves] = useLocal("ash-hub-shelves-v1", { reading: [], next: [], done: [] });
  const [hasPrivate, setHasPrivate] = useState(false);
  useEffect(() => {
    let live = true;
    // The key link stores the key on this device; otherwise the book shows only where the private file exists locally.
    const m = /(?:^|[#&])key=([^&]+)/.exec(window.location.hash || "");
    if (m) {
      try { window.localStorage.setItem(KEY_NAME, decodeURIComponent(m[1])); } catch (e) { /* ignore */ }
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    if (readKey()) setHasPrivate(true);
    else fetch(`/ash/private/${PRIVATE_BOOK.id}.txt`, { method: "HEAD" }).then((r) => { if (live && r.ok && !/html/i.test(r.headers.get("content-type") || "")) setHasPrivate(true); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const [avail, setAvail] = useState(1000); // measured after mount; reading the window here would make the server and browser markup differ
  const backRef = useRef(null);
  useEffect(() => {
    const el = backRef.current;
    if (!el) return undefined;
    const read = () => { const cs = getComputedStyle(el); setAvail(Math.floor(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))); };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } })
  );
  const close = useCallback(() => setOpen(null), []);
  const closePick = useCallback(() => setPick(null), []);
  const keys = PERSONAL.map(([key]) => key);
  const where = (id) => keys.find((key) => (shelves[key] || []).includes(id)) || "library";
  // Move a book to a shelf (or back to the library), optionally just before another book.
  const place = useCallback((id, to, beforeId) => setShelves((cur) => {
    const out = {};
    keys.forEach((key) => { out[key] = (cur[key] || []).filter((x) => x !== id); });
    if (to !== "library") {
      const old = (cur[to] || []).indexOf(id);
      const at = beforeId ? (cur[to] || []).indexOf(beforeId) : -1;
      let i = beforeId ? out[to].indexOf(beforeId) : -1;
      if (i >= 0 && old >= 0 && old < at) i += 1;
      if (i >= 0) out[to].splice(i, 0, id); else out[to].push(id);
    }
    return out;
  }), []); // eslint-disable-line
  // Starting a book puts it on Reading now; reaching the last page moves it to Finished.
  const onStart = useCallback((id) => setShelves((cur) => {
    if ((cur.reading || []).includes(id) || (cur.done || []).includes(id)) return cur;
    return { reading: [...(cur.reading || []), id], next: (cur.next || []).filter((x) => x !== id), done: cur.done || [] };
  }), [setShelves]);
  const onFinish = useCallback((id) => setShelves((cur) => {
    if ((cur.done || []).includes(id)) return cur;
    return { reading: (cur.reading || []).filter((x) => x !== id), next: (cur.next || []).filter((x) => x !== id), done: [...(cur.done || []), id] };
  }), [setShelves]);
  const onDragEnd = ({ active: a, over }) => {
    setActive(null);
    if (!over) return;
    const id = String(a.id);
    const oid = String(over.id);
    if (oid === id) return;
    const to = oid === "library" || keys.includes(oid) ? oid : where(oid);
    place(id, to, to !== "library" && oid !== to ? oid : undefined);
  };
  const narrow = avail < 560;
  const k = narrow ? 0.8 : 1;
  const k2 = narrow ? 0.55 : 0.62;
  const started = (id) => !!(saved[id] && saved[id].t > 0);
  const items = [];
  GROUPS.forEach((g) => {
    const list = (hasPrivate ? [...books, PRIVATE_BOOK] : books).filter((b) => (b.shelf || "books") === g.key);
    if (list.length) { items.push({ tag: g.label }); list.forEach((b) => items.push({ b })); }
  });
  // Fill each shelf with as many spines as fit, then start the next shelf; never strand a divider at the end of a shelf.
  const rows = [];
  let cur = [];
  let used = 0;
  items.forEach((it) => {
    const w = (it.tag ? 40 * k : dims(it.b, k).w) + 3;
    if ((narrow ? cur.length >= 12 : used + w > avail) && cur.length) {
      const last = cur[cur.length - 1];
      rows.push({ items: last.tag ? cur.slice(0, -1) : cur, used: last.tag ? used - 43 * k : used });
      cur = last.tag ? [last] : [];
      used = last.tag ? 43 * k : 0;
    }
    cur.push(it); used += w;
  });
  if (cur.length) rows.push({ items: cur, used });
  return (
    <DndContext id="ash-shelves" sensors={sensors} collisionDetection={collide} onDragStart={({ active: a }) => setActive({ id: String(a.id), k: (a.data.current && a.data.current.k) || 1 })} onDragEnd={onDragEnd} onDragCancel={() => setActive(null)}>
      <Reveal>
        <Eyebrow>Her shelf</Eyebrow>
        <H2>What she's reading.</H2>
        <Lede>Drag a book from the library onto a shelf, or tap a book and choose one. Drag it back whenever. A book she starts lands on Reading now by itself, and moves to Finished at the last page.</Lede>
      </Reveal>
      <Case>
        <div className="bk-frame">
          <div className="bk-cornice" />
          <div className={`bk-back bk-mini${narrow ? " bk-stack1" : ""}`}>
            {PERSONAL.map(([key, label]) => <MyShelf key={key} id={key} label={label} ids={(shelves[key] || []).filter((x) => BY_ID[x])} k={k2} narrow={narrow} saved={saved} onOpen={setPick} />)}
          </div>
        </div>
      </Case>
      <Reveal>
        <div style={{ marginTop: "3.5rem" }}><Eyebrow>The library</Eyebrow></div>
        <H2>Read something old and strange.</H2>
        <Lede>Gothic and psychological books, the great classics and real love letters, all public domain and all complete. Pull one off the shelf and turn its pages like a real book; it remembers where she stopped.</Lede>
      </Reveal>
      <Case>
        <div className="bk-frame">
          <div className="bk-cornice" />
          <LibZone innerRef={backRef}>
            {rows.map((row, r) => (
              <div key={r} className={narrow ? "bk-scroll" : ""}>
                <div className={narrow ? "bk-inner" : ""}>
                  <div className="bk-row">
                    {row.items.map((it, i) => {
                      if (it.tag) return <div key={`t${i}`} className="bk-tag" style={{ height: Math.round(170 * k) }}>{it.tag}</div>;
                      return where(it.b.id) === "library"
                        ? <LibSpine key={it.b.id} b={it.b} k={k} started={started(it.b.id)} onOpen={() => setPick(it.b)} />
                        : <Ghost key={it.b.id} b={it.b} k={k} />;
                    })}
                    {avail - row.used > 150 * k && <div className="bk-decor"><Decor n={r} k={k} /></div>}
                  </div>
                  <div className="bk-plank" />
                </div>
              </div>
            ))}
          </LibZone>
        </div>
      </Case>
      <p style={{ color: "var(--muted)", fontSize: "0.82rem", marginTop: "1rem" }}>Texts from Project Gutenberg, in the public domain. A red ribbon marks a book she has started. Press and drag a book to move it; a dashed outline shows where it came from.</p>
      <DragOverlay dropAnimation={{ duration: 280, easing: "cubic-bezier(0.2, 0.9, 0.3, 1.1)" }} zIndex={90}>
        {active && BY_ID[active.id] ? <SpineBtn b={BY_ID[active.id]} k={active.k} started={started(active.id)} lifted /> : null}
      </DragOverlay>
      <AnimatePresence>{pick && <BookSheet key={pick.id} b={pick} saved={saved} at={where(pick.id)} onPlace={(to) => place(pick.id, to)} onClose={closePick} onRead={(b) => { setPick(null); setOpen(b); }} />}</AnimatePresence>
      <AnimatePresence>{open && <Reader key={open.id} book={open} saved={saved} setSaved={setSaved} marks={allMarks[open.id] || []} setMarks={(fn) => setAllMarks((m) => ({ ...m, [open.id]: fn(m[open.id] || []) }))} onStart={onStart} onFinish={onFinish} onClose={close} />}</AnimatePresence>
    </DndContext>
  );
}
