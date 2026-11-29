import React, { useEffect, useRef } from "react";

// The painting, brought to life in a way that suits what it shows (WebGL). Each room picks its own effect:
//  swirl   Starry Night: the brush strokes twist around your cursor, stars glow.
//  fog     Wanderer above the Sea of Fog: mist drifts across, and parts where you move.
//  wind    Wheat Field with Cypresses: wind runs through the field; move to make a gust.
//  punch   Stag at Sharkey's: a heartbeat of zoom, grain, and a hard hit when you press.
//  ripple  Water Lilies: raindrops land on the pond, and your cursor makes rings.
//  lantern The Nightmare: it's nearly black, you see only by your own lantern, and it flickers and glitches.
//  prism   Playful: colours split and slide around your cursor.
//  gild    The Kiss: gold leaf glitters, and a bright sheen follows you.
//  drift   Depth: the scene breathes and shifts with your cursor like parallax.
//  twinkle Stars twinkle on their own and flare when you pass.
//  candle  Warm candlelight that flickers around the cursor.
// If WebGL is missing or the person prefers less motion, this renders nothing and the still painting stays.
export const FX = { swirl: 0, fog: 1, wind: 2, punch: 3, ripple: 4, lantern: 5, prism: 6, gild: 7, drift: 8, twinkle: 9, candle: 10 };

