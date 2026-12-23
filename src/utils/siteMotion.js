import { navigate } from "gatsby";

// Site-wide motion for the public pages (never /ash, which has its own transitions in src/hub). Browser only; every piece is skipped for
// reduced-motion. Pieces: Lenis smooth scroll, a DNA-helix page transition, a cursor ring, hover spotlight, nav that hides on scroll down, and
// a one-shot reveal for headings/images below the fold on pages that do not animate themselves.
const isHub = (p) => /^\/ash(\/|$)/.test(p || "");
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const OUT = "cubic-bezier(.22,1,.36,1)";

let curtain = null, covered = false, safety = 0, io = null, lenis = null, started = false;
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const tween = (ms, fn) => new Promise((res) => { const t0 = performance.now(); const f = (n) => { const k = clamp((n - t0) / ms); fn(ease(k)); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });

// Gatsby only prefetches in production builds; in dev (and on a cold link) the next page's code loads after the click. Start it earlier.
const warmed = new Set();
const warm = (path) => { if (warmed.has(path) || !window.___loader) return Promise.resolve(); warmed.add(path); return window.___loader.loadPage(path).catch(() => warmed.delete(path)); };
const labelFor = (path) => (path.split("/").filter(Boolean).pop() || "home").replace(/[-_]/g, " ");

/* ---------- smooth scroll ---------- */
async function startLenis() {
  if (lenis || calm()) return;
  const { default: Lenis } = await import("lenis");
  if (lenis || isHub(window.location.pathname)) return;
  lenis = new Lenis({ autoRaf: true, duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), allowNestedScroll: true, anchors: false });
  window.__lenis = lenis;
}
function stopLenis() { if (lenis) { lenis.destroy(); lenis = null; window.__lenis = null; } }

/* ---------- the one page transition: a DNA helix ----------
   Two glowing strands twist across the screen left to right; rungs between them grow until the columns fill the page. The next page loads
   underneath (in parallel with the cover), then the same sweep, left to right, opens the columns again. One canvas, no DOM per element. */
function helix(label, loaded, href) {
  const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cv = document.createElement("canvas");
  cv.className = "hx"; cv.setAttribute("aria-hidden", "true");
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext("2d"); g.scale(dpr, dpr);
  const N = Math.ceil(W / (W < 700 ? 12 : 16)), cw = W / N, cy = H / 2, SP = 0.55, A = Math.min(H * 0.34, 260);
  const tag = `> ${label}`.toUpperCase();
  const draw = (p, rev) => {
    g.clearRect(0, 0, W, H);
    const time = performance.now() * 0.007, ya = [], yb = [], al = [], dp = [];
    for (let i = 0; i < N; i++) {
      const sw = rev ? 1 - i / N : i / N, L = clamp(p * (1 + SP) - sw * SP);
      if (L <= 0) { al.push(0); ya.push(cy); yb.push(cy); dp.push(0); continue; }
      const x = i * cw, th = i * 0.36 + time, sn = Math.sin(th), b = clamp((L - 0.5) / 0.5);
      if (b > 0) { const h = (A * L * (1 - b) + (H / 2 + 2) * b); g.globalAlpha = b; g.fillStyle = "#07080c"; g.fillRect(x, cy - h, cw + 1, h * 2); }
      const amp = A * Math.min(1, L * 1.6) * (1 - b), a = (1 - b);
      ya.push(cy + sn * amp); yb.push(cy - sn * amp); al.push(a); dp.push(Math.cos(th));
      if (a > 0 && i % 2 === 0) { g.globalAlpha = a * 0.55; g.strokeStyle = "rgba(190,200,255,.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x + cw / 2, cy + sn * amp); g.lineTo(x + cw / 2, cy - sn * amp); g.stroke(); }
    }
    for (const [ys, col] of [[ya, "#ffb454"], [yb, "#7c8cff"]]) {
      for (const [w, o] of [[7, 0.12], [2, 1]]) {
        g.lineWidth = w; g.strokeStyle = col; g.beginPath(); let on = false;
        for (let i = 0; i < N; i++) { const a = al[i]; if (a <= 0.02) { on = false; continue; } g.globalAlpha = a * o; const x = i * cw + cw / 2; if (!on) { g.moveTo(x, ys[i]); on = true; } else g.lineTo(x, ys[i]); }
        g.stroke();
      }
      g.fillStyle = col;
      for (let i = 0; i < N; i += 2) { if (al[i] > 0.02) { g.globalAlpha = al[i]; g.beginPath(); g.arc(i * cw + cw / 2, ys[i], 2.4 + dp[i] * (ys === ya ? 1.4 : -1.4), 0, 6.3); g.fill(); } }
    }
    g.globalAlpha = 1;
    if (p > 0.92 && !rev) { g.fillStyle = `rgba(255,180,84,${clamp((p - 0.92) / 0.08)})`; g.font = "600 15px ui-monospace,SFMono-Regular,Menlo,monospace"; g.textAlign = "center"; g.fillText(tag, W / 2, cy + 5); }
  };
  clearTimeout(safety);
  if (curtain) curtain.remove();
  curtain = cv; covered = true;
  document.documentElement.style.setProperty("--page-delay", "0.18s");
  document.body.appendChild(cv);
  if (lenis) lenis.stop();
  const done = () => { cv.remove(); if (curtain === cv) curtain = null; covered = false; document.documentElement.style.removeProperty("--page-delay"); if (lenis) lenis.start(); };
  cv.out = () => tween(420, (k) => draw(1 - k, true)).then(done);
  safety = setTimeout(() => cv.out(), 4000); // never leave the page blocked if navigation stalls
  Promise.all([tween(380, (k) => draw(k, false)), loaded]).catch(() => {}).then(() => navigate(href));
}

function onClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || covered) return;
  const a = e.target.closest && e.target.closest("a[href]");
  if (!a || a.target === "_blank" || a.hasAttribute("download") || a.dataset.noTransition != null) return;
  const u = new URL(a.href, window.location.href);
  if (u.origin !== window.location.origin || /\.\w{2,5}$/.test(u.pathname) || isHub(u.pathname) || isHub(window.location.pathname)) return;
  if (u.pathname === window.location.pathname) {
    // same page: a hash link glides there instead of jumping
    if (u.hash && lenis) { const t = document.getElementById(decodeURIComponent(u.hash.slice(1))); if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -90 }); window.history.pushState({}, "", u.hash); } }
    return;
  }
  e.preventDefault(); e.stopImmediatePropagation();
  helix(labelFor(u.pathname), warm(u.pathname), u.pathname + u.search + u.hash);
}

