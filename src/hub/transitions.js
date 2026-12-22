import { rooms, themes } from "./config";

// Route-aware page transitions for the hub. The route changes instantly; the NEW page is already rendered underneath, and this overlay
// (which starts fully covering, at the moment of the change) retracts in under half a second. Which one plays depends on where we are going
// and what that place is about. No library: Web Animations API on a few elements. Skipped entirely for reduced-motion.
const keyOf = (p) => { const s = p.replace(/^\/ash\/?/, "").replace(/\/$/, ""); if (!s) return "home"; const r = rooms.find((x) => x.path.replace(/\//g, "") === s); return r ? r.key : s; };
const HEART = "M12 21.2C5 15.5 2 11.8 2 8.2 2 5.3 4.2 3.2 6.9 3.2c1.8 0 3.5 1 5.1 3 1.6-2 3.3-3 5.1-3C19.8 3.2 22 5.3 22 8.2c0 3.6-3 7.3-10 13z";
const pick = (from, to) => {
  const love = ["notes", "together"];
  if (to === "travel" || from === "travel") return "paper";
  if (love.includes(to) || (to === "home" && love.includes(from))) return "heart";
  if (["music", "sky", "outdoors"].includes(to)) return "ripple";
  if (["games", "gallery", "studio"].includes(to)) return "shutter";
  if (to === "watch") return "flicker";
  return "iris";
};
let last = { x: 0.5, y: 0.5 }, host = null, running = [];
if (typeof window !== "undefined") window.addEventListener("pointerdown", (e) => { last = { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight }; }, true);

const calm = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clear = () => { running.forEach((a) => a.cancel()); running = []; if (host) { host.remove(); host = null; } };
const mk = (css, html) => { const d = document.createElement("div"); d.style.cssText = css; if (html) d.innerHTML = html; host.appendChild(d); return d; };
const run = (el, frames, opts) => { const a = el.animate(frames, { fill: "forwards", easing: "cubic-bezier(.65,0,.35,1)", ...opts }); running.push(a); return a; };

let pending = null;
// called just before the route changes
export function coverStart(prevPath, nextPath) {
  if (typeof document === "undefined" || calm() || !prevPath || !/^\/ash(\/|$)/.test(prevPath) || !/^\/ash(\/|$)/.test(nextPath) || prevPath === nextPath) { pending = null; return; }
  const from = keyOf(prevPath), to = keyOf(nextPath);
  pending = { kind: pick(from, to), gold: (themes[to] || {}).gold || "#e8c26b", gold2: (themes[to] || {}).gold2 || "#f6e3a6" };
}
// called right after the new page is on screen
export function reveal() {
  if (!pending) return;
  const { kind, gold, gold2 } = pending; pending = null;
  clear();
  host = document.createElement("div");
  host.setAttribute("aria-hidden", "true"); host.dataset.variant = kind;
  host.style.cssText = "position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden";
  document.body.appendChild(host);
  const W = window.innerWidth, H = window.innerHeight, x = last.x * W, y = last.y * H, R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)); // far enough to cover the screen
  let end;
  if (kind === "paper") {
    // a sheet of paper with a hand-torn bottom edge, lifting away
    const pts = []; for (let i = 0; i <= 40; i++) pts.push(`${(i / 40) * 100}% ${100 - (i % 2 ? 0.8 : 0) - ((i * 37) % 7) * 0.45}%`);
    const el = mk(`position:absolute;inset:0;background:#f1e7cf;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35));clip-path:polygon(0 0,100% 0,${pts.reverse().join(",")})`);
    end = run(el, [{ transform: "translateY(0)" }, { transform: "translateY(-104%)" }], { duration: 420 });
  } else if (kind === "heart") {
    const s = Math.ceil((R * 2.6) / 18);
    const el = mk(`position:absolute;left:${x - 12}px;top:${y - 12}px;width:24px;height:24px;transform-origin:50% 50%`, `<svg viewBox="0 0 24 24" width="24" height="24" style="display:block;overflow:visible"><path d="${HEART}" fill="#ff7aa6" stroke="#ffd9a8" stroke-width="0.4"/></svg>`);
    end = run(el, [{ transform: `scale(${s})`, opacity: 1 }, { transform: `scale(${s * 0.35})`, opacity: 1, offset: 0.35 }, { transform: "scale(0)", opacity: 1 }], { duration: 460, easing: "cubic-bezier(.5,0,.2,1)" });
  } else if (kind === "ripple") {
    const s = Math.ceil((R * 2) / 20) + 4;
    const el = mk(`position:absolute;left:${x - 10}px;top:${y - 10}px;width:20px;height:20px;border-radius:50%;background:${gold};box-shadow:0 0 0 14px ${gold2},0 0 0 30px ${gold}66,0 0 0 52px ${gold2}33`);
    end = run(el, [{ transform: `scale(${s})` }, { transform: "scale(0)" }], { duration: 440 });
  } else if (kind === "shutter") {
    const n = 6; end = null;
    for (let i = 0; i < n; i++) { const el = mk(`position:absolute;top:0;bottom:0;left:${(i / n) * 100}%;width:${100 / n + 0.2}%;background:${i % 2 ? "#1d1730" : "#2b2145"}`); const a = run(el, [{ transform: "translateY(0)" }, { transform: `translateY(${i % 2 ? "105%" : "-105%"})` }], { duration: 360, delay: i * 35 }); end = a; }
  } else if (kind === "flicker") {
    const el = mk("position:absolute;inset:0;background:radial-gradient(ellipse at 50% 60%,#1a0508,#050203 70%)");
    end = run(el, [{ opacity: 1 }, { opacity: 0.15, offset: 0.12 }, { opacity: 0.95, offset: 0.25 }, { opacity: 0.3, offset: 0.4 }, { opacity: 0.8, offset: 0.55 }, { opacity: 0 }], { duration: 480, easing: "linear" });
  } else { // iris: a disc in the room's gold closes on the spot that was tapped
    const s = Math.ceil((R * 2) / 20) + 4;
    const el = mk(`position:absolute;left:${x - 10}px;top:${y - 10}px;width:20px;height:20px;border-radius:50%;background:${gold}`);
    end = run(el, [{ transform: `scale(${s})` }, { transform: "scale(0)" }], { duration: 400 });
  }
  const done = () => clear(); // never leave an overlay behind
  if (end) end.onfinish = done; setTimeout(done, 1200);
}
