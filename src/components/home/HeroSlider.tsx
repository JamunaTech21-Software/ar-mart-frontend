"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";

const INTERVAL_MS = 6000;

/**
 * Hero slider (PDF 01): native horizontal scroll-snap, so touch swiping works without extra code,
 * plus the dots. It advances by itself until the visitor points at, focuses or touches it, and never
 * when they prefer reduced motion.
 */
export function HeroSlider({ children }: { children: ReactNode }) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false);

  function goTo(i: number) {
    const track = trackRef.current;
    if (!track) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: i * track.clientWidth, behavior: reduced ? "instant" : "smooth" });
  }

  useEffect(() => {
    if (count < 2 || paused || stopped) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      const track = trackRef.current;
      if (!track || document.hidden) return;
      const next = (Math.round(track.scrollLeft / track.clientWidth) + 1) % count;
      track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [count, paused, stopped]);

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={en.home.heroLabel}
      className="relative h-[180px] min-w-0 overflow-hidden rounded-card border border-border bg-cream md:h-[403px] md:bg-banner"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => setStopped(true)}
    >
      <div
        ref={trackRef}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={en.home.slideOf(i + 1, count)}
            // Links in slides that are out of view must not take keyboard focus.
            inert={i !== index}
            className="relative h-full w-full shrink-0 snap-start overflow-hidden"
          >
            {slide}
          </div>
        ))}
      </div>
      {count > 1 ? (
        <div className="absolute bottom-[35px] left-11 flex items-center gap-2 max-md:hidden">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={en.home.goToSlide(i + 1)}
              aria-current={i === index ? "true" : undefined}
              onClick={() => {
                setStopped(true);
                goTo(i);
              }}
              className={cn(
                "relative h-1.5 rounded-pill transition-[width] before:absolute before:-inset-x-1 before:-inset-y-3",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                i === index ? "w-[26px] bg-primary" : "w-2 bg-line",
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
