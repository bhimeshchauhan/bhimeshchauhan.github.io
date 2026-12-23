import { navigate } from "gatsby";

// Site-wide motion for the public pages (never /ash, which has its own transitions in src/hub). Browser only; every piece is skipped for
// reduced-motion. Pieces: Lenis smooth scroll, a calm wipe page transition, a cursor ring, hover spotlight, nav that hides on scroll down, and
// a one-shot reveal for headings/images below the fold on pages that do not animate themselves.
const isHub = (p) => /^\/ash(\/|$)/.test(p || "");
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const OUT = "cubic-bezier(.22,1,.36,1)";

let curtain = null, covered = false, safety = 0, io = null, lenis = null, started = false;

// Gatsby only prefetches in production builds; in dev (and on a cold link) the next page's code loads after the click. Start it earlier.
const warmed = new Set();
const warm = (path) => { if (warmed.has(path) || !window.___loader) return Promise.resolve(); warmed.add(path); return window.___loader.loadPage(path).catch(() => warmed.delete(path)); };
// The transition names the section you are going to ("Blog", "Case studies"), never a long post title.
const section = (path) => path.split("/").filter(Boolean)[0] || "";
const labelFor = (path) => (section(path) || "home").replace(/[-_]/g, " ");

/* ---------- smooth scroll ---------- */
async function startLenis() {
  if (lenis || calm()) return;
  const { default: Lenis } = await import("lenis");
  if (lenis || isHub(window.location.pathname)) return;
  lenis = new Lenis({ autoRaf: true, duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), allowNestedScroll: true, anchors: false });
  window.__lenis = lenis;
}
function stopLenis() { if (lenis) { lenis.destroy(); lenis = null; window.__lenis = null; } }

/* ---------- the one page transition: a halftone dot wipe ----------
   Echoes the dotted mark in the nav. A diagonal wave of dots grows until they merge into a solid page: amber dots lead, a dark layer follows
   just behind, and the "B" monogram and the destination's name sit on top. Once the next page has loaded underneath the dots shrink away
   again. Two masked layers animated with CSS custom properties (@property in index.css), so there is no canvas and no per-dot element. */
const EASE = "cubic-bezier(.65,0,.35,1)";
function wipe(label, loaded, href) {
  const el = document.createElement("div");
  el.className = "pt"; el.setAttribute("aria-hidden", "true");
  const safeLabel = label.replace(/[<>&]/g, "");
  const path = ("/" + section(href.split("#")[0].split("?")[0]) + "/").replace("//", "/").replace(/[<>&"]/g, "");
  const mark = '<svg class="pt-b" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#ffb454"/><path fill="#07080c" fill-rule="evenodd" d="M9 6h8.5c3.9 0 6.2 2 6.2 5.1 0 2.1-1.1 3.6-2.9 4.3 2.4.6 3.8 2.3 3.8 4.8 0 3.5-2.7 5.8-7 5.8H9zm4.2 3.6V14h3.7c1.7 0 2.7-.8 2.7-2.2s-1-2.2-2.7-2.2zm0 7.8v5h4.2c1.9 0 3-.9 3-2.5s-1.1-2.5-3-2.5z"/></svg>';
  el.innerHTML = `<i class="pt-l pt-a"></i><i class="pt-l pt-d"></i><div class="pt-c">${mark}<span class="pt-label"><b>${safeLabel}</b></span><span class="pt-path">${path}</span></div>`;
  clearTimeout(safety);
  if (curtain) curtain.remove();
  curtain = el; covered = true;
  document.documentElement.style.setProperty("--page-delay", "0.25s");
  document.body.appendChild(el);
  if (lenis) lenis.stop();
  const [amber, dark] = el.querySelectorAll(".pt-l");
  const from = { "--r": "0px", "--p": "-30%" }, to = { "--r": "23px", "--p": "100%" };
  const done = () => { el.remove(); if (curtain === el) curtain = null; covered = false; document.documentElement.style.removeProperty("--page-delay"); if (lenis) lenis.start(); };
  const a1 = amber.animate([from, to], { duration: 620, easing: EASE, fill: "forwards" });
  const a2 = dark.animate([from, to], { duration: 620, delay: 110, easing: EASE, fill: "forwards" });
  const c = el.querySelector(".pt-c");
  c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: 380, fill: "both" });
  el.querySelector(".pt-b").animate([{ transform: "scale(.7) rotate(-8deg)" }, { transform: "none" }], { duration: 620, delay: 340, easing: OUT, fill: "backwards" });
  el.querySelector(".pt-label b").animate([{ transform: "translateY(115%)" }, { transform: "translateY(0)" }], { duration: 640, delay: 400, easing: OUT, fill: "backwards" });
  el.out = () => {
    c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
    const b1 = dark.animate([to, from], { duration: 560, easing: EASE, fill: "forwards" });
    const b2 = amber.animate([to, from], { duration: 560, delay: 110, easing: EASE, fill: "forwards" });
    return Promise.all([b1.finished, b2.finished]).catch(() => {}).then(done);
  };
  safety = setTimeout(() => el.out(), 2900); // hard stop: the whole transition never outlasts ~3s, whatever the network does
  Promise.all([a1.finished, a2.finished, Promise.race([loaded, new Promise((r) => setTimeout(r, 1200))]), new Promise((r) => setTimeout(r, 260))]).catch(() => {}).then(() => navigate(href));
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
  wipe(labelFor(u.pathname), warm(u.pathname), u.pathname + u.search + u.hash);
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
