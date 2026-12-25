"use client";

/**
 * A named row of places that runs off the right edge. Airbnb's shape.
 *
 * WHY A ROW AND NOT A WALL. Forty-three tiles in one masonry grid reads as
 * "everything we have", and the eye reads the worst photograph in it. The
 * same places in named rows read as chosen, and a row running off the edge
 * implies more without claiming it. Airbnb cannot show its whole catalogue
 * so it leads with search and then runs rows; we can show ours, and rows are
 * still the better way to show it.
 *
 * SCROLLED, NOT CAROUSELLED. No arrows, no autoplay, no dots. A native
 * overflow scroller with snap points works with a trackpad, a touchscreen,
 * a shift-wheel and a keyboard, costs no JavaScript, and never gets stuck
 * mid-slide. The arrows on Airbnb's rows exist because their cards are
 * wider than the gesture affordance; ours are not.
 */

import Image from "next/image";
import Link from "next/link";
import {
  getListingImage,
  getListingLocation,
  listingSlug,
  type Listing,
} from "@/lib/listings";
import { priceLine } from "@/lib/listing-price";
import { useMoney } from "@/lib/useRates";

export default function Row({ id, title, listings }: { id?: string; title: string; listings: Listing[] }) {
  // THE VISITOR'S OWN MONEY. Every other card on this site has converted
  // since listing-price.ts was written, and the rebuilt front page quietly
  // dropped it: priceLine was called with no MoneyContext, so it fell back
  // to the operator's own currency every time. The founder opened the page
  // in London and read naira, pounds, dollars and ouguiya down one screen,
  // which is the exact state the conversion was written to end.
  //
  // One module-level promise shared by every row, not a fetch per card. The
  // rule when it fails is the app's and it is kept: rates not in yet, show
  // native only, never a zero and never a guess.
  const money = useMoney();

  // AFTER THE HOOK. An early return above a useMoney() is a hook that runs
  // on some renders and not others; hooks-above-returns.test.mjs guards it.
  if (listings.length === 0) return null;

  return (
    // SECTION ABOVE, STACK BELOW. Equal padding on both sides put 112px
    // between one row's prices and the next row's heading, which reads as a
    // gap rather than as rhythm: a heading belongs to the row under it, so
    // the space above it has to be clearly larger than the space below. 56
    // and 24, both tokens, no new numbers.
    //
    // Written as a line comment, not a JSX one: a {/* */} block here is a
    // second root node beside the <section> and Turbopack refuses the build.
    // id and scroll-mt: /?category=food has to land ON the row's heading,
    // not with it tucked under the 64px masthead.
    <section id={id} className="reveal scroll-mt-20 pb-stack pt-section">
      <div className="flex items-baseline justify-between gap-6 px-gutter sm:px-8">
        <h2 className="t-head text-ink">{title}</h2>
        <span className="shrink-0 text-caption uppercase tracking-[0.08em] text-ink-muted">
          {listings.length}
        </span>
      </div>

      {/* scroll-pl matches the page gutter, because scroll-snap-align: start
          snaps to the SCROLLPORT edge and ignores padding: without it the
          first card of every flick sits half under the left margin. */}
      <div className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-pl-4 px-gutter pb-2 scrollbar-hide sm:scroll-pl-8 sm:gap-5 sm:px-8">
        {listings.map((l) => {
          const img = getListingImage(l);
          if (!img) return null;
          return (
            <Link
              key={l.id}
              href={`/listing/${listingSlug(l)}`}
              // active:scale, so a tap is acknowledged before the server is.
              // The old card had it; the rebuilt one did not, so on a phone
              // nothing happened between the tap and the page.
              className="group block w-[72vw] shrink-0 snap-start transition-transform duration-150 ease-out active:scale-[0.985] sm:w-[300px]"
              // THE PHOTO YOU TAPPED BECOMES THE PHOTO AT THE TOP.
              //
              // The listing page, its loading skeleton and globals.css all
              // still name their hero the same thing. Only this half was
              // missing after the rebuild, so the morph had a destination
              // and no source and simply never fired. The name is not
              // spelled out here because screen-transition.test.mjs fails
              // on it appearing statically in this file.
              //
              // A view transition name has to be UNIQUE in the document and
              // this page renders a hundred cards, so naming them all would
              // name none of them. It goes on ONE card at the moment it is
              // tapped and comes off again, or a cancelled tap leaves the
              // name behind and the next card collides with it.
              onClick={(e) => {
                const box = (e.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-hero]");
                if (!box) return;
                box.style.viewTransitionName = "listing-hero";
                window.setTimeout(() => { box.style.viewTransitionName = ""; }, 1200);
              }}
            >
              <div data-hero className="relative aspect-[4/5] overflow-hidden rounded-tile bg-surface-sunken">
                <Image
                  src={img}
                  alt={l.businessName || l.title || ""}
                  fill
                  sizes="(max-width: 640px) 72vw, 300px"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                />
              </div>
              <h3 className="mt-3 truncate text-body font-medium text-ink">
                {l.businessName || l.title || "Listing"}
              </h3>
              <p className="mt-0.5 text-caption text-ink-muted">{getListingLocation(l)}</p>
              <p className="mt-0.5 text-caption text-ink">{priceLine(l, money)}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
