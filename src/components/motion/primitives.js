import React, { useRef } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform
} from "framer-motion";

const EASE = [0.22, 1, 0.36, 1];

// Fade + rise when scrolled into view (once).
export const Reveal = ({ children, delay = 0, y = 28, as = "div", ...rest }) => {
  const Comp = motion[as];
  return (
    <Comp
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
      {...rest}
    >
      {children}
    </Comp>
  );
};

// Counts up from 0 when visible. SSR/no-JS shows the final value.
export const CountUp = ({ to, prefix = "", suffix = "" }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  React.useEffect(() => {
    if (!inView || !ref.current) return undefined;
    const controls = animate(0, to, {
      duration: 1.8,
      ease: "easeOut",
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = `${prefix}${Math.round(v)}${suffix}`;
      }
    });
    return () => controls.stop();
  }, [inView, to, prefix, suffix]);
  return <span ref={ref}>{`${prefix}${to}${suffix}`}</span>;
};

// Child gently follows the cursor while hovered.
export const Magnetic = ({ children, strength = 0.35 }) => {
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16 });
  const sy = useSpring(y, { stiffness: 220, damping: 16 });
  return (
    <motion.div
      ref={ref}
      style={{ x: sx, y: sy, display: "inline-block" }}
      onMouseMove={(e) => {
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength);
        y.set((e.clientY - r.top - r.height / 2) * strength);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
};

export const ScrollProgress = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return (
    <motion.div
      aria-hidden="true"
      style={{
        scaleX,
        transformOrigin: "0 50%",
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        background: "var(--accent)",
        zIndex: 200
      }}
    />
  );
};

const OUT_EXPO = [0.16, 1, 0.3, 1];

// Headline whose words rise out of a mask, staggered, when it scrolls into view. Renders plain text for screen readers.
export const SplitReveal = ({ text, as = "h2", delay = 0, stagger = 0.055, chars = false, ...rest }) => {
  const Comp = motion[as];
  return (
    <Comp aria-label={text} initial="hide" whileInView="show" viewport={{ once: true, margin: "-10%" }} transition={{ staggerChildren: chars ? 0.02 : stagger, delayChildren: delay }} {...rest}>
      {text.split(" ").map((w, i) => (
        <React.Fragment key={i}>
          <span aria-hidden="true" style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", padding: "0 0.04em 0.14em", margin: "0 -0.04em -0.14em" }}>
            {chars ? [...w].map((c, k) => (
              <motion.span key={k} style={{ display: "inline-block" }} variants={{ hide: { y: "115%" }, show: { y: 0, transition: { duration: 0.8, ease: OUT_EXPO } } }}>{c}</motion.span>
            )) : (
              <motion.span style={{ display: "inline-block" }} variants={{ hide: { y: "115%", rotate: 4 }, show: { y: 0, rotate: 0, transition: { duration: 1, ease: OUT_EXPO } } }}>
                {w}
              </motion.span>
            )}
          </span>
          {" "}
        </React.Fragment>
      ))}
    </Comp>
  );
};

// Child drifts vertically against the scroll (speed in px at each end).
export const Parallax = ({ children, speed = 60, ...rest }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [speed, -speed]);
  return <motion.div ref={ref} style={{ y }} {...rest}>{children}</motion.div>;
};

// Block that eases up, scales and fades as it leaves the top of the screen (hero exit).
export const ScrollAway = ({ children, ...rest }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  return <motion.div ref={ref} style={{ y, opacity }} {...rest}>{children}</motion.div>;
};

const Word = ({ w, p, range }) => {
  const opacity = useTransform(p, range, [0.16, 1]);
  return <motion.span style={{ opacity }}>{w} </motion.span>;
};
// Text that lights up word by word as you scroll through it.
export const ScrollWords = ({ text, ...rest }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(" ");
  return (
    <p ref={ref} aria-label={text} {...rest}>
      {words.map((w, i) => <Word key={i} w={w} p={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />)}
    </p>
  );
};

// Big outlined words sliding sideways with the scroll; rows alternate direction.
export const ScrollMarquee = ({ rows }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const fwd = useTransform(scrollYProgress, [0, 1], ["8%", "-28%"]);
  const back = useTransform(scrollYProgress, [0, 1], ["-28%", "8%"]);
  return (
    <div ref={ref} className="marquee" aria-hidden="true">
      {rows.map((r, i) => (
        <motion.div key={i} className={`mq-row${i % 2 ? " alt" : ""}`} style={{ x: i % 2 ? back : fwd }}>
          {[0, 1, 2].map((k) => <span key={k}>{r}</span>)}
        </motion.div>
      ))}
    </div>
  );
};

// Card entrance: clip-path opens and the card settles from slightly small.
export const ClipReveal = ({ children, delay = 0, ...rest }) => (
  <motion.div
    initial={{ clipPath: "inset(14% 5% 14% 5% round 18px)", opacity: 0, scale: 0.95, y: 30 }}
    whileInView={{ clipPath: "inset(0% 0% 0% 0% round 8px)", opacity: 1, scale: 1, y: 0 }}
    viewport={{ once: true, margin: "-60px" }}
    transition={{ duration: 1.1, delay, ease: OUT_EXPO }}
    {...rest}
  >
    {children}
  </motion.div>
);

// Section Stack: each child pins near the top while the next slides over it; the one underneath scales down and dims. Plain flow on small screens.
export const StackItem = ({ children, index = 0, total = 1 }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const depth = total - index - 1;
  const scale = useTransform(scrollYProgress, [0, 1], [1, depth ? 1 - 0.05 * depth - 0.03 : 0.97]);
  const filter = useTransform(scrollYProgress, [0, 1], ["brightness(1)", depth ? "brightness(0.55)" : "brightness(1)"]);
  return (
    <div ref={ref} className="stk">
      <motion.div className="stk-in" style={{ scale, filter, top: `calc(5.5rem + ${index * 1.1}rem)` }}>{children}</motion.div>
    </div>
  );
};
