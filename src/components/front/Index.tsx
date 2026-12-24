"use client";

/**
 * Every place, as a printed index. This is the page's one device.
 *
 * WHY A LIST AND NOT A GRID OF PHOTOGRAPHS. All forty-three images were laid
 * out as a contact sheet and looked at. NINE of them are a LOGO rather than
 * a photograph of anywhere, and several more are unusable at any size: a man
 * photographing himself in a mirror, a close-up of floor tile, an unlit
 * container corridor. A wall of thumbnails shows every one of those at once
 * and the eye reads the worst, not the average. Every round of this redesign
 * that failed was a different attempt to make that wall look expensive.
 *
 * An index does not have the problem. Set as type, forty-three entries read
 * as a catalogue that knows what it has: name, place, kind, price, in
 * columns, with a rule between. The good photographs are upstairs in the
 * hero, where they are large and chosen. The rest are here, one at a time,
 * and only when somebody asks for one.
 *
 * THAT IS WHAT THE PREVIEW IS FOR. Point at a row and its photograph appears
 * in the panel beside the list. One image at a time rather than a hundred at
 * once, so a weak one is a glance instead of a wall, and it is the only part
 * of this page that could not be a printed page.
 *
 * IT IS A PANEL AND NOT A TOOLTIP, and that was a correction. The first
 * version followed the cursor, which is the fashionable version of this and
 * looked right in isolation: on a real screen it sat on top of the names of
 * the four rows around whichever one you were pointing at. A preview that
 * hides the list it is previewing is worse than no preview. The list now
 * takes the left column and the photograph has a column of its own, so
 * nothing is ever covered.
 *
 * NOTHING DEPENDS ON IT. The row is a link with its text in the markup; the
 * image is decoration layered on top for a pointer that can hover. A phone
 * gets the list, which is the same information, faster.
 */

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getListingImage,
  getListingLocation,
  getCategoryLabel,
  listingSlug,
  type Listing,
} from "@/lib/listings";
import { priceLine } from "@/lib/listing-price";

export default function Index({ listings, where }: { listings: Listing[]; where: string }) {
  const [hovered, setHovered] = useState<Listing | null>(null);
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    // A touch screen reports hover events it cannot really do, so the
    // preview is gated on the pointer actually being a pointer.
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setCanHover(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return (
    <section className="px-gutter py-section sm:px-8">
      <div className="flex items-baseline justify-between gap-6">
        <h2 className="t-head text-ink">Everything we have</h2>
        <p className="text-caption uppercase tracking-[0.08em] text-ink-muted">
          {listings.length} in {where}
        </p>
      </div>

      <div className="mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
      <ol className="border-t border-line">
        {listings.map((l, i) => (
          <li key={l.id} className="border-b border-line">
            <Link
              href={`/listing/${listingSlug(l)}`}
              onMouseEnter={() => setHovered(l)}
              onMouseLeave={() => setHovered((h) => (h === l ? null : h))}
              onFocus={() => setHovered(l)}
              onBlur={() => setHovered((h) => (h === l ? null : h))}
              className="group grid grid-cols-[2.5rem_1fr] items-baseline gap-x-4 gap-y-1 py-5 transition-colors sm:grid-cols-[3.5rem_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:gap-x-8"
            >
              {/* Tabular, so the column is a column and not a ragged edge. */}
              <span className="text-caption tabular-nums text-ink-muted">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 truncate text-body text-ink transition-colors group-hover:text-ink">
                {l.businessName || l.title || "Listing"}
              </span>
              <span className="col-start-2 text-caption text-ink-muted sm:col-start-3">
                {getListingLocation(l)}
              </span>
              <span className="col-start-2 text-caption text-ink-muted sm:col-start-4">
                {getCategoryLabel(l.role)}
              </span>
              <span className="col-start-2 text-caption tabular-nums text-ink sm:col-start-5 sm:text-right">
                {priceLine(l)}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      {/* STICKY, so it stays beside whichever part of a hundred-row list you
          have reached, and aria-hidden because it carries nothing the row
          does not already say in text. Only where a pointer can really
          hover: a touch screen reports hover events it cannot do, and this
          column does not exist below lg in any case. */}
      {canHover && (
        <aside aria-hidden className="hidden lg:block">
          <div className="sticky top-28">
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-surface-sunken">
              {hovered && getListingImage(hovered) && (
                <Image
                  src={getListingImage(hovered) as string}
                  alt=""
                  fill
                  sizes="320px"
                  className="object-cover"
                />
              )}
            </div>
            <p className="mt-3 min-h-[1.5em] text-caption text-ink-muted">
              {hovered
                ? hovered.businessName || hovered.title
                : "Point at a row to see it."}
            </p>
          </div>
        </aside>
      )}
      </div>
    </section>
  );
}
