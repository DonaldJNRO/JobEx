"use client";

// "Where are you going?" — the app's city sheet, on the web.
//
// It is a sheet on a phone and a dropdown panel on a laptop, which is the
// same choice TikTok and Snapchat make: the shape follows the device, the
// content does not change.
//
// WHY IT SHOWS WHAT EACH CITY HAS. The cities collection carries the live
// categories per city, and the app renders them as chips so somebody sees
// that London is stays and food, and Bamako is stays only, BEFORE picking it
// rather than after landing on a thin feed. Reading them rather than deriving
// them matters: the office keeps that list in sync, and a feed that counts
// listings itself would disagree with the office the moment one is unpublished.
//
// The subtitle is Sabię's own line and stays verbatim. It is the honest
// version of a short city list, and it is the sentence that makes a small
// catalogue read as a decision instead of a gap.

import { useEffect, useRef, useState } from "react";
import Overlay from "./Overlay";
import { Check, ChevronDown, X } from "lucide-react";
import { flagFor } from "@/lib/city-flag";
import { CATEGORY_LABELS } from "@/lib/categories";
import type { KnownCity } from "@/lib/listings";

export default function CityPicker({
  cities,
  selected,
  onSelect,
  counts,
}: {
  cities: KnownCity[];
  selected: string | null;
  onSelect: (cityId: string | null) => void;
  /**
   * HOW MANY PLACES ARE ACTUALLY THERE, by city id.
   *
   * London sits at order 2 in the cities collection, second after Lagos,
   * and has two listings behind it. A picker that shows six equal rows
   * sends somebody into a city with nothing in it and lets them find out
   * afterwards, which is the slowest possible way to learn it.
   *
   * Saying the number on the row costs nothing and is the same honesty the
   * uncovered-country policy already applies to trips.
   */
  counts?: Record<string, number>;
}) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  // Escape closes, and the page behind does not scroll while a sheet is over
  // it. Both are what the booking modal already does.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onClick = (e: MouseEvent) => {
      if (panel.current && !panel.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    // Deferred, or the click that opened this closes it again.
    const t = setTimeout(() => window.addEventListener("mousedown", onClick), 0);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
      clearTimeout(t);
    };
  }, [open]);

  // ORDERED BY WHAT IS ACTUALLY THERE, not by the collection's `order`
  // field. That field had London at 2, ahead of Abuja's 12 and Jos's 10,
  // on the strength of two listings, and a tie at 4 between Bamako and
  // Jos. Nobody maintains it, and a hand-set rank that disagrees with the
  // catalogue is a rank that sends people to the emptiest city first.
  //
  // Falls back to `order` when counts are not in yet, so the sheet never
  // reshuffles under somebody's thumb as the feed arrives.
  const live = cities
    .filter((c) => !c.status || c.status === "live")
    .slice()
    .sort((a, b) => {
      const byDepth = (counts?.[b.id] ?? -1) - (counts?.[a.id] ?? -1);
      if (byDepth) return byDepth;
      return (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name);
    });
  const current = live.find((c) => c.id === selected);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        // NOTHING TO CHOOSE FROM IS NOT A CHOICE. The home page now renders
        // this from the first paint rather than waiting for the cities to
        // arrive, so that the sticky bar does not change height underneath
        // somebody. For the moment before they land there is no sheet worth
        // opening, so the trigger holds its place and does not respond.
        disabled={live.length === 0}
        /* THE LOUDEST THING ON THE HOME SCREEN WAS THE WORD "LAGOS".
           Measured at 390px: this was text-head at weight 700, 18px bold,
           against listing names at 16px semibold. The control that filters
           the feed was set heavier than any of the places in it, which is
           the chrome shouting over the product and a good part of why the
           page read as a brick. A step down to body puts it level with a
           name instead of above one; it is still the anchor of the bar. */
        className="inline-flex items-center gap-1.5 px-1 text-body font-medium tracking-tight text-ink disabled:cursor-default"
      >
        {current ? current.name : "Everywhere"}
        <ChevronDown className="h-4 w-4 text-ink-muted" />
      </button>

      {/* PORTALLED. This sheet lives inside the home page's sticky header,
          which carries backdrop-blur, and backdrop-filter makes that header
          the containing block for anything fixed inside it, by the same rule
          as a transform. So the sheet was pinned to a sixty pixel bar. */}
      {open && (
        <Overlay>
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-ink/40 sm:items-center">
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Where are you going?"
            // CREAM, AND A DANGLING CLASS. This was bg-card, #ffffff, on a
            // site whose every other surface is #FAF6ED: a white sheet over a
            // cream page, which is the mistake the rail and the listing
            // panels already had. It also carried a bare "sm:" with nothing
            // after it, left behind when the radius sweep removed
            // sm:rounded-2xl from the middle of the string.
            //
            // It separates from the page by the scrim behind it, which is
            // what a scrim is for, and by one hairline.
            // IT RISES. The sheet used to appear, fully formed, in one
            // frame, which is the single clearest tell that a thing is a div
            // and not an object. 20px, the lead travel, because it is a
            // surface rather than a card in a list.
            className="rise-in max-h-[85dvh] w-full overflow-y-auto border border-line bg-surface p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:max-w-md sm:pb-6"
            style={{ ["--rise" as string]: "20px" }}
          >
            <div className="mx-auto mb-5 h-1 w-10 bg-line sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="t-head text-ink">Where are you going?</h2>
                <p className="mt-1.5 text-body leading-relaxed text-ink-muted">
                  We go deep in a few places rather than thin everywhere. Your feed leans toward the city you pick.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="-mr-2 -mt-1 shrink-0 p-2 text-ink-muted hover:bg-surface-sunken"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-7 text-caption uppercase tracking-[0.08em] text-ink-muted">Live now</p>
            {/* NOT A PANEL INSIDE A PANEL. This list was bg-surface-sunken, so
                the sheet held a grey slab, and each city's categories were
                white chips inside that slab: three grounds stacked inside one
                dialog on a cream page. Hairlines between the rows do the
                separating and the sheet keeps one ground. */}
            <ul className="mt-2 border-t border-line">
              {live.map((c) => {
                const picked = c.id === selected;
                const flag = flagFor(c.country);
                return (
                  <li key={c.id} className="border-b border-line last:border-0">
                    <button
                      type="button"
                      onClick={() => { onSelect(c.id); setOpen(false); }}
                      aria-current={picked ? "true" : undefined}
                      className="flex w-full items-center gap-3 px-4 py-4 text-left hover:bg-surface"
                    >
                      {/* An emoji, at reading size. t-head put it at 20px on
                          a phone and 32px on a desktop, in the display role,
                          so a flag was set larger than the city it belongs
                          to and the row's tallest thing was a picture. */}
                      {flag && <span className="text-body leading-none" aria-hidden="true">{flag}</span>}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-2">
                          <span className="text-body font-medium text-ink">{c.name}</span>
                          {counts && (
                            <span className="text-caption text-ink-muted">
                              {counts[c.id] === 1 ? "1 place" : `${counts[c.id] ?? 0} places`}
                            </span>
                          )}
                        </span>
                        {/* ONE LINE, NOT FOUR BOXES. Each category was a
                            filled chip in a flex-wrap, so Lagos, which has
                            all four, broke onto a second row and left
                            "Events" sitting alone under the others while
                            Abuja, with two, did not. Rows of different
                            heights down a list read as broken. These are
                            facts about a city, so they are set the way every
                            other fact on this site is: 12px, muted, joined
                            by the separator the cards already use. */}
                        {!!c.categories?.length && (
                          <span className="mt-1 block text-caption text-ink-muted">
                            {c.categories
                              .map((id) => CATEGORY_LABELS[id as keyof typeof CATEGORY_LABELS] || id)
                              .join(" · ")}
                          </span>
                        )}
                      </span>
                      {picked && (
                        <Check className="h-4 w-4 shrink-0 text-ink" strokeWidth={2} aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* The way out of a city, without pretending we are everywhere. */}
            <button
              type="button"
              onClick={() => { onSelect(null); setOpen(false); }}
              className="mt-4 w-full px-4 py-3 text-body font-medium text-ink-muted hover:bg-surface-sunken"
            >
              Show me everywhere
            </button>
          </div>
        </div>
        </Overlay>
      )}
    </>
  );
}
