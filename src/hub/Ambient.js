import React, { useEffect, useRef } from "react";

// A different kind of weather for every room, drawn on one light canvas behind the content: embers, leaves, notes, fog, lightning,
// dust in a beam of light, confetti, hearts, shooting stars, petals. It is skipped for reduced motion and paused when the tab is hidden.
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// kind: dot | glyph | leaf | rect | spark | heart | petal | blob
const PRESETS = {
  fog: { n: 7, kind: "blob", colors: ["200,215,240"], r: [160, 320], vx: [6, 16], vy: [-1, 1], alpha: [0.05, 0.11] },
  embers: { n: 46, kind: "dot", colors: ["255,150,80", "255,200,120", "255,110,60"], r: [1, 2.8], vx: [-8, 8], vy: [-46, -16], alpha: [0.5, 1], sway: 14, flicker: true, from: "bottom" },
  leaves: { n: 30, kind: "leaf", colors: ["150,200,110", "210,170,80", "110,170,120"], r: [5, 10], vx: [-6, 10], vy: [18, 44], alpha: [0.55, 0.9], sway: 36, spin: true, from: "top" },
  notes: { n: 22, kind: "glyph", glyphs: ["♪", "♫", "♩", "♬"], colors: ["180,240,245", "255,230,170"], r: [16, 30], vx: [-6, 6], vy: [-30, -14], alpha: [0.35, 0.8], sway: 30, from: "bottom" },
  flicker: { n: 26, kind: "dot", colors: ["200,190,170"], r: [0.8, 1.8], vx: [-5, 5], vy: [-6, 6], alpha: [0.1, 0.4], sway: 8 },
  motes: { n: 54, kind: "dot", colors: ["255,230,170", "255,245,215"], r: [0.8, 2.4], vx: [4, 14], vy: [-4, 8], alpha: [0.25, 0.85], sway: 10, flicker: true },
  confetti: { n: 38, kind: "rect", colors: ["255,154,208", "255,214,120", "130,220,230", "190,160,255"], r: [3, 6], vx: [-8, 8], vy: [14, 40], alpha: [0.55, 0.9], sway: 26, spin: true, from: "top" },
  hearts: { n: 22, kind: "heart", colors: ["255,160,190", "255,200,215", "240,140,170"], r: [6, 14], vx: [-6, 6], vy: [-36, -14], alpha: [0.3, 0.75], sway: 24, from: "bottom" },
  sparkle: { n: 34, kind: "spark", colors: ["255,235,190", "255,205,225"], r: [3, 8], vx: [-2, 2], vy: [-2, 2], alpha: [0.3, 1], flicker: true },
  shoot: { n: 60, kind: "dot", colors: ["255,255,255", "200,210,255"], r: [0.6, 1.6], vx: [0, 0], vy: [0, 0], alpha: [0.2, 1], flicker: true, shooting: true },
  petals: { n: 26, kind: "petal", colors: ["230,110,140", "245,160,180", "200,70,100"], r: [6, 12], vx: [-8, 8], vy: [16, 38], alpha: [0.55, 0.9], sway: 32, spin: true, from: "top" }
};

