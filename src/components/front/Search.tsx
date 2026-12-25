"use client";

/**
 * Airbnb's pill, which is the one control a marketplace front page owes you.
 *
 * Theirs is Where / When / Who in a single rounded bar with a filled round
 * button on the end, sitting directly under the masthead, and it is the
 * most copied object on the web for a reason: it says "this site is for
 * finding a specific thing" before you have read a word.
 *
 * Ours is Where and What, because Sabię has no calendar on the front page
 * and asking for dates we cannot use would be a form that lies. Two fields,
 * one divider, one action.
 *
 * IT FILTERS IN PLACE rather than navigating. The whole catalogue is already
 * in the page, read once on the server, so a round trip to a results page
 * would be slower than the answer. /explore still exists and still redirects
 * here for the bookmarks that point at it.
 */

import { Search as SearchIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import type { KnownCity } from "@/lib/listings";

export default function Search({
  cities,
  city,
  onCity,
  term,
  onTerm,
}: {
  cities: KnownCity[];
  city: string | null;
  onCity: (id: string | null) => void;
  term: string;
  onTerm: (t: string) => void;
}) {
  const box = useRef<HTMLInputElement>(null);

  // THE CURSOR LANDS IN THE FIELD. The hero's button is an anchor to #find,
  // and scroll-behavior: smooth on <html> does the travel; without this the
  // page merely moves and the visitor has to click again to start typing.
  // Hash first for a direct link, then hashchange for the button itself,
  // which does not reload.
  useEffect(() => {
    const focus = () => {
      if (window.location.hash === "#find") box.current?.focus({ preventScroll: true });
    };
    focus();
    window.addEventListener("hashchange", focus);
    return () => window.removeEventListener("hashchange", focus);
  }, []);

  return (
    <form
      role="search"
      onSubmit={(e) => e.preventDefault()}
      className="flex w-full max-w-[560px] items-stretch overflow-hidden rounded-control border border-line bg-card"
    >
      <label className="flex min-w-0 flex-[0_0_38%] flex-col justify-center px-5 py-3">
        <span className="text-caption uppercase tracking-[0.08em] text-ink-muted">Where</span>
        {/* A native select, not a bespoke sheet. It is one field on a front
            page, it has five options, and the platform's own control is
            faster, reachable by keyboard and correct on every phone. */}
        <select
          value={city ?? ""}
          onChange={(e) => onCity(e.target.value || null)}
          aria-label="Where are you going?"
          // py-2 -my-2: the control measured 24px tall inside a pill that is
          // far bigger, so the touchable part was a third of what it looked
          // like. The padding is cancelled by the margin, so nothing moves.
          className="-my-2 -ml-0.5 mt-0.5 w-full appearance-none bg-transparent py-2 text-body text-ink outline-none"
        >
          <option value="">Everywhere</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <span aria-hidden className="my-3 w-px shrink-0 bg-line" />

      <label className="flex min-w-0 flex-1 flex-col justify-center px-5 py-3">
        <span className="text-caption uppercase tracking-[0.08em] text-ink-muted">What</span>
        {/* 16px and it has to stay 16px: Safari zooms a focused input under
            16 and does not zoom back. ios-viewport.test.mjs guards it. */}
        <input
          ref={box}
          value={term}
          onChange={(e) => onTerm(e.target.value)}
          placeholder="Stays, food, a barber"
          aria-label="What are you looking for?"
          className="mt-0.5 w-full bg-transparent text-body text-ink outline-none placeholder:text-ink-muted"
        />
      </label>

      {/* The one filled thing here, in the action colour with a charcoal
          label. Never white on gold, which measures 2.01:1. */}
      <button
        type="submit"
        aria-label="Search"
        className="flex shrink-0 items-center justify-center bg-action px-7 text-action-ink transition-colors hover:bg-action-hover"
      >
        <SearchIcon className="h-5 w-5" />
      </button>
    </form>
  );
}
