"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";

import { useUnlockCamo } from "@/components/camo/camo-shell";
import { sections } from "@/lib/sections";

/** Distance between two bearings on the tape, in px. */
const BEARING = 120;
/** Design width of the strip, used until the real width is measured. */
const STRIP_WIDTH = 600;
/** Where a section's top lands when you jump to it: below the 16px offset and 48px strip. */
const ARRIVAL_OFFSET = 96;
/** The camo band behind the header. The strip turns solid once it scrolls past it. */
const CAMO_HEIGHT = 480;
const STRIP_BOTTOM = 64;

const count = sections.length;
const mod = (n: number) => ((n % count) + count) % count;

// The tape repeats sections 3 bearings either side so it can wrap like a compass.
// Slot k shows section mod(k). Covering k in [-3, count + 2] keeps the 600px window
// filled for every position in [0, count).
const slots = Array.from({ length: count + 6 }, (_, i) => i - 3);

/** Scroll position at which each section counts as reached. */
function sectionAnchors() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  return sections.map(({ id }, i) => {
    const el = document.getElementById(id);
    if (i === 0 || !el) return 0;
    const top = el.getBoundingClientRect().top + window.scrollY - ARRIVAL_OFFSET;
    return Math.min(Math.max(top, 0), maxScroll);
  });
}

/** Fractional section index for the current scroll, e.g. 1.5 is halfway from Now to Skills. */
function bearingFor(scrollY: number, anchors: number[]) {
  for (let i = anchors.length - 1; i >= 0; i--) {
    const start = anchors[i] ?? 0;
    if (scrollY < start) continue;
    const end = anchors[i + 1];
    if (end === undefined || end <= start) return i;
    return i + Math.min((scrollY - start) / (end - start), 1);
  }
  return 0;
}

/** Tape translation that puts `bearing` under the centre marker. */
const tapeOffset = (bearing: number, stripWidth = STRIP_WIDTH) =>
  stripWidth / 2 - (bearing + 3) * BEARING - BEARING / 2;

/** How loud a bearing's label is: the one under the marker, then the hovered one, then its neighbours. */
function labelTone(distance: number, hovered: boolean) {
  if (distance === 0) return "font-medium text-foreground";
  if (hovered) return "text-foreground";
  return distance === 1 ? "text-muted-foreground" : "text-faint";
}

export function CompassNav() {
  const navRef = useRef<HTMLElement>(null);
  const tapeRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [solid, setSolid] = useState(false);
  const unlock = useUnlockCamo();

  useEffect(() => {
    let frame = 0;
    // Red Tiger's challenge, a full 360: the compass reaches the last bearing, then comes back round to the first.
    // Scrolling and jumping both count, since a jump scrolls the page too.
    let reachedEnd = false;
    const update = () => {
      frame = 0;
      const bearing = bearingFor(window.scrollY, sectionAnchors());
      // Move the tape directly so scrolling never waits on a React render.
      if (tapeRef.current) {
        tapeRef.current.style.transform = `translateX(${tapeOffset(bearing, navRef.current?.clientWidth)}px)`;
      }
      const index = Math.round(bearing);
      if (index === count - 1) reachedEnd = true;
      else if (index === 0 && reachedEnd) unlock("red-tiger");
      setActive(index);
      setSolid(window.scrollY + STRIP_BOTTOM > CAMO_HEIGHT);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [unlock]);

  const jumpTo = (index: number) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: sectionAnchors()[index] ?? 0,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <nav
      ref={navRef}
      aria-label="Sections"
      className={`relative h-12 w-full max-w-150 overflow-hidden rounded-lg transition-colors duration-200 ${solid ? "bg-hud/95" : "bg-hud/76"}`}
    >
      <div
        ref={tapeRef}
        className="compass-ticks absolute inset-y-0 left-0 flex will-change-transform"
        style={{ transform: `translateX(${tapeOffset(0)}px)` }}
      >
        {slots.map((k) => {
          const index = mod(k);
          const { id, label } = sections[index];
          // Distance from the marker, wrapping around the tape.
          const raw = Math.abs(index - mod(active));
          const distance = Math.min(raw, count - raw);
          const isActive = distance === 0;
          const isHovered = hovered === index;
          // Repeats outside the real range are decoration for the wrap.
          const isPrimary = k >= 0 && k < count;

          return (
            <div key={k} className="relative h-12 shrink-0" style={{ width: BEARING }}>
              {/* The bearing's own tick reaches down towards its label on hover. The rest come from compass-ticks. */}
              <span
                aria-hidden
                className={`absolute top-0 left-15 w-px transition-[height,background-color] duration-200 ease-out-quint ${isHovered ? "h-3.5" : "h-2.75"} ${isActive || isHovered ? "bg-tint" : "bg-white/55"}`}
              />
              {/* Fills the whole bearing so the tap target is 120 by 48. */}
              <a
                href={`#${id}`}
                onClick={jumpTo(index)}
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
                aria-current={isActive && isPrimary ? "location" : undefined}
                aria-hidden={isPrimary ? undefined : true}
                tabIndex={isPrimary ? undefined : -1}
                className={`absolute inset-0 pt-5 text-center text-label outline-none transition-colors duration-150 ease-out-quint focus-visible:text-foreground focus-visible:underline ${labelTone(distance, isHovered)}`}
              >
                {label}
              </a>
            </div>
          );
        })}
      </div>

      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-linear-to-r from-hud to-transparent"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-linear-to-l from-hud to-transparent"
      />
      <svg
        aria-hidden
        viewBox="0 0 11 7"
        className="pointer-events-none absolute top-0 left-1/2 h-1.75 w-2.75 -translate-x-1/2 fill-tint"
      >
        <path d="M0 0h11L5.5 7z" />
      </svg>
      {/* Outline drawn last so the edge fades don't cover it, and as a ring so the tape keeps the full width. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-white/8 ring-inset" />
    </nav>
  );
}
