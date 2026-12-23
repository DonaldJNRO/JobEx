"use client";

/**
 * Something that arrives when you reach it.
 *
 * WHY AN OBSERVER AND NOT A SCROLL HANDLER. A scroll listener runs on every
 * frame of every scroll and has to ask each of forty-three cards where it is,
 * which means forty-three layout reads a frame on the one page that must
 * never scroll badly. IntersectionObserver is answered by the compositor,
 * off the main thread, and only when something actually crosses the line.
 *
 * ONCE, AND THEN IT STOPS WATCHING. A card that fades out again when you
 * scroll back up is a toy. It also means the observer can unobserve
 * immediately, so a long feed does not carry live observers for everything
 * already read.
 *
 * THE HIDDEN STATE IS NOT SET HERE. globals.css applies it under
 * html[data-motion="on"], which a blocking script in layout.tsx sets before
 * the first paint, and only when the visitor has not asked for reduced
 * motion. So this component renders the same markup either way and the
 * failure mode of a bundle that never loads is a fully visible page.
 *
 * `rootMargin` brings the line 10% up from the bottom edge, so a card starts
 * moving slightly before it would otherwise appear rather than popping in at
 * the moment it touches the fold.
 */

import { useEffect, useRef, type ReactNode, type ElementType } from "react";

export default function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  rise,
  className,
}: {
  children: ReactNode;
  as?: ElementType;
  /** Milliseconds. Use the stagger helper below rather than inventing one. */
  delay?: number;
  /** Pixels of travel, when the default is wrong for this thing. */
  rise?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Nothing to do when the gate is off: the element is already visible and
    // there is no state to flip.
    if (document.documentElement.dataset.motion !== "on") return;

    // Already on screen at mount, which is every card above the fold. Flipping
    // it in the same effect still animates, because the browser has painted
    // the hidden state once already.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.reveal = "in";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.01 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-reveal=""
      className={className}
      style={{
        ...(delay ? { ["--delay" as string]: `${delay}ms` } : null),
        ...(rise !== undefined ? { ["--rise" as string]: `${rise}px` } : null),
      }}
    >
      {children}
    </Tag>
  );
}

/**
 * The stagger, as one function rather than a number typed at each call site.
 *
 * CAPPED, and that cap is the whole reason this is not just `i * 55`. The
 * wall deals cards down columns, so the twentieth card in a column would
 * otherwise wait 1.1 seconds after the first, and a visitor who scrolls fast
 * arrives to a row that has not started yet. Past the sixth the delay stops
 * growing: a sequence reads as a sequence after about four or five steps and
 * everything beyond that is just latency.
 */
export function stagger(index: number, step = 55, cap = 6): number {
  return Math.min(index, cap) * step;
}
