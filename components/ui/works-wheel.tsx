"use client";

import * as React from "react";
import Image from "next/image";

export interface WorksWheelItem {
  title: string;
  image: string;
  href?: string;
}

interface WorksWheelProps {
  items: WorksWheelItem[];
  children?: React.ReactNode;
  label?: string;
  action?: string;
  onActiveChange?: (index: number) => void;
  onOpen?: (index: number) => void;
}

/* Geometry. The card is measured against the stage; everything else is measured
   against the card, so a narrow stage - where the card is capped by width, not
   height - scales the whole wheel down with it instead of leaving a small card
   swinging on a huge drum. The three that matter are tuned together: STEP
   against DRUM sets how hard the neighbours rotate away, and DRUM against LENS
   decides whether they land inside the frame or run off it. */
const RING_CARD_H = 0.34; // leaves room for the entire ring
const FRONT_CARD_H = 0.72; // expands the selected screenshot
const CARD_RATIO = 1.45; // card width / height
const STEP = 40; // degrees between cards on the drum
const DRUM = 2.22; // drum radius, in card heights - and everything below likewise
const LENS = 2.7; // perspective distance
const RING_R = 1.14; // ring radius
/* The drum alone hangs the work on a plumb line. It isn't one: the strip curves
   away round an arc whose centre sits off to the LEFT, so the piece at the front
   is at the arc's near point - dead centre - and its neighbours have already
   swung back left as well as up and down. BOW is that arc's radius; nothing else
   makes the difference between a stack of cards and a wheel seen side on. */
const BOW = 1.82;
/** Items either side of the front still worth drawing. Past this a card is
    edge-on, and further round it would stack up on the vanishing point. */
const CULL = 1.6;

// Keep each project face-on for part of its share of the page scroll.
const HOLD = 0.35;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Stage = { w: number; h: number };

const rad = (deg: number) => (deg * Math.PI) / 180;

/** How far left the arc has carried something that has turned `drumDeg` off the
    front. Zero at the front, so the piece being read stays centred. */
const bowAt = (drumDeg: number, bow: number) =>
  -bow * (1 - Math.cos(rad(drumDeg)));

/** Both states in one chain: the ring terms fall away as `m` reaches the drum,
    and the drum terms are still zero while the ring is up. The bow is applied
    first, in the wheel's own plane, so it slides the card sideways rather than
    turning with it - and perspective still shrinks it with distance. */
function place(
  ringDeg: number,
  drumDeg: number,
  ringR: number,
  drumR: number,
  bow: number,
  m: number,
) {
  return (
    `translateX(${m * bowAt(drumDeg, bow)}px)` +
    ` rotateZ(${(1 - m) * ringDeg}deg) translateY(${-(1 - m) * ringR}px)` +
    ` rotateX(${m * drumDeg}deg) translateZ(${m * drumR}px)`
  );
}

