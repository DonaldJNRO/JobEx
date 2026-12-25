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

import { useMemo, useState, useEffect, useCallback } from "react";
import type { Listing, KnownCity } from "@/lib/listings";
import { listingSlug, listingPlace, categoryOf, CATEGORY_LABELS, inCity, areaIndexFrom } from "@/lib/listings";
import { matchesSearch } from "@/lib/listing-search";
import { pickHero, HERO_SLUGS } from "@/lib/hero-listing";
import { useReveal } from "@/lib/useReveal";
import { DEFAULT_CITY_ID } from "@/lib/listing-place";
import { APP_STORE_URL } from "@/lib/app-links";
import { getListingImage } from "@/lib/listings";
import Masthead from "./Masthead";
import Opening from "./Opening";
import Search from "./Search";
import Row from "./Row";
import Band from "./Band";
import Credentials from "./Credentials";
import Claim from "./Claim";
import Base from "./Base";

// The order the rows appear in. Stays first because it is the thing with
// the highest price and the best photographs, Food & Drink last because it
// is the biggest and would otherwise bury the rest.
const ROWS = ["stays", "experiences", "events", "food"] as const;

/** Where the chosen city is kept, the same key the app's feed used. */
const CITY_KEY = "sabie.city";
/** A deliberate "all of them", stored rather than absent. */
const EVERYWHERE = "__all__";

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
  // SOMETHING HAS TO MOVE, and on this page nothing did.
  //
  // The reveal has been on the listing page since it was written. The front
  // page was rebuilt from scratch and did not inherit it: measured on the
  // built page, zero elements animated in on scroll, against eight on a
  // listing. The same way the rebuild lost the currency conversion and the
  // signed-in bar.
  //
  // This is the mechanism that is already live rather than a second one.
  // It watches the DOCUMENT with a MutationObserver, so filtering the rows
  // by city or search term reveals the new ones too, and `.reveal` is
  // visible by default: the hiding is switched on by a class the hook adds
  // to <html> once it is running and able to undo it. If the JavaScript
  // never arrives the page is simply there, which is the rule content has
  // to follow. prefers-reduced-motion is honoured inside the hook and again
  // in the stylesheet.
  //
  // THE HERO IS DELIBERATELY NOT IN IT. It is above the fold and it is the
  // largest contentful paint; fading in the one thing a visitor came to see
  // is how a fast page is made to feel slow.
  useReveal();

  // LAGOS, AND THE CHOICE IS REMEMBERED. Both were in the old feed and the
  // rebuild dropped both: this opened on `null`, which is every city at
  // once, for everybody, every visit.
  //
  // The reason it was Lagos is written down in the page it replaced: the
  // app opens on a city and the website opened on all of them, so the two
  // front doors sold different products. The saved choice still wins, and
  // "Everywhere" is itself a real saved choice, stored as a sentinel rather
  // than by clearing the key, or somebody who deliberately asked to see
  // everything would be put back in Lagos on their next visit.
  //
  // DEFAULT_CITY_ID on the first render, not null, so the first paint is
  // already the right feed rather than the whole catalogue narrowing a beat
  // later. localStorage is read in an effect because it does not exist on
  // the server and reading it during render makes the markup differ.
  const [city, setCity] = useState<string | null>(DEFAULT_CITY_ID);
  const [term, setTerm] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CITY_KEY);
      if (saved === EVERYWHERE) { setCity(null); return; }
      if (saved) setCity(saved);
    } catch {
      // A private window cannot remember, so it keeps the default rather
      // than falling through to the whole catalogue.
    }
  }, []);

  const chooseCity = useCallback((id: string | null) => {
    setCity(id);
    try {
      window.localStorage.setItem(CITY_KEY, id ?? EVERYWHERE);
    } catch {
      // Not being able to remember is not a reason to not change the feed.
    }
  }, []);

  // THE CATEGORY A LINK ASKED FOR. /explore?category=stays is a 307 to
  // /?category=stays, carried deliberately so an old bookmark, a sitemap
  // entry or a category link the previous home page emitted still lands on
  // what it names. This page ignored the parameter entirely, so every one
  // of those links arrived at an unfiltered page and the redirect's whole
  // purpose was lost. The row is a known id, so an unknown value is simply
  // ignored rather than scrolling to nothing.
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("category");
    if (!want || !(ROWS as readonly string[]).includes(want)) return;
    // After paint, and after the reveal has had a frame: scrolling to a
    // section that is still at opacity 0 lands on a blank screen.
    const t = window.setTimeout(() => {
      document.getElementById(`row-${want}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 300);
    return () => window.clearTimeout(t);
  }, []);

  // DEEPEST CITY FIRST, BY REAL COUNT, and this is the second time it has
  // had to be said. The cities collection carries an `order` somebody set by
  // hand, and on it London sat at 2 while Abuja was 12 and Jos 10: London
  // has three listings. Ordering a picker by that rank sends people to the
  // emptiest city first. The old picker sorted by what is actually in each
  // city, the search pill's select shipped in the stored order, and the only
  // reason it was noticed is that the test guarding it still existed.
  //
  // Counted from the feed already in hand rather than fetched again, and
  // through inCity so Lekki and Ikeja count as Lagos, which is the whole
  // reason a bare slug comparison loses most of Lagos.
  const orderedCities = useMemo(() => {
    const idx = areaIndexFrom(listings);
    const count = new Map(cities.map((c) => [c.id, listings.filter((l) => inCity(l, c.id, cities, idx)).length]));
    return [...cities].sort((a, b) =>
      (count.get(b.id) ?? -1) - (count.get(a.id) ?? -1)
      || (a.order ?? 99) - (b.order ?? 99)
      || a.name.localeCompare(b.name));
  }, [listings, cities]);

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

  // THE BANDS NEED PHOTOGRAPHS AND THERE ARE ONLY A FEW GOOD ONES. The same
  // hand-picked list the hero draws from, minus whichever one it took. If a
  // band has no photograph it does not render: a band is a photograph with
  // words on it, and without the photograph it is just words on charcoal,
  // which is what the claim band already is.
  const bandPhotos = useMemo(() => {
    const seen = new Set<string>();
    return HERO_SLUGS.map((slug) => listings.find((l) => listingSlug(l) === slug))
      .filter((l): l is Listing => !!l && l !== hero)
      .map((l) => ({ src: getListingImage(l), alt: l.businessName || l.title || "" }))
      .filter((p): p is { src: string; alt: string } => !!p.src && !seen.has(p.src) && !!seen.add(p.src));
  }, [listings, hero]);

  // Counted, not claimed. Every figure here is the array the page is
  // rendering from, so none of them can be out of date or wrong.
  const cityCount = new Set(listings.map((l) => listingPlace(l).city).filter(Boolean)).size;

  return (
    <div className="bg-surface">
      <Masthead />
      {hero && <Opening listing={hero} count={listings.length} where={where} />}

      {/* Revolut's award row sits immediately under its hero. */}
      <Credentials />

      {/* Airbnb puts this directly under the masthead; with a full-screen
          hero in the way it sits here instead, which is the same position
          relative to the first thing you read. */}
      <div id="find" className="scroll-mt-24 px-gutter py-section sm:px-8">
        <Search cities={orderedCities} city={city} onCity={chooseCity} term={term} onTerm={setTerm} />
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
        rows.map((r) => <Row key={r.id} id={`row-${r.id}`} title={r.title} listings={r.items} />)
      )}

      {/* THREE MORE BANDS, which is what the page was short of. Revolut
          runs sixteen sections over 8,709px and this page ran six over
          3,985px: the gap between the two is not type or corners, which we
          already do more tightly than they do, it is how much built thing
          there is per screen. Each one is a photograph, a claim, and the
          product working inside the picture. */}
      {bandPhotos[0] && (
        <Band
          photo={bandPhotos[0].src}
          alt={bandPhotos[0].alt}
          title="Somebody went there before you did"
          body="A Sabię rep visits each business, photographs it and checks it is real. That is how a place gets on here, and it is why there is no form to fill in."
          cta={{ label: "How we choose", href: "/why" }}
        />
      )}

      <section className="px-gutter py-page sm:px-8">
        <div className="mx-auto grid max-w-[64rem] grid-cols-2 gap-10 text-center sm:grid-cols-4">
          {[
            { n: listings.length, l: "places live" },
            { n: cityCount, l: "cities" },
            { n: 4, l: "kinds of thing" },
            { n: 10, l: "percent commission" },
          ].map((s2) => (
            <div key={s2.l}>
              <p className="t-figure text-ink">{s2.n}</p>
              <p className="mt-2 text-caption uppercase tracking-[0.08em] text-ink-muted">{s2.l}</p>
            </div>
          ))}
        </div>
      </section>

      {bandPhotos[1] && (
        <Band
          photo={bandPhotos[1].src}
          alt={bandPhotos[1].alt}
          title="Plan the whole thing with your crew"
          body="One thread for the trip. Ask Bie where to go, split what it costs, and keep the booking where everyone can see it."
          footnote="The app is free. You only pay when you book something."
          // "Get the app" went to a web sign-up form, which is not the app.
          cta={{ label: "Get the app", href: APP_STORE_URL }}
          phone="/images/app-mockup-4.png"
          phoneAlt="A trip thread in the Sabię app"
        />
      )}

      <Claim />
      <Base />
    </div>
  );
}
