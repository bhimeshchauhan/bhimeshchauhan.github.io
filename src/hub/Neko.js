// A fork of lots-o-nekos (https://github.com/raynecloudy/lots-o-nekos), itself a modified oneko.js (https://github.com/adryd325/oneko.js/).
//
// MIT License
// Copyright (c) 2025 rayne cloudy
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
// files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy,
// modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software
// is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be
// included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
// EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
// IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
// DEALINGS IN THE SOFTWARE.
//
// What this fork changes:
//  - fixes setPosition/moveTo (they wrote y into x) and the recursive sprite-source helper;
//  - the sprite can be transformed (hop, squash, rotate) through `fx`, drawn on top of its normal position;
//  - a small tween engine and `perform(name, options)`: tricks the cat does on command (sit, jump, spin, flip, roll, playDead,
//    beg), bouncing on a point that can move (the mouse) and eating. While a trick runs the cat stops walking (`busy`).

const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const ease = {
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2),
  out: (t) => 1 - (1 - t) ** 3
};

export class Oneko extends EventTarget {
  static sourceOptions = ["ace", "black", "bunny", "calico", "default", "eevee", "esmeralda", "fox", "ghost", "gray", "jess", "kina", "lucy", "maia", "maria", "mike", "silver", "silversky", "snuupy", "spirit", "tora", "valentine"];

  static tricks = ["sit", "jump", "spin", "flip", "roll", "playDead", "beg"];

  static createDatabaseSourceURL(name) {
    return `https://raw.githubusercontent.com/raynecloudy/oneko_db/refs/heads/master/${encodeURIComponent(name)}.png`;
  }