/* ---------- cursor ring + spotlight ---------- */
function startCursor() {
  if (!fine() || calm()) return;
  const ring = document.createElement("div");
  ring.className = "cursor-ring"; ring.setAttribute("aria-hidden", "true");
  document.body.appendChild(ring);
  let x = -100, y = -100, rx = -100, ry = -100, on = false;
  const tick = () => { rx += (x - rx) * 0.2; ry += (y - ry) * 0.2; ring.style.transform = `translate3d(${rx}px,${ry}px,0) translate(-50%,-50%)`; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  window.addEventListener("pointermove", (e) => {
    x = e.clientX; y = e.clientY;
    if (!on) { on = true; rx = x; ry = y; ring.classList.add("on"); }
    const t = e.target.closest && e.target.closest("a,button,[data-spot],input,textarea,summary");
    ring.classList.toggle("hot", !!t && !t.matches("[data-spot]"));
    const s = e.target.closest && e.target.closest("[data-spot]");
    if (s) { const r = s.getBoundingClientRect(); s.style.setProperty("--mx", `${e.clientX - r.left}px`); s.style.setProperty("--my", `${e.clientY - r.top}px`); }
  }, { passive: true });
  document.addEventListener("pointerleave", () => { on = false; ring.classList.remove("on"); });
  document.addEventListener("pointerdown", () => ring.classList.add("down"));
  document.addEventListener("pointerup", () => ring.classList.remove("down"));
}

/* ---------- nav hides on scroll down, returns on scroll up ---------- */
function startNavHide() {
  const root = document.documentElement;
  let last = window.scrollY;
  window.addEventListener("scroll", () => {
    const y = window.scrollY, d = y - last; last = y;
    if (Math.abs(d) < 6) return;
    const open = document.querySelector(".nav-toggle[aria-expanded='true']");
    root.dataset.nav = d > 0 && y > 240 && !open ? "hide" : "show";
  }, { passive: true });
}

/* ---------- generic reveal for below-the-fold headings/images on pages without their own motion ---------- */
const OWN_MOTION = new Set(["/", "/goals/", "/goals"]);
function scanReveals(path) {
  if (io) io.disconnect();
  if (calm() || isHub(path) || OWN_MOTION.has(path)) return;
  io = new IntersectionObserver((entries) => {
    let i = 0;
    entries.filter((en) => en.isIntersecting).forEach((en) => {
      const el = en.target; io.unobserve(el);
      el.animate([{ opacity: 0, transform: "translateY(32px)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: i++ * 70, easing: OUT, fill: "backwards" });
      el.classList.remove("g-pre");
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll("main h1, main h2, main h3, main img, main figure, main blockquote").forEach((el) => {
    if (el.closest("[style*='opacity']") || el.closest(".curtain, nav") || el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    el.classList.add("g-pre"); io.observe(el);
  });
}

/* ---------- gatsby hooks ---------- */
export function start() {
  if (started || calm()) return;
  started = true;
  const hover = (e) => { const a = e.target.closest && e.target.closest("a[href^='/']"); if (a) { const p = new URL(a.href).pathname; if (!isHub(p) && !/\.\w{2,5}$/.test(p)) warm(p); } };
  document.addEventListener("pointerover", hover, { passive: true });
  document.addEventListener("touchstart", hover, { passive: true });
  document.addEventListener("click", onClick, true);
  startCursor();
  startNavHide();
  if (!isHub(window.location.pathname)) startLenis();
}
export function routeUpdate(location, prev) {
  if (!started) return;
  const path = location.pathname;
  if (isHub(path)) { stopLenis(); if (curtain && curtain.out) curtain.out(); return; }
  startLenis().then(() => {
    if (!lenis) return;
    lenis.resize();
    const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t) lenis.scrollTo(t, { immediate: true, offset: -90 }); else if (prev) lenis.scrollTo(0, { immediate: true, force: true });
  });
  document.documentElement.dataset.nav = "show";
  if (covered) requestAnimationFrame(() => requestAnimationFrame(() => curtain && curtain.out && curtain.out()));
  setTimeout(() => scanReveals(path), covered ? 700 : 120);
}