const VERT = "attribute vec2 p; varying vec2 v; void main(){ v = p*0.5+0.5; gl_Position = vec4(p,0.0,1.0); }";
const FRAG = `
precision highp float;
varying vec2 v; uniform sampler2D tex; uniform vec2 res; uniform vec2 imgRes; uniform vec2 mouse; uniform float t; uniform float press; uniform float fx; uniform vec2 focus;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0 - 2.0*f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5; float s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
vec3 S(vec2 uv){
  float ca = res.x / res.y; float ia = imgRes.x / imgRes.y;
  vec2 s = ca > ia ? vec2(1.0, ia / ca) : vec2(ca / ia, 1.0);
  vec2 st = (uv - vec2(0.5, focus.y)) * s + vec2(0.5, focus.y);
  return texture2D(tex, st).rgb;
}
void main(){
  float ca = res.x / res.y;
  vec2 q = v * vec2(ca, 1.0); vec2 m = mouse * vec2(ca, 1.0); vec2 d = q - m; float r = length(d);
  vec2 uv = v; vec3 c;
  if (fx < 0.5) { // swirl
    vec2 flow = vec2(sin(q.y*7.0 + t*0.5) + sin(q.y*13.0 - t*0.3), cos(q.x*6.0 + t*0.45) + cos(q.x*11.0 + t*0.35)) * 0.0021;
    float fall = exp(-r*r*12.0); float a = fall * (1.5 + press*2.2) * sin(t*0.6 + r*8.0 + 1.0);
    mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a)); vec2 sw = (m + R*d) - q;
    uv = v + (flow + sw*0.55) / vec2(ca, 1.0); c = S(uv);
    float lum = dot(c, vec3(0.3, 0.59, 0.11)); c += vec3(1.0, 0.82, 0.45) * pow(lum, 2.6) * fall * (0.7 + press*0.8);
  } else if (fx < 1.5) { // fog
    uv += (vec2(fbm(q*2.0 + t*0.05), fbm(q*2.0 + 5.0 - t*0.04)) - 0.5) * 0.012; c = S(uv);
    float f = smoothstep(0.32, 0.85, fbm(q*vec2(1.5, 3.2) + vec2(t*0.05, t*0.01)));
    float f2 = smoothstep(0.4, 0.9, fbm(q*vec2(2.6, 4.5) - vec2(t*0.08, 0.0) + 9.0));
    float clear = smoothstep(0.0, 0.42, r + 0.04 * sin(t));
    float amt = (f*0.6 + f2*0.4) * (0.35 + 0.5*(1.0 - v.y)) * clear;
    c = mix(c, vec3(0.84, 0.88, 0.95), amt * 0.62);
  } else if (fx < 2.5) { // wind
    float field = smoothstep(0.62, 0.05, v.y); float gust = noise(vec2(v.x*3.0 - t*0.7, v.y*2.0)) * 2.0 - 1.0;
    uv.x += (sin(v.y*46.0 + t*2.4 + v.x*9.0) * 0.0032 + gust * 0.0045) * field;
    uv += (vec2(fbm(q*2.5 + t*0.06), fbm(q*2.5 + 4.0 - t*0.05)) - 0.5) * 0.006 * (1.0 - field);
    float push = exp(-r*r*9.0); uv += d / (r + 0.06) * push * 0.022 * (1.0 + press*2.0) / vec2(ca, 1.0);
    c = S(uv); c += vec3(0.1, 0.085, 0.025) * (sin(v.y*60.0 + t*3.0 + v.x*14.0) * 0.5 + 0.5) * field * 0.5;
  } else if (fx < 3.5) { // punch
    float beat = pow(sin(t*2.1) * 0.5 + 0.5, 7.0); float z = 1.0 - 0.013*beat - press*0.055;
    uv = (uv - 0.5) * z + 0.5 + (mouse - 0.5) * -0.012;
    float ab = 0.002 + press*0.012 + beat*0.002;
    c = vec3(S(uv + vec2(ab, 0.0)).r, S(uv).g, S(uv - vec2(ab, 0.0)).b);
    c += (hash(v * res + t) - 0.5) * 0.07;
    float vig = smoothstep(0.95, 0.25, length(v - 0.5)); c *= 0.62 + 0.38*vig - press*0.18;
  } else if (fx < 4.5) { // ripple
    vec2 off = vec2(0.0); float spec = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i); float ph = t*0.3 + fi*0.37; float age = fract(ph); float id = floor(ph);
      vec2 p = vec2(hash(vec2(fi, id)) * ca, hash(vec2(id, fi + 3.0)));
      vec2 dd = q - p; float rr = length(dd); float ring = rr - age*0.55;
      float w = sin(ring*70.0) * smoothstep(0.07, 0.0, abs(ring)) * (1.0 - age);
      off += dd / (rr + 0.001) * w * 0.012; spec += w;
    }
    float wm = sin(r*58.0 - t*5.0) * exp(-r*5.5) * (0.6 + press*1.2); off += d / (r + 0.001) * wm * 0.011; spec += wm;
    uv += off / vec2(ca, 1.0); c = S(uv); c += vec3(0.8, 0.95, 1.0) * spec * 0.07;
  } else if (fx < 5.5) { // lantern
    float g = step(0.986, hash(vec2(floor(t*9.0), 3.0))); uv.x += g * 0.012 * sin(v.y*70.0 + t*40.0); c = S(uv);
    float fl = 0.5 + 0.5*sin(t*13.0) * 0.5 + 0.3*sin(t*7.3) + 0.2*sin(t*29.0);
    float light = exp(-r*r*(5.0 + fl*1.6));
    c *= 0.14 + 1.05 * light; c *= mix(vec3(0.62, 0.7, 0.95), vec3(1.15, 0.92, 0.66), light);
    c += vec3(0.04, 0.0, 0.0) * g * 6.0;
  } else if (fx < 6.5) { // prism
    vec2 sh = (mouse - v) * (0.012 + press*0.02) + vec2(sin(t*0.5), cos(t*0.4)) * 0.0025;
    c = vec3(S(uv + sh).r, S(uv).g, S(uv - sh).b);
    float a = sin(t*0.25) * 0.35; float ca2 = cos(a); float sa2 = sin(a);
    c = vec3(dot(c, vec3(0.667 + 0.333*ca2, 0.333 - 0.333*ca2 - 0.577*sa2, 0.333 - 0.333*ca2 + 0.577*sa2)),
             dot(c, vec3(0.333 - 0.333*ca2 + 0.577*sa2, 0.667 + 0.333*ca2, 0.333 - 0.333*ca2 - 0.577*sa2)),
             dot(c, vec3(0.333 - 0.333*ca2 - 0.577*sa2, 0.333 - 0.333*ca2 + 0.577*sa2, 0.667 + 0.333*ca2)));
    c = c * 1.06 + vec3(0.0, 0.0, 0.0);
  } else if (fx < 7.5) { // gild
    uv += (vec2(fbm(q*3.0 + t*0.07), fbm(q*3.0 + 6.0 - t*0.06)) - 0.5) * 0.002; c = S(uv);
    float lum = dot(c, vec3(0.3, 0.59, 0.11));
    vec2 gq = q * 150.0; vec2 cell = floor(gq); float n = hash(cell); float dot2 = smoothstep(0.42, 0.0, length(fract(gq) - vec2(0.3 + 0.4*hash(cell + 7.0), 0.3 + 0.4*hash(cell + 13.0))));
    float sp = pow(max(0.0, sin(t*(0.8 + 3.0*n) + n*60.0)), 22.0) * step(0.93, n) * smoothstep(0.28, 0.5, lum) * dot2;
    c += vec3(1.0, 0.92, 0.62) * sp * 1.6;
    float band = smoothstep(0.09, 0.0, abs(dot(d, normalize(vec2(1.0, -0.55))))) * smoothstep(0.7, 0.0, r);
    c += vec3(1.0, 0.82, 0.45) * band * lum * 0.7 * (0.8 + press);
  } else if (fx < 8.5) { // drift
    float z = 1.04 + 0.018 * sin(t*0.22); uv = (uv - 0.5) / z + 0.5;
    uv += (mouse - 0.5) * vec2(0.03, 0.018) * (0.4 + (1.0 - v.y) * 0.9);
    c = S(uv); float glow = exp(-r*r*5.0); c += vec3(1.0, 0.8, 0.55) * glow * 0.09 * (1.0 + press);
  } else if (fx < 9.5) { // twinkle
    uv += (vec2(fbm(q*2.0 + t*0.04), fbm(q*2.0 + 3.0 - t*0.03)) - 0.5) * 0.005; c = S(uv);
    float lum = dot(c, vec3(0.3, 0.59, 0.11));
    vec2 gq = q * 220.0; vec2 cell = floor(gq); float n = hash(cell);
    float dot2 = smoothstep(0.55, 0.0, length(fract(gq) - 0.5));
    float tw = (sin(t*(1.5 + 2.5*n) + n*50.0) * 0.5 + 0.5) * dot2;
    float near = exp(-r*r*26.0);
    c += vec3(1.0, 0.97, 0.85) * smoothstep(0.45, 0.85, lum) * (tw*0.9 + near*1.3) * (0.4 + press);
  } else { // candle
    float fl = 0.78 + 0.22*sin(t*9.0 + sin(t*3.1)*2.0) * (0.6 + 0.4*sin(t*23.0));
    uv.x += sin(v.y*24.0 + t*3.0) * 0.0022 * exp(-r*r*6.0); c = S(uv);
    float lum = dot(c, vec3(0.3, 0.59, 0.11)); float glow = exp(-r*r*7.0);
    c *= 0.72 + 0.28 * fl; c += vec3(1.0, 0.66, 0.3) * glow * (0.12 + lum * 0.5) * fl * (1.0 + press*0.8);
    c *= mix(vec3(0.9, 0.84, 0.95), vec3(1.08, 0.97, 0.86), glow);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

export default function LiquidPaint({ src, focusY = 0.4, fx = "swirl" }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return undefined;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return undefined;
    const sh = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, VERT); const fs = sh(gl.FRAGMENT_SHADER, FRAG); if (!vs || !fs) return undefined;
    const pg = gl.createProgram(); gl.attachShader(pg, vs); gl.attachShader(pg, fs); gl.linkProgram(pg);
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) return undefined;
    gl.useProgram(pg);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pg, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pg, n);
    const u = { res: U("res"), imgRes: U("imgRes"), mouse: U("mouse"), t: U("t"), press: U("press"), focus: U("focus"), tex: U("tex"), fx: U("fx") };
    const fxId = FX[fx] != null ? FX[fx] : 0;
    const tex = gl.createTexture(); let ready = false; let iw = 1; let ih = 1;
    const img = new Image();
    img.onload = () => {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      iw = img.naturalWidth; ih = img.naturalHeight; ready = true;
    };
    img.src = src;
    const start = fxId === 5 ? { x: 0.55, y: 0.55 } : { x: 0.7, y: 0.65 };
    const mouse = { x: start.x, y: start.y, tx: start.x, ty: start.y }; let press = 0; let pt = 0; let visible = true; let raf = 0; let shown = false; let still = performance.now();
    const move = (e) => { const r = cv.getBoundingClientRect(); if (!r.width) return; mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = 1 - (e.clientY - r.top) / r.height; still = performance.now(); };
    const down = () => { pt = 1; }; const up = () => { pt = 0; };
    window.addEventListener("pointermove", move, { passive: true }); window.addEventListener("pointerdown", down); window.addEventListener("pointerup", up);
    const io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; }); io.observe(cv);
    const fit = () => { const d = Math.min(window.devicePixelRatio || 1, 1.5); const w = Math.round(cv.clientWidth * d * 0.75); const h = Math.round(cv.clientHeight * d * 0.75); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } };
    const t0 = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (!ready || !visible || document.hidden) return;
      fit();
      // with no cursor around (a phone, or nobody moving) the light wanders by itself so it never sits dead
      if (now - still > 3500) { const s = (now - t0) / 1000; mouse.tx = 0.5 + 0.32 * Math.sin(s * 0.35); mouse.ty = 0.55 + 0.25 * Math.sin(s * 0.27 + 1.2); }
      mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08; press += (pt - press) * 0.12;
      gl.uniform2f(u.res, cv.width, cv.height); gl.uniform2f(u.imgRes, iw, ih); gl.uniform2f(u.mouse, mouse.x, mouse.y); gl.uniform1f(u.t, (now - t0) / 1000); gl.uniform1f(u.press, press);
      gl.uniform2f(u.focus, 0.5, focusY); gl.uniform1f(u.fx, fxId); gl.uniform1i(u.tex, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!shown) { shown = true; cv.style.opacity = "1"; }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("pointermove", move); window.removeEventListener("pointerdown", down); window.removeEventListener("pointerup", up); const ext = gl.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); };
  }, [src, focusY, fx]);
  return <canvas ref={ref} aria-hidden="true" style={{ height: "100%", inset: 0, opacity: 0, position: "absolute", transition: "opacity 1.2s", width: "100%" }} />;
}