  static canInitialize() {
    return typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _initialized = false;
  busy = false;
  fx = null;

  spriteSets = {
    idle: [[-3, -3]],
    alert: [[-7, -3]],
    scratchSelf: [[-5, 0], [-6, 0], [-7, 0]],
    scratchWallN: [[0, 0], [0, -1]],
    scratchWallS: [[-7, -1], [-6, -2]],
    scratchWallE: [[-2, -2], [-2, -3]],
    scratchWallW: [[-4, 0], [-4, -1]],
    tired: [[-3, -2]],
    sleeping: [[-2, 0], [-2, -1]],
    N: [[-1, -2], [-1, -3]],
    NE: [[0, -2], [0, -3]],
    E: [[-3, 0], [-3, -1]],
    SE: [[-5, -1], [-5, -2]],
    S: [[-6, -3], [-7, -2]],
    SW: [[-5, -3], [-6, -1]],
    W: [[-4, -2], [-4, -3]],
    NW: [[-1, 0], [-1, -1]]
  };

  constructor(options) {
    super();
    if (!Oneko.canInitialize()) return;
    const o = options || {};
    this.x = o.x ?? 16;
    this.y = o.y ?? 16;
    this.speed = o.speed ?? 10;
    this.size = o.size ?? 32;
    this.allowedTargetDistance = o.allowedTargetDistance ?? 48;
    this.source = o.source ?? Oneko.createDatabaseSourceURL("default");
    this.updateSpeed = o.updateSpeed ?? 100;
    this.loopAnimating = o.loopAnimating ?? true;
    this.skipAlertAnimation = o.skipAlertAnimation ?? false;
    this.allowedIdleAnimations = o.allowedIdleAnimations ?? ["sleeping", "scratchSelf", "scratchWallN", "scratchWallE", "scratchWallS", "scratchWallW"];
    this.yawnDuration = o.yawnDuration ?? 8;
    this.sleepDuration = o.sleepDuration ?? 192;
    this.scratchDuration = o.scratchDuration ?? 9;
    this.maxAlertDuration = o.maxAlertDuration ?? 7;

    this.element = document.createElement("div");
    this.element.className = "oneko";
    this.element.setAttribute("aria-hidden", "true");
    Object.assign(this.element.style, { position: "fixed", pointerEvents: "none", imageRendering: "pixelated", zIndex: 2147483647 });
    document.body.appendChild(this.element);

    this.targetX = this.x;
    this.targetY = this.y;
    this.frameCount = 0;
    this.idleTime = 0;
    this.idleAnimation = null;
    this.idleAnimationFrame = 0;
    this.lastFrameTimestamp = 0;

    this.draw();
    this.onAnimationFrame = this.onAnimationFrame.bind(this);
    window.requestAnimationFrame(this.onAnimationFrame);
    this._initialized = true;
  }

  isInitialized() { return this._initialized; }

  setTarget(x, y) { this.targetX = x; this.targetY = y; return this; }
  setPosition(x, y) { this.x = x; this.y = y; return this; }
  moveTo(x, y) { this.targetX = x; this.targetY = y; this.x = x; this.y = y; return this; }

  onAnimationFrame(timestamp) {
    if (!this.element.isConnected) return this;
    if (!this.lastFrameTimestamp) this.lastFrameTimestamp = timestamp;
    if (timestamp - this.lastFrameTimestamp > this.updateSpeed) {
      this.lastFrameTimestamp = timestamp;
      this.frame();
    }
    if (this.loopAnimating === true) window.requestAnimationFrame(this.onAnimationFrame);
    return this;
  }

  setSprite(setName, frame) {
    const set = this.spriteSets[setName];
    const sprite = set[frame % set.length];
    this.element.style.backgroundPosition = `${sprite[0] * this.size}px ${sprite[1] * this.size}px`;
    return this;
  }

  resetIdleAnimation() { this.idleAnimation = null; this.idleAnimationFrame = 0; return this; }

  idle() {
    if (this.idleTime === 1) this.dispatchEvent(new Event("stopRunning"));
    this.idleTime += 1;
    if (this.idleTime > 10 && Math.floor(Math.random() * 200) === 0 && this.idleAnimation == null && this.allowedIdleAnimations.length > 0) {
      const options = [];
      const allowed = (n) => this.allowedIdleAnimations.includes(n);
      if (allowed("sleeping")) options.push("sleeping");
      if (allowed("scratchSelf")) options.push("scratchSelf");
      if (this.x < this.size && allowed("scratchWallW")) options.push("scratchWallW");
      if (this.y < this.size && allowed("scratchWallN")) options.push("scratchWallN");
      if (this.x > window.innerWidth - this.size && allowed("scratchWallE")) options.push("scratchWallE");
      if (this.y > window.innerHeight - this.size && allowed("scratchWallS")) options.push("scratchWallS");
      this.idleAnimation = options[Math.floor(Math.random() * options.length)];
    }
    switch (this.idleAnimation) {
      case "sleeping":
        if (this.idleAnimationFrame < this.yawnDuration) { this.setSprite("tired", 0); break; }
        this.setSprite("sleeping", Math.floor(this.idleAnimationFrame / 4));
        if (this.idleAnimationFrame > this.sleepDuration) this.resetIdleAnimation();
        break;
      case "scratchWallN": case "scratchWallS": case "scratchWallE": case "scratchWallW": case "scratchSelf":
        this.setSprite(this.idleAnimation, this.idleAnimationFrame);
        if (this.idleAnimationFrame > this.scratchDuration) this.resetIdleAnimation();
        break;
      default:
        this.setSprite("idle", 0);
        return this;
    }
    this.idleAnimationFrame += 1;
    return this;
  }

  frame() {
    if (this.busy) return this; // a trick is running; it owns the sprite
    this.frameCount += 1;
    const diffX = this.x - this.targetX;
    const diffY = this.y - this.targetY;
    const distance = Math.sqrt(diffX ** 2 + diffY ** 2);
    if (distance < this.speed || distance < this.allowedTargetDistance) { this.idle(); this.draw(); return this; }
    this.idleAnimation = null;
    this.idleAnimationFrame = 0;
    if (this.skipAlertAnimation === false) {
      if (this.idleTime > 1) {
        this.setSprite("alert", 0);
        this.idleTime = Math.min(this.idleTime, this.maxAlertDuration);
        this.idleTime -= 1;
        if (this.idleTime === 1) this.dispatchEvent(new Event("startRunning"));
        this.draw();
        return this;
      }
    } else if (this.idleTime > 1) {
      this.idleTime = 1;
      this.dispatchEvent(new Event("startRunning"));
    }
    let direction = diffY / distance > 0.5 ? "N" : "";
    direction += diffY / distance < -0.5 ? "S" : "";
    direction += diffX / distance > 0.5 ? "W" : "";
    direction += diffX / distance < -0.5 ? "E" : "";
    this.setSprite(direction, this.frameCount);
    this.x -= (diffX / distance) * this.speed;
    this.y -= (diffY / distance) * this.speed;
    this.x = Math.min(Math.max(this.size / 2, this.x), window.innerWidth - this.size / 2);
    this.y = Math.min(Math.max(this.size / 2, this.y), window.innerHeight - this.size / 2);
    this.draw();
    return this;
  }

  draw() {
    const s = this.element.style;
    s.width = `${this.size}px`;
    s.height = `${this.size}px`;
    s.left = `${this.x - this.size / 2}px`;
    s.top = `${this.y - this.size / 2}px`;
    s.backgroundImage = `url(${this.source})`;
    s.backgroundSize = `${this.size * 8}px`;
    const f = this.fx;
    s.transformOrigin = (f && f.origin) || "50% 100%";
    s.transform = f ? `translateY(${f.dy || 0}px) rotate(${f.rot || 0}deg) scale(${f.sx == null ? 1 : f.sx}, ${f.sy == null ? 1 : f.sy})` : "";
    this.dispatchEvent(new Event("draw"));
    return this;
  }

  // ---- tricks -------------------------------------------------------------------------------------------------------------

  wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

  // Run fn(t) for t from 0 to 1 over ms, drawing each frame.
  tween(ms, fn) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        if (!this.element.isConnected) { resolve(); return; }
        const t = Math.min(1, (now - t0) / ms);
        fn(t);
        this.draw();
        if (t < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  // One hop: up and down in an arc, stretching in the air and squashing on landing. `follow` lets it drift toward a moving point.
  async hop(height, ms, rot = 0, follow = null) {
    const origin = rot ? "50% 55%" : "50% 100%";
    await this.tween(ms, (t) => {
      const a = 4 * t * (1 - t);
      this.fx = { dy: -height * a, rot: rot * ease.inOut(t), sx: 1 - 0.08 * a, sy: 1 + 0.14 * a, origin };
      if (follow) { const p = follow(); this.x += (p.x - this.x) * 0.18; this.y += (p.y - this.y) * 0.18; }
    });
    await this.tween(140, (t) => { const q = Math.sin(t * Math.PI); this.fx = { dy: 0, rot: 0, sx: 1 + 0.16 * q, sy: 1 - 0.2 * q, origin: "50% 100%" }; });
  }

  async perform(name, options) {
    if (!this._initialized || this.busy) return false;
    const o = options || {};
    this.busy = true;
    this.idleTime = 0;
    this.resetIdleAnimation();
    this.dispatchEvent(new Event("trick"));
    try {
      switch (name) {
        case "sit":
          this.setSprite("idle", 0);
          await this.tween(1700, (t) => { this.fx = { sy: 1 + 0.035 * Math.sin(t * Math.PI * 6), origin: "50% 100%" }; });
          break;
        case "jump":
          this.setSprite("alert", 0);
          await this.hop(58, 520);
          break;
        case "flip":
          this.setSprite("alert", 0);
          await this.hop(80, 780, -360);
          break;
        case "spin":
          for (let i = 0; i < 24; i += 1) { this.setSprite(DIRS[i % 8], i); this.draw(); await this.wait(75); }
          break;
        case "roll":
          this.setSprite("tired", 0);
          await this.tween(1150, (t) => { this.fx = { rot: 720 * ease.inOut(t), dy: -4 * Math.sin(t * Math.PI), origin: "50% 55%" }; });
          break;
        case "playDead":
          this.setSprite("tired", 0);
          await this.tween(350, (t) => { this.fx = { rot: 90 * ease.out(t), origin: "50% 80%" }; });
          await this.wait(1900);
          this.setSprite("alert", 0);
          await this.tween(300, (t) => { this.fx = { rot: 90 * (1 - ease.out(t)), origin: "50% 80%" }; });
          break;
        case "beg":
          this.setSprite("alert", 0);
          await this.tween(1900, (t) => { const w = Math.sin(t * Math.PI * 5); this.fx = { sy: 1.1 + 0.04 * w, dy: -2 * Math.abs(w), origin: "50% 100%" }; });
          break;
        case "bounce": {
          const n = o.times || 3;
          for (let i = 0; i < n; i += 1) { this.setSprite("alert", 0); await this.hop(Math.max(22, 50 - i * 9), 420 - i * 35, 0, o.follow || null); }
          break;
        }
        case "eat":
          for (let i = 0; i < 10; i += 1) {
            this.setSprite("scratchSelf", i);
            this.fx = { dy: i % 2 ? 1 : -1, rot: i % 2 ? 4 : -4, origin: "50% 100%" };
            this.draw();
            await this.wait(150);
          }
          break;
        default:
          break;
      }
    } finally {
      this.fx = null;
      this.busy = false;
      this.setSprite("idle", 0);
      this.draw();
      this.dispatchEvent(new Event("trickend"));
    }
    return true;
  }
}
