import { navigate } from "gatsby";

// Site-wide motion for the public pages (never /ash, which has its own transitions in src/hub). Browser only; every piece is skipped for
// reduced-motion. Pieces: Lenis smooth scroll, a curtain page transition, a cursor ring, hover spotlight, nav that hides on scroll down, and
// a one-shot reveal for headings/images below the fold on pages that do not animate themselves.
const isHub = (p) => /^\/ash(\/|$)/.test(p || "");
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const EASE = "cubic-bezier(.76,0,.24,1)";
const OUT = "cubic-bezier(.22,1,.36,1)";

let lenis = null, started = false, curtain = null, covered = false, safety = 0, io = null;

/* ---------- smooth scroll ---------- */
async function startLenis() {
  if (lenis || calm()) return;
  const { default: Lenis } = await import("lenis");
  if (lenis || isHub(window.location.pathname)) return;
  lenis = new Lenis({ autoRaf: true, duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), allowNestedScroll: true, anchors: false });
  window.__lenis = lenis;
}
function stopLenis() { if (lenis) { lenis.destroy(); lenis = null; window.__lenis = null; } }

/* ---------- curtain ---------- */
function labelFor(href) {
  const seg = href.split("#")[0].split("?")[0].split("/").filter(Boolean).pop();
  return seg ? seg.replace(/[-_]/g, " ") : "Home";
}
function buildCurtain(label) {
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.className = "curtain";
  el.innerHTML = `<span class="curtain-label">${label.replace(/[<>&]/g, "")}</span><i class="curtain-line"></i>`;
  document.body.appendChild(el);
  return el;
}
function cover(label) {
  clearTimeout(safety);
  if (curtain) curtain.remove();
  curtain = buildCurtain(label);
  covered = true;
  document.documentElement.style.setProperty("--page-delay", "0.38s");
  if (lenis) lenis.stop();
  const a = curtain.animate([{ transform: "translateY(-102%)" }, { transform: "translateY(0)" }], { duration: 520, easing: EASE, fill: "forwards" });
  const t = curtain.querySelector(".curtain-label");
  t.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0)" }], { duration: 560, delay: 220, easing: OUT, fill: "backwards" });
  curtain.querySelector(".curtain-line").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 700, delay: 160, easing: OUT, fill: "both" });
  safety = setTimeout(uncover, 4000); // never leave the page blocked if navigation stalls
  return a.finished.catch(() => {});
}
function uncover() {
  clearTimeout(safety);
  const c = curtain;
  if (!c) return;
  curtain = null; covered = false;
  c.animate([{ transform: "translateY(0)" }, { transform: "translateY(-102%)" }], { duration: 760, delay: 120, easing: EASE, fill: "forwards" }).finished
    .catch(() => {})
    .then(() => { c.remove(); document.documentElement.style.removeProperty("--page-delay"); if (lenis) lenis.start(); });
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
  cover(labelFor(u.pathname)).then(() => navigate(u.pathname + u.search + u.hash));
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
  document.addEventListener("click", onClick, true);
  startCursor();
  startNavHide();
  if (!isHub(window.location.pathname)) startLenis();
}
export function routeUpdate(location, prev) {
  if (!started) return;
  const path = location.pathname;
  if (isHub(path)) { stopLenis(); if (curtain) uncover(); return; }
  startLenis().then(() => {
    if (!lenis) return;
    lenis.resize();
    const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t) lenis.scrollTo(t, { immediate: true, offset: -90 }); else if (prev) lenis.scrollTo(0, { immediate: true, force: true });
  });
  document.documentElement.dataset.nav = "show";
  if (covered) requestAnimationFrame(() => requestAnimationFrame(uncover));
  setTimeout(() => scanReveals(path), covered ? 700 : 120);
}
