"use client";

/**
 * The front page, composed.
 *
 * THE BRIEF WAS A MIX OF THREE, and each one contributes a different thing:
 *
 *   SpaceX    a full-bleed photograph filling the screen, the headline on
 *             it bottom-left, an uppercase eyebrow above, one outlined
 *             button, and a nav that floats over it with no bar at all.
 *   Airbnb    the search pill directly under the masthead, and named rows
 *             of places that run off the right edge. This is what puts the
 *             photographs back: a row reads as chosen where a forty-three
 *             tile wall reads as inventory.
 *   Revolut   full-width bands down a long page, each one saying one thing,
 *             and a product element living on the hero rather than beside
 *             it.
 *
 * WHAT THIS REPLACED. The previous attempt set the whole catalogue as a
 * typographic index with the photographs hidden behind a hover. The
 * reasoning was that nine of the forty-three images are logos and several
 * more are unusable, so showing fewer was better. Followed to its end that
 * argument deletes the product from the product page: a travel site is
 * photographs, and weak ones shown well beat a price list. Rows are the
 * answer to a mixed catalogue, not an index.
 *
 * A client component because the search filters in place. The listings
 * arrive as props, read once on the server, so every row is in the markup.
 */

import { useMemo, useState } from "react";
import type { Listing, KnownCity } from "@/lib/listings";
import { listingSlug, categoryOf, CATEGORY_LABELS, inCity, areaIndexFrom } from "@/lib/listings";
import { matchesSearch } from "@/lib/listing-search";
import { pickHero } from "@/lib/hero-listing";
import Masthead from "./Masthead";
import Opening from "./Opening";
import Search from "./Search";
import Row from "./Row";
import Claim from "./Claim";
import Base from "./Base";

// The order the rows appear in. Stays first because it is the thing with
// the highest price and the best photographs, Food & Drink last because it
// is the biggest and would otherwise bury the rest.
const ROWS = ["stays", "experiences", "events", "food"] as const;

export default function Front({
  listings,
  cities,
  failed,
}: {
  listings: Listing[];
  cities: KnownCity[];
  /** The read failed, as opposed to returning nothing. Not the same thing. */
  failed: boolean;
}) {
  const [city, setCity] = useState<string | null>(null);
  const [term, setTerm] = useState("");

  const hero = useMemo(() => pickHero(listings, listingSlug), [listings]);

  const shown = useMemo(() => {
    // inCity understands that Lekki and Ikeja are Lagos, but ONLY when it is
    // given the city list and the learned area index. Called with neither it
    // compares bare slugs and Lagos loses most of its listings.
    const idx = areaIndexFrom(listings);
    const inPlace = city ? listings.filter((l) => inCity(l, city, cities, idx)) : listings;
    return term.trim() ? inPlace.filter((l) => matchesSearch(l, term)) : inPlace;
  }, [listings, cities, city, term]);

  const rows = useMemo(
    () =>
      ROWS.map((id) => ({
        id,
        title: CATEGORY_LABELS[id],
        items: shown.filter((l) => categoryOf(l.role, l.subCategory) === id),
      })).filter((r) => r.items.length > 0),
    [shown],
  );

  const where = city ? cities.find((c) => c.id === city)?.name ?? "Lagos" : "Nigeria and London";

  return (
    <div className="bg-surface">
      <Masthead />
      {hero && <Opening listing={hero} count={listings.length} where={where} />}

      {/* Airbnb puts this directly under the masthead; with a full-screen
          hero in the way it sits directly under that instead, which is the
          same position relative to the first thing you read. */}
      <div className="px-gutter py-section sm:px-8">
        <Search cities={cities} city={city} onCity={setCity} term={term} onTerm={setTerm} />
      </div>

      {failed ? (
        // AN OUTAGE IS NOT AN EMPTY MARKETPLACE. Said plainly rather than
        // rendering no rows and letting a visitor conclude there is nothing.
        <section className="px-gutter pb-section sm:px-8">
          <p className="t-head max-w-[26ch] text-ink">We could not load the places just now.</p>
          <p className="mt-3 max-w-[40ch] text-body text-ink-muted">
            That is us, not you. Refreshing usually does it.
          </p>
        </section>
      ) : rows.length === 0 ? (
        <section className="px-gutter pb-section sm:px-8">
          <p className="t-head max-w-[26ch] text-ink">Nothing matches that yet.</p>
          <p className="mt-3 max-w-[40ch] text-body text-ink-muted">
            Try a different city, or clear the search to see everywhere.
          </p>
        </section>
      ) : (
        rows.map((r) => <Row key={r.id} title={r.title} listings={r.items} />)
      )}

      <Claim />
      <Base />
    </div>
  );
}