export default function Ambient({ preset }) {
  const ref = useRef(null);
  useEffect(() => {
    const cfg = PRESETS[preset]; const cv = ref.current;
    if (!cfg || !cv) return undefined;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const ctx = cv.getContext("2d"); let W = 0; let H = 0; let raf = 0; let last = performance.now(); let flash = 0; let nextFlash = 6000 + Math.random() * 6000; let shoot = null; let nextShoot = 2500;
    const fit = () => { const d = Math.min(window.devicePixelRatio || 1, 1.5); W = window.innerWidth; H = window.innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = `${W}px`; cv.style.height = `${H}px`; ctx.setTransform(d, 0, 0, d, 0, 0); };
    fit(); window.addEventListener("resize", fit);
    const mk = (initial) => {
      const p = { r: rnd(...cfg.r), vx: rnd(...cfg.vx), vy: rnd(...cfg.vy), a: rnd(...cfg.alpha), c: pick(cfg.colors), g: cfg.glyphs ? pick(cfg.glyphs) : "", ph: rnd(0, TAU), rot: rnd(0, TAU), vr: cfg.spin ? rnd(-1.5, 1.5) : 0 };
      p.x = rnd(-0.05, 1.05) * W;
      if (initial || !cfg.from) p.y = rnd(0, H); else p.y = cfg.from === "top" ? -20 : H + 20;
      return p;
    };
    const ps = Array.from({ length: cfg.n }, () => mk(true));
    const draw = (p, t) => {
      const a = p.a * (cfg.flicker ? 0.65 + 0.35 * Math.sin(t / 380 + p.ph) : 1);
      ctx.fillStyle = `rgba(${p.c},${a})`;
      if (cfg.kind === "blob") { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, `rgba(${p.c},${a})`); g.addColorStop(1, `rgba(${p.c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); return; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (cfg.kind === "dot") { if (preset === "embers") { ctx.shadowColor = `rgba(${p.c},.9)`; ctx.shadowBlur = 8; } ctx.beginPath(); ctx.arc(0, 0, p.r, 0, TAU); ctx.fill(); }
      else if (cfg.kind === "glyph") { ctx.rotate(-p.rot); ctx.font = `${p.r}px "Bodoni Moda", serif`; ctx.fillText(p.g, 0, 0); }
      else if (cfg.kind === "leaf") { ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.45, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(30,60,30,${a * 0.5})`; ctx.beginPath(); ctx.moveTo(-p.r, 0); ctx.lineTo(p.r, 0); ctx.stroke(); }
      else if (cfg.kind === "rect") { ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); }
      else if (cfg.kind === "spark") { const k = p.r * (0.7 + 0.3 * Math.sin(t / 300 + p.ph)); ctx.rotate(-p.rot); ctx.beginPath(); ctx.moveTo(0, -k); ctx.lineTo(k * 0.25, -k * 0.25); ctx.lineTo(k, 0); ctx.lineTo(k * 0.25, k * 0.25); ctx.lineTo(0, k); ctx.lineTo(-k * 0.25, k * 0.25); ctx.lineTo(-k, 0); ctx.lineTo(-k * 0.25, -k * 0.25); ctx.closePath(); ctx.fill(); }
      else if (cfg.kind === "heart") { ctx.rotate(-p.rot); const s = p.r; ctx.beginPath(); ctx.moveTo(0, s * 0.35); ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.5, -s, 0, -s * 0.45); ctx.bezierCurveTo(s * 0.5, -s, s, -s * 0.3, 0, s * 0.35); ctx.fill(); }
      else if (cfg.kind === "petal") { ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.bezierCurveTo(p.r * 0.9, -p.r * 0.4, p.r * 0.6, p.r * 0.8, 0, p.r); ctx.bezierCurveTo(-p.r * 0.6, p.r * 0.8, -p.r * 0.9, -p.r * 0.4, 0, -p.r); ctx.fill(); }
      ctx.restore();
    };
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, W, H);
      if (preset === "motes") { const g = ctx.createLinearGradient(W * 0.9, 0, W * 0.3, H); g.addColorStop(0, "rgba(255,235,180,0.17)"); g.addColorStop(1, "rgba(255,235,180,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(W * 0.7, 0); ctx.lineTo(W, 0); ctx.lineTo(W * 0.5, H); ctx.lineTo(W * 0.05, H); ctx.closePath(); ctx.fill(); }
      ps.forEach((p, i) => {
        p.x += (p.vx + (cfg.sway ? Math.sin(now / 1100 + p.ph) * cfg.sway : 0)) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const out = p.y < -40 || p.y > H + 40 || p.x < -60 || p.x > W + 60;
        if (out) ps[i] = mk(false);
        draw(p, now);
      });
      if (preset === "flicker") {
        const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
        v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, `rgba(0,0,0,${0.5 + 0.1 * Math.sin(now / 90) * Math.sin(now / 230)})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
        nextFlash -= dt * 1000; if (nextFlash <= 0) { flash = 1; nextFlash = 8000 + Math.random() * 9000; }
        if (flash > 0) { const k = flash > 0.6 ? flash : flash > 0.4 ? 0.1 : flash; ctx.fillStyle = `rgba(210,225,255,${Math.max(0, k) * 0.22})`; ctx.fillRect(0, 0, W, H); flash -= dt * 2.2; }
      }
      if (cfg.shooting) {
        nextShoot -= dt * 1000;
        if (nextShoot <= 0 && !shoot) { shoot = { x: rnd(0.1, 0.9) * W, y: rnd(0, 0.35) * H, life: 0 }; nextShoot = 3500 + Math.random() * 5000; }
        if (shoot) { shoot.life += dt; const k = shoot.life / 0.9; const x = shoot.x + k * 360; const y = shoot.y + k * 170; const g = ctx.createLinearGradient(x, y, x - 130, y - 62); g.addColorStop(0, `rgba(255,255,255,${1 - k})`); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 130, y - 62); ctx.stroke(); if (k >= 1) shoot = null; }
      }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", fit); };
  }, [preset]);
  return <canvas ref={ref} aria-hidden="true" style={{ inset: 0, pointerEvents: "none", position: "fixed", zIndex: 1 }} />;
}