export function WorksWheel({ items, children, label = "Selected Work", action = "View", onActiveChange, onOpen }: WorksWheelProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const spacerRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const wheelRef = React.useRef<HTMLDivElement>(null);
  const captionRef = React.useRef<HTMLSpanElement>(null);
  const cards = React.useRef<(HTMLElement | null)[]>([]);
  const drag = React.useRef<{ y: number; scrollY: number } | null>(null);
  const dragged = React.useRef(false);
  const [active, setActive] = React.useState(0);
  const count = items.length;
  function scrollToTurn(next: number) {
    const track = trackRef.current;
    const panel = panelRef.current;
    const spacer = spacerRef.current;
    if (!track || !panel || !spacer || !count) return;
    const start = window.scrollY + track.getBoundingClientRect().top - parseFloat(getComputedStyle(panel).top);
    const step = spacer.offsetHeight / (count + HOLD);
    window.scrollTo({ top: start + clamp(next, 0, count) * step, behavior: "instant" });
  }

  React.useEffect(() => { onActiveChange?.(active); }, [active, onActiveChange]);

  React.useEffect(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    const panel = panelRef.current;
    const spacer = spacerRef.current;
    if (!stage || !track || !panel || !spacer || !count) return;
    let frame = 0;
    let size: Stage = { w: stage.clientWidth, h: stage.clientHeight };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lastTurn = -1;
    let pinTop = 0;
    let scrollStep = 1;
    const draw = () => {
      frame = 0;
      const progress = clamp((pinTop - track.getBoundingClientRect().top) / scrollStep, 0, count);
      const whole = Math.floor(progress);
      const phase = clamp((progress - whole - HOLD) / (1 - HOLD), 0, 1);
      const turn = reduced.matches ? Math.round(progress) : whole + phase * phase * (3 - 2 * phase);
      if (turn === lastTurn) return;
      lastTurn = turn;
      const m = clamp(turn, 0, 1);
      const pos = Math.max(0, turn - 1);
      const ringWidth = Math.min(size.h * RING_CARD_H * CARD_RATIO, size.w * 0.46);
      const frontWidth = Math.min(size.h * FRONT_CARD_H * CARD_RATIO, size.w * 0.94);
      const w = lerp(ringWidth, frontWidth, m);
      const h = w / CARD_RATIO;
      const ring = h * RING_R;
      const drum = h * DRUM;
      const scale = clamp(2 * Math.PI * ring / count * 0.82 / (w || 1), 0.16, 1);
      stage.style.perspective = h * LENS + "px";
      if (wheelRef.current) wheelRef.current.style.transform = `translateZ(${-m * drum}px)`;
      cards.current.forEach((card, i) => {
        if (!card) return;
        const d = i - pos;
        card.style.width = w + "px";
        card.style.height = h + "px";
        card.style.transform = "translate(-50%, -50%) " + place(d * 360 / count, d * STEP, ring, drum, h * BOW, m);
        card.style.visibility = m > 0.5 && Math.abs(d) > CULL ? "hidden" : "visible";
        card.style.zIndex = String(Math.round(100 - Math.abs(d) * 2));
        const face = card.firstElementChild as HTMLElement;
        face.style.transform = `scale(${lerp(scale, 1, m)})`;
      });
      if (captionRef.current) captionRef.current.style.opacity = String(1 - m);
      setActive(clamp(Math.round(pos), 0, count - 1));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const measure = () => {
      size = { w: stage.clientWidth, h: stage.clientHeight };
      pinTop = parseFloat(getComputedStyle(panel).top);
      scrollStep = Math.max(1, spacer.offsetHeight / (count + HOLD));
      lastTurn = -1;
      schedule();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(spacer);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    reduced.addEventListener("change", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      reduced.removeEventListener("change", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [count]);

  return (
    <div ref={trackRef}>
      <div ref={panelRef} className="sticky top-16 grid w-full items-center md:grid-cols-[minmax(0,1fr)_clamp(14rem,21%,21rem)]">
        <div ref={stageRef} role="group" aria-label="Project wheel" tabIndex={0}
          className="relative h-[clamp(13rem,51svh,110vw)] min-w-0 cursor-grab overflow-clip select-none focus-visible:-outline-offset-2 focus-visible:outline-accent active:cursor-grabbing md:h-[82svh]"
          onPointerDown={e => {
            dragged.current = false;
            if (e.pointerType === "mouse" && e.button === 0) drag.current = { y: e.clientY, scrollY: window.scrollY };
          }}
          onPointerMove={e => {
            if (!drag.current) return;
            const distance = drag.current.y - e.clientY;
            if (Math.abs(distance) < 5 && !dragged.current) return;
            dragged.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            window.scrollTo({ top: drag.current.scrollY + distance, behavior: "instant" });
          }}
          onPointerLeave={() => { if (!dragged.current) drag.current = null; }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
          onClickCapture={e => { if (dragged.current && e.detail) { e.preventDefault(); e.stopPropagation(); } }}
        >
          <div ref={wheelRef} className="absolute top-1/2 left-1/2 [transform-style:preserve-3d]">
            {items.map((item, i) => {
              const Tag = item.href ? "a" : "button";
              return <Tag key={item.title} href={item.href} aria-label={action + " " + item.title}
                ref={(node: HTMLElement | null) => { cards.current[i] = node; }}
                onFocus={e => { if (e.currentTarget.matches(":focus-visible")) scrollToTurn(i + 1); }}
                onClick={() => { scrollToTurn(i + 1); onOpen?.(i); }}
                className="group absolute cursor-pointer focus-visible:outline-accent [backface-visibility:hidden]">
                <span className="relative block size-full overflow-hidden">
                  <Image src={item.image} alt="" fill sizes="(max-width: 767px) 94vw, min(86vh, 75vw)" draggable={false} className="object-contain" />
                </span>
              </Tag>;
            })}
          </div>
          <span ref={captionRef} className="pointer-events-none absolute inset-0 grid place-items-center font-display text-2xl italic sm:text-4xl">{label}</span>
        </div>
        <div className="px-6 py-5 md:pl-2 md:pr-8">
          <label className="block text-xs font-mono uppercase tracking-widest text-fg-secondary md:hidden" htmlFor="project-picker">Project index</label>
          <select id="project-picker" value={active} onChange={e => scrollToTurn(Number(e.target.value) + 1)} className="mt-2 w-full rounded bg-bg-tertiary p-2 md:hidden">
            {items.map((item,i) => <option key={item.title} value={i}>{item.title}</option>)}
          </select>
          <ol aria-label="Project index" className="hidden md:block">
            {items.map((item,i) => <li key={item.title}><button type="button" aria-pressed={active === i} onClick={() => scrollToTurn(i + 1)}
              className={`w-full cursor-pointer py-2 text-left text-sm transition-colors hover:text-fg-primary ${active === i ? "font-semibold text-accent" : "text-fg-secondary"}`}>{item.title}</button></li>)}
          </ol>
          {children}
        </div>
      </div>
      <div ref={spacerRef} aria-hidden="true" style={{ height: `calc(${count + HOLD} * clamp(14rem, 50svh, 32rem))` }} />
    </div>
  );
}

export default WorksWheel;
