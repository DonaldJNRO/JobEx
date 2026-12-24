"use client";

/**
 * The front page's own bar. Not the app's Navbar.
 *
 * The shared one is a cream strip with a border under it, sized to sit above
 * a rail. A door needs a bar that floats over a photograph and has no border
 * at all, and that turns solid once the photograph has scrolled past. Bending
 * one component into both shapes is how a Navbar ends up with four booleans,
 * so this is a second, smaller thing that does one job.
 */

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";

export default function Masthead() {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    // Past the hero, the bar needs its own ground or the wordmark lands on
    // cream and disappears. One rAF-throttled read, like the rest of the
    // scroll work on this site.
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        setSolid(window.scrollY > window.innerHeight * 0.75);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid ? "bg-surface" : "bg-transparent"
      }`}
    >
      <div className="flex h-16 items-center justify-between px-gutter sm:px-8">
        {/* THE WORDMARK ALREADY CONTAINS THE BEE, in the bowl of the b, so
            nothing is ever placed beside it. The PNG is the drawn lockup, the
            same file the app bar uses. Inverted over the photograph and back
            to ink once the bar is solid: one asset and a filter, rather than
            a second file to keep in step with the first.

            alt is empty because the link already carries the name; both and
            a screen reader says Sabię twice. */}
        <Link href="/" aria-label="Sabię, home" className="-ml-1 flex h-11 items-center px-1">
          <Image
            src="/images/sabie-wordmark.png"
            alt=""
            width={157}
            height={84}
            priority
            className={`h-10 w-auto transition-[filter] duration-300 ${
              solid ? "" : "brightness-0 invert"
            }`}
          />
        </Link>

        <nav className="flex items-center gap-6">
          <Link
            href="/how-it-works"
            className={`hidden text-body transition-colors sm:block ${
              solid ? "text-ink-muted hover:text-ink" : "text-surface/80 hover:text-surface"
            }`}
          >
            How it works
          </Link>
          <Link
            href="/auth/login"
            className={`text-body transition-colors ${
              solid ? "text-ink-muted hover:text-ink" : "text-surface/80 hover:text-surface"
            }`}
          >
            Log in
          </Link>
          {/* The one filled thing on the screen, in the action colour, with a
              charcoal label. Never white on gold: that measures 2.01:1. */}
          <Link
            href="/auth/signup"
            className="rounded-control bg-action px-5 py-2.5 text-body font-medium text-action-ink transition-colors hover:bg-action-hover"
          >
            Sign up
          </Link>
        </nav>
      </div>
    </header>
  );
}
