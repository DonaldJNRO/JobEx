"use client";

/**
 * The front page, composed.
 *
 * A client component only because the index's hover preview and the
 * masthead's scroll state need the browser. The listings themselves arrive
 * as props, read once on the server, so the markup ships with all of them in
 * it: the index is the product and a crawler has to see it.
 *
 * Deliberately NOT HomeFeed. Nothing here imports a component that existed
 * this morning. The city picker, the category chips, the masonry wall, the
 * skeleton and the app strip are all gone from the door; the wall and its
 * filters still exist at /explore, which is where somebody who wants to
 * browse by category goes.
 */

import { useMemo } from "react";
import type { Listing, KnownCity } from "@/lib/listings";
import { listingSlug, listingPlace } from "@/lib/listings";
import { pickHero } from "@/lib/hero-listing";
import Masthead from "./Masthead";
import Opening from "./Opening";
import Claim from "./Claim";
import Index from "./Index";
import Base from "./Base";

export default function Front({
  listings,
  cities,
  failed,
}: {
  listings: Listing[];
  cities: KnownCity[];
  /** The read failed, as opposed to returning nothing. They are not the same. */
  failed: boolean;
}) {
  const hero = useMemo(() => pickHero(listings, listingSlug), [listings]);

  // The index is ordered by place and then by name, which is what an index
  // is. The feed's "most complete listing first" ranking is a feed's job;
  // a catalogue that reorders itself is not a catalogue.
  const ordered = useMemo(
    () =>
      [...listings].sort((a, b) => {
        const pa = listingPlace(a).city || "";
        const pb = listingPlace(b).city || "";
        return pa.localeCompare(pb) || (a.businessName || a.title || "").localeCompare(b.businessName || b.title || "");
      }),
    [listings],
  );

  const where = cities.length
    ? cities
        .slice(0, 2)
        .map((c) => c.name)
        .join(" and ")
    : "Lagos";

  return (
    <div className="bg-surface">
      <Masthead />
      {hero && <Opening listing={hero} count={listings.length} where={where} />}
      <Claim />
      {failed ? (
        // AN OUTAGE IS NOT AN EMPTY MARKETPLACE. Said plainly, in the page's
        // own voice, rather than rendering an index with no rows and letting
        // a visitor conclude there is nothing here.
        <section className="px-gutter py-section sm:px-8">
          <p className="t-head max-w-[26ch] text-ink">We could not load the places just now.</p>
          <p className="mt-3 max-w-[40ch] text-body text-ink-muted">
            That is us, not you. Refreshing usually does it.
          </p>
        </section>
      ) : (
        <Index listings={ordered} where={where} />
      )}
      <Base />
    </div>
  );
}
