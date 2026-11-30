import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { Oneko } from "./Neko";

// Three little pixel cats that nap at the bottom of the screen, wander, chase each other and follow your cursor. They run on our own
// fork of lots-o-nekos (MIT, see Neko.js), which adds tricks. The sprites are fetched from the package's public sprite database on GitHub.
// Things to do with them: feed them (they take turns and get full), ask for tricks, or play: they bounce on the cursor.
const Toggle = styled.button`
  background: rgba(10, 14, 40, 0.75); border: 1px solid rgba(232, 194, 107, 0.5); border-radius: 999px; bottom: 10px; color: var(--gold2); cursor: pointer; font: inherit; font-size: 0.95rem; height: 34px; left: 58px; position: fixed; width: 38px; z-index: 25;
`;
const Tray = styled.div`
  background: rgba(10, 14, 40, 0.78); border: 1px solid rgba(232, 194, 107, 0.45); border-radius: 999px; bottom: 10px; display: flex; gap: 2px; left: 104px; padding: 2px; position: fixed; z-index: 25;
  button { align-items: center; background: none; border: 0; border-radius: 999px; color: var(--gold2, #e8c26b); cursor: pointer; display: flex; font: inherit; font-size: 0.78rem; gap: 0.35rem; height: 30px; padding: 0 0.7rem; }
  button[aria-pressed="true"] { background: #e8c26b; color: #1a1208; font-weight: 700; }
  button span { font-size: 1rem; line-height: 1; }
  @media (max-width: 560px) { button b { display: none; } button { padding: 0 0.55rem; } }
`;
const SPRITES = ["calico", "black", "gray"];
const NAMES = ["Mochi", "Pepper", "Smoke"];
const TOOLS = [["feed", "🐟", "Feed"], ["tricks", "🎩", "Tricks"], ["play", "🧶", "Play"]];
const TRICK_BUTTONS = [["sit", "🧎", "Sit"], ["jump", "⬆️", "Jump"], ["spin", "🌀", "Spin"], ["flip", "🤸", "Flip"], ["roll", "🔄", "Roll"], ["playDead", "💀", "Play dead"], ["beg", "🥺", "Beg"]];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export default function Cats() {
  const [on, setOn] = useState(true);
  const [has, setHas] = useState(false);
  const [tool, setTool] = useState("none");
  const toolRef = useRef("none");
  const tipRef = useRef(null);
  toolRef.current = tool;
  useEffect(() => { try { setOn(window.localStorage.getItem("ash-hub-cats") !== "off"); } catch (e) { /* ignore */ } }, []);
  // The tool's emoji rides along with the cursor so it is clear what a click will do.
  useEffect(() => {
    const tip = tipRef.current;
    if (!tip) return;
    const t = TOOLS.find(([k]) => k === tool);
    tip.textContent = t ? t[1] : "";
    tip.style.display = t && tool !== "tricks" ? "block" : "none";
  }, [tool]);
  useEffect(() => {
    if (!on) return undefined;
    let dead = false; let timer; const cats = []; const foods = []; let mouse = { x: 300, y: 300 }; let menu = null;
    let lastMove = { x: 0, y: 0, t: performance.now() }; let fastUntil = 0; let still = { x: 0, y: 0, t: Date.now() };
    const tip = document.createElement("div");
    tip.setAttribute("aria-hidden", "true");
    tip.style.cssText = "position:fixed;left:0;top:0;font-size:24px;pointer-events:none;z-index:32;display:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.5))";
    document.body.appendChild(tip);
    tipRef.current = tip;
    const t0 = TOOLS.find(([k]) => k === toolRef.current);
    if (t0) { tip.textContent = t0[1]; tip.style.display = toolRef.current !== "tricks" ? "block" : "none"; }
    const move = (e) => {
      const n = performance.now(); const sp = Math.hypot(e.clientX - lastMove.x, e.clientY - lastMove.y) / Math.max(1, n - lastMove.t);
      if (sp > 1.6) fastUntil = Date.now() + 4500; // a quick wiggle makes them give chase
      lastMove = { x: e.clientX, y: e.clientY, t: n }; mouse = { x: e.clientX, y: e.clientY };
      tip.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 14}px)`;
      if (Math.hypot(e.clientX - still.x, e.clientY - still.y) > 14) still = { x: e.clientX, y: e.clientY, t: Date.now() };
    };
    const heart = (x, y) => {
      const h = document.createElement("div"); h.textContent = "♥"; h.setAttribute("aria-hidden", "true");
      h.style.cssText = `position:fixed;left:${x}px;top:${y}px;color:#ff6f98;font-size:${14 + Math.random() * 8}px;pointer-events:none;z-index:31;text-shadow:0 0 8px rgba(255,110,150,.7)`;
      document.body.appendChild(h);
      const a = h.animate([{ opacity: 0, transform: "translate(0,0) scale(.5)" }, { opacity: 1, offset: 0.2 }, { opacity: 0, transform: `translate(${(Math.random() - 0.5) * 40}px,-60px) scale(1.2)` }], { duration: 1400, easing: "ease-out" });
      a.onfinish = () => h.remove();
    };
    // A little speech bubble that floats up from a spot.
    const say = (text, x, y) => {
      const b = document.createElement("div"); b.textContent = text; b.setAttribute("aria-hidden", "true");
      b.style.cssText = `position:fixed;left:${Math.max(8, x - 40)}px;top:${y}px;background:rgba(255,248,230,.95);color:#2b2216;border-radius:12px;padding:3px 9px;font-size:12px;font-weight:600;pointer-events:none;z-index:33;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.35)`;
      document.body.appendChild(b);
      const a = b.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.75 }, { opacity: 0, transform: "translateY(-22px)" }], { duration: 1900, easing: "ease-out" });
      a.onfinish = () => b.remove();
    };
    const near = (c, x, y, r) => Math.hypot(c.x - x, c.y - y) < r;
    const nameOf = (c) => NAMES[cats.indexOf(c)] || "Kitty";
    const closeMenu = () => { if (menu) { menu.remove(); menu = null; } };
    // Tricks: tap a cat and a ring of buttons appears. A trick earns hearts and a compliment.
    const doTrick = async (c, name) => {
      closeMenu();
      if (c.busy) return;
      c.mode = "trick"; c.until = Date.now() + 8000; c.setTarget(c.x, c.y);
      const ok = await c.perform(name);
      if (!ok || dead) return;
      for (let i = 0; i < 3; i += 1) setTimeout(() => heart(c.x - 8 + (i - 1) * 14, c.y - 28), i * 160);
      say(pick(["good kitty!", `${nameOf(c)} did it!`, "ta-da!", "so clever"]), c.x, c.y - 56);
      c.until = 0;
    };
    const openMenu = (c) => {
      closeMenu();
      const m = document.createElement("div");
      m.setAttribute("role", "menu");
      const x = Math.min(window.innerWidth - 150, Math.max(150, c.x));
      const y = Math.max(70, c.y - 78);
      m.style.cssText = `position:fixed;left:${x}px;top:${y}px;transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:4px;max-width:260px;background:rgba(14,12,26,.92);border:1px solid rgba(232,194,107,.5);border-radius:16px;padding:6px;z-index:34;box-shadow:0 10px 30px rgba(0,0,0,.5)`;
      TRICK_BUTTONS.forEach(([name, emoji, label]) => {
        const b = document.createElement("button");
        b.type = "button"; b.setAttribute("role", "menuitem"); b.setAttribute("aria-label", `${label}, ${nameOf(c)}`); b.title = label;
        b.textContent = emoji;
        b.style.cssText = "background:rgba(255,255,255,.08);border:0;border-radius:10px;color:#fff;cursor:pointer;font-size:20px;height:38px;width:38px";
        b.addEventListener("click", (ev) => { ev.stopPropagation(); doTrick(c, name); });
        m.appendChild(b);
      });
      document.body.appendChild(m);
      menu = m;
    };
    const dropFood = (x, y) => {
      const hungry = cats.filter((c) => !(c.fullUntil > Date.now()) && !c.busy);
      if (!hungry.length) { say("They're stuffed 😸", x, y - 24); return; }
      const el = document.createElement("div"); el.textContent = "🐟"; el.setAttribute("aria-hidden", "true");
      el.style.cssText = `position:fixed;left:${x - 14}px;top:${y - 14}px;font-size:26px;pointer-events:none;z-index:29`;
      document.body.appendChild(el);
      el.animate([{ transform: "translateY(-240px) rotate(-30deg)", opacity: 0 }, { transform: "translateY(0) rotate(0)", opacity: 1, offset: 0.6 }, { transform: "translateY(-20px)", offset: 0.78 }, { transform: "translateY(0)" }], { duration: 720, easing: "ease-in" });
      const food = { el, x, y, born: Date.now() };
      foods.push(food);
      const c = hungry.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; // the nearest hungry cat gets it
      c.mode = "eat"; c.food = food; c.until = Date.now() + 10000; c.setTarget(x, y); c.speed = 11;
    };
    const finishEating = (c, food) => {
      const i = foods.indexOf(food); if (i >= 0) foods.splice(i, 1);
      food.el.remove(); c.food = null; c.speed = 7;
      c.fed = (c.fed || 0) + 1;
      for (let k = 0; k < 3; k += 1) setTimeout(() => heart(c.x - 8 + (k - 1) * 14, c.y - 26), k * 140);
      if (c.fed >= 3) { c.fed = 0; c.fullUntil = Date.now() + 30000; c.mode = "nap"; c.until = Date.now() + 12000; c.setTarget(c.x, window.innerHeight - 48); say(`${nameOf(c)} is full 😴`, c.x, c.y - 50); }
      else { say(pick(["yum!", "nom nom", "more please?"]), c.x, c.y - 50); c.until = 0; }
    };
    const bounce = (c) => {
      c.bounceAt = Date.now() + (toolRef.current === "play" ? 2400 : 8000);
      c.mode = "bounce"; c.until = Date.now() + 8000;
      c.perform("bounce", { times: 3, follow: () => mouse }).then(() => {
        if (dead) return;
        heart(c.x - 8, c.y - 30); c.mode = "follow"; c.until = Date.now() + 2500;
      });
    };
    const onClick = (e) => {
      if (e.target.closest && e.target.closest("a, button, input, textarea, select, label, [role=button], [role=dialog], [role=menu]")) return;
      closeMenu();
      const tool = toolRef.current;
      if (tool === "feed") { dropFood(e.clientX, e.clientY); return; }
      const hit = cats.find((c) => near(c, e.clientX, e.clientY, 34));
      if (tool === "tricks" && hit) { openMenu(hit); return; }
      if (tool === "play") return; // play uses the cursor itself
      if (hit) { // a poke: it bolts
        if (hit.busy) return;
        hit.mode = "flee"; hit.until = Date.now() + 2800; hit.setTarget(Math.random() * window.innerWidth, Math.min(window.innerHeight - 50, hit.y + (Math.random() - 0.5) * 300)); hit.speed = 16;
        setTimeout(() => { hit.speed = 7; }, 2800);
      } else { cats.forEach((c, i) => { if (c.busy) return; c.mode = "call"; c.until = Date.now() + 4500 + i * 600; c.setTarget(e.clientX + (i - 1) * 46, e.clientY); }); }
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("click", onClick);
    // A fast loop for the things that need to react quickly: petting, reaching food, bouncing on the cursor.
    const petTimer = setInterval(() => {
      if (!cats.length) return; const held = Date.now() - still.t; const now = Date.now();
      foods.slice().forEach((f) => { if (now - f.born > 14000) { f.el.remove(); foods.splice(foods.indexOf(f), 1); cats.forEach((c) => { if (c.food === f) { c.food = null; c.until = 0; c.speed = 7; } }); } });
      cats.forEach((c) => {
        if (c.busy) return;
        if (c.mode === "eat" && c.food && near(c, c.food.x, c.food.y, 30)) {
          const food = c.food; c.food = null; c.mode = "eating";
          c.perform("eat").then(() => { if (!dead) finishEating(c, food); });
          return;
        }
        const chasing = c.mode === "follow" || toolRef.current === "play";
        if (chasing && near(c, mouse.x, mouse.y, 36) && !(c.bounceAt > now) && !(c.fullUntil > now && c.mode === "nap")) { bounce(c); return; }
        if (held > 700 && near(c, mouse.x, mouse.y, 40) && toolRef.current !== "play") {
          if (c.mode !== "pet") { c.mode = "pet"; c.setTarget(c.x, c.y); }
          c.until = now + 1200; if (Math.random() < 0.5) heart(c.x - 8, c.y - 24);
        } else if (c.mode === "pet" && now > c.until - 200) c.until = 0;
      });
    }, 220);
    const H0 = window.innerHeight;
    SPRITES.forEach((name, i) => {
      const c = new Oneko({ x: 60 + i * 120, y: H0 - 60, size: 48, speed: 7 + i, source: Oneko.createDatabaseSourceURL(name), allowedTargetDistance: 36 });
      if (!c.isInitialized()) return;
      c.element.style.zIndex = 30; c.mode = "nap"; c.fed = 0; cats.push(c);
    });
    if (cats.length) setHas(true);
    const decide = (c, i) => {
      const r = Math.random(); const w = window.innerWidth, h = window.innerHeight;
      c.until = Date.now() + 5000 + Math.random() * 9000;
      if (c.fullUntil > Date.now()) { c.mode = "nap"; c.setTarget(40 + Math.random() * (w - 80), h - 48); return; }
      if (r < 0.28) { c.mode = "nap"; c.setTarget(40 + Math.random() * (w - 80), h - 48); }
      else if (r < 0.48 && cats.length > 1) { c.mode = "play"; c.buddy = cats[(i + 1 + Math.floor(Math.random() * (cats.length - 1))) % cats.length]; }
      else if (r < 0.66) { c.mode = "follow"; }
      else if (r < 0.8) { // now and then one shows off on its own
        c.mode = "trick"; c.until = Date.now() + 6000; c.setTarget(c.x, c.y);
        c.perform(pick(["sit", "jump", "spin", "roll", "beg"])).then(() => { c.until = 0; });
      } else { c.mode = "wander"; c.setTarget(40 + Math.random() * (w - 80), 160 + Math.random() * (h - 300)); }
    };
    const tick = () => {
      if (dead) return;
      cats.forEach((c, i) => {
        if (c.busy || c.mode === "eating") return;
        const keen = toolRef.current === "play";
        if ((Date.now() < fastUntil || keen) && !["pet", "flee", "eat", "bounce", "trick"].includes(c.mode)) { c.mode = "follow"; c.until = Math.max(c.until || 0, keen ? Date.now() + 1500 : fastUntil); }
        if (!c.until || Date.now() > c.until) decide(c, i);
        if (["pet", "flee", "call", "eat", "trick", "bounce"].includes(c.mode)) { /* target already set */ } else if (c.mode === "follow") c.setTarget(mouse.x, mouse.y);
        else if (c.mode === "play" && c.buddy) c.setTarget(c.buddy.x + (i % 2 ? 40 : -40), c.buddy.y);
      });
      timer = setTimeout(tick, 500);
    };
    tick();
    return () => {
      dead = true; clearTimeout(timer); clearInterval(petTimer); closeMenu();
      window.removeEventListener("pointermove", move); window.removeEventListener("click", onClick);
      foods.forEach((f) => f.el.remove()); tip.remove(); tipRef.current = null; setHas(false);
      cats.forEach((c) => { if (c.element && c.element.parentNode) c.element.parentNode.removeChild(c.element); });
    };
  }, [on]);
  const toggle = () => { const n = !on; setOn(n); if (!n) setTool("none"); try { window.localStorage.setItem("ash-hub-cats", n ? "on" : "off"); } catch (e) { /* ignore */ } };
  return (
    <>
      <Toggle type="button" aria-label={on ? "Send the cats away" : "Bring the cats back"} aria-pressed={on} onClick={toggle}>{on ? "🐈" : "·"}</Toggle>
      {on && has && (
        <Tray role="toolbar" aria-label="Play with the cats">
          {TOOLS.map(([key, emoji, label]) => (
            <button key={key} type="button" aria-pressed={tool === key} title={label} onClick={() => setTool((t) => (t === key ? "none" : key))}><span aria-hidden="true">{emoji}</span><b>{label}</b></button>
          ))}
        </Tray>
      )}
    </>
  );
}
