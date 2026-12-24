"use client";

/**
 * The home feed.
 *
 * IT USED TO BE THE PAGE ITSELF, and the page was "use client", so the route
 * was a static shell that fetched the whole catalogue from the browser on
 * mount: 112 documents, 4,544 KB, and 2.8 seconds of skeleton before the
 * first card, measured on a fast machine on fast internet. Sabię's visitors
 * are on Nigerian mobile data.
 *
 * So the read moved to the server (lib/catalogue-server.ts, which explains
 * what that cost and why) and this became a component that is HANDED its
 * listings. Everything below is unchanged: the city, the tabs, the search
 * and the ranking all still work on one array held in the browser, because
 * filtering a feed you already have is what makes it feel like an app.
 *
 * WHAT CHANGED AND WHY. This was a marketing site: a full-height hero selling
 * an iOS app, then features, then how it works, then an App Store CTA, with the
 * actual listings on a page almost nobody visited. Sabię is a two-sided
 * marketplace, so the listings ARE the product, and a page that describes the
 * product instead of showing it is a brochure for a shop you are standing in.
 *
 * ROWS, NOT A GRID. Twenty-eight listings in one grid reads as "everything we
 * have". The same twenty-eight in named rows reads as chosen, and a row running
 * off the right edge implies more without claiming it. Airbnb cannot show its
 * whole catalogue and so leads with search; we can, so we lead with the things.
 * Search starts beating a scroll somewhere past a hundred listings, and Scout
 * will get us there, but not this month.
 *
 * THE STORY DID NOT DIE, IT MOVED, and then it changed. It sits below the
 * listings, where somebody who has already scrolled past real places is the
 * right person to hear it. It used to read "Plan the trip back home, with the
 * crew"; "back home" scoped it to the diaspora trip when the sentence is true
 * of anyone going anywhere, and "plan" described a tool this site is not. The
 * App Store is one dismissible strip at the top and a link in the footer,
 * instead of the three separate asks it used to be.
 */

import Link from "next/link";
import { pillClass } from "@/lib/ui-recipes";
import EmptyState from "@/components/ui/EmptyState";
import LoadError from "@/components/ui/LoadError";
import { useEffect, useMemo, useState, useCallback } from "react";
import { MapPin, Search, X } from "lucide-react";
import AppStrip from "@/components/AppStrip";
import MasonryFeed from "@/components/MasonryFeed";
import Hero from "@/components/Hero";
import { pickHero, pickFeatured } from "@/lib/hero-listing";
import Featured from "@/components/home/Featured";
import Visited from "@/components/home/Visited";
import FeedSkeleton from "@/components/FeedSkeleton";
import { getPublicCatalogue, listingPlace, categoryOf, categoryLabelOf, getListingImage, getListingPriceParts, CATEGORY_IDS, CATEGORY_LABELS, Listing } from "@/lib/listings";
import { getKnownCities, inCity, areaIndexFrom, type KnownCity } from "@/lib/listings";
import CityPicker from "@/components/CityPicker";
import { matchesSearch } from "@/lib/listing-search";
import { listingSlug } from "@/lib/listings";
import { chromeHidden } from "@/lib/scroll-chrome";
import { DEFAULT_CITY_ID } from "@/lib/listing-place";

// Built from the one table, not typed out again. A pill whose id no filter
// recognises is the same failure as a row heading that leads nowhere.
const CATEGORIES = [
  { id: "all", label: "All" },
  ...CATEGORY_IDS.map((id) => ({ id, label: CATEGORY_LABELS[id] })),
];


export default function HomeFeed({
  initialListings,
  initialCities,
  initialFailed,
}: {
  initialListings: Listing[];
  initialCities: KnownCity[];
  initialFailed: boolean;
}) {
  // SEEDED, NOT FETCHED. These arrive inside the HTML, so the first paint is
  // the feed rather than a skeleton. The state is still state because the
  // retry below genuinely replaces it.
  const [listings, setListings] = useState<Listing[]>(initialListings);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(initialFailed);

  // AN OUTAGE IS NOT AN EMPTY MARKETPLACE. This caught into [], so a
  // Firestore failure or a dropped connection told EVERY visitor "Nothing
  // here yet, we are adding places every week" on the front page.
  const load = useCallback(() => {
    setFailed(false);
    setLoading(true);
    getPublicCatalogue()
      .then(setListings)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);
  // NO FETCH ON MOUNT. The server already did this read, and doing it again
  // in the browser would download the catalogue a second time to arrive at
  // the same answer. `load` survives as what the retry button calls, which is
  // the one moment a fresh read is worth paying for.

  // THE CITY, like the app's header.
  //
  // Read from the shared `cities` collection, the same source Scout's area
  // picker and the app's sheet read, so a city going live is one edit in one
  // place and never a deploy here.
  //
  // Remembered per browser: somebody who picks Lagos should not have to pick
  // it again every visit, which is the first thing that makes this read as an
  // app rather than a page. localStorage can throw in a private window, so
  // both ends are wrapped and the feed simply starts everywhere.
  const [tab, setTab] = useState<string>("all");
  const [term, setTerm] = useState("");

  // THE FILTER BAR GETS OUT OF THE WAY WHILE YOU READ.
  //
  // Measured at 390x844: the fixed nav takes 64px, this bar 116px and the
  // bottom tabs about 64px, so 244 pixels of a phone screen are spoken for
  // and 180 of them stay spoken for all the way down the feed. The rule is
  // in lib/scroll-chrome.ts with the reasoning and the hysteresis; it comes
  // straight back on the first upward scroll, which is the same gesture as
  // reaching for it.
  const [barHidden, setBarHidden] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      // One read per frame. A scroll handler that touches scrollY on every
      // event reads layout dozens of times a second on the one page that
      // must not scroll badly.
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        setBarHidden((hidden) => {
          const next = chromeHidden({ y, lastY, hidden });
          // lastY only moves when the move was big enough to count, or a
          // slow drag never accumulates past the threshold and the bar
          // never responds at all.
          if (Math.abs(y - lastY) >= 12) lastY = y;
          return next;
        });
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  // ?category= comes from /explore, which redirects here and keeps its filter
  // so an old bookmark lands on the feed already narrowed rather than on a
  // fresh one. Read once on mount: after that the tabs own it.
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("category");
    if (c) setTab(c);
  }, []);
  // The sentinel for a deliberate "everywhere", so it survives a reload.
  const ALL_CITIES = "__all__";
  const [cities, setCities] = useState<KnownCity[]>(initialCities);
  // LAGOS FROM THE FIRST FRAME, not after a round trip to localStorage.
  //
  // This started at null, meaning everywhere, and an effect then read the
  // saved choice and set Lagos. That was invisible while the feed was a
  // skeleton for three seconds. Now that the server sends the listings
  // rendered, it is a visible flip: a London stay on screen, then gone.
  //
  // The default below is the same one the effect falls back to, so the
  // server's render and the browser's first render agree for everybody who
  // has not chosen otherwise, which is almost everybody. Somebody who saved
  // Abuja or "all cities" still gets their choice, one frame later, and that
  // change is one they made.
  const [city, setCity] = useState<string | null>(DEFAULT_CITY_ID);

  // Only when the server could not get them. A missing city list is not
  // fatal, the filter just compares bare slugs, but it is worth one quiet
  // attempt from the browser before settling for that.
  useEffect(() => {
    if (initialCities.length) return;
    getKnownCities().then(setCities).catch(() => {});
  }, [initialCities.length]);

  // LAGOS UNLESS SOMEBODY HAS SAID OTHERWISE, which is what the app does
  // and the website did not. This opened on every city at once, so the two
  // front doors sold different products.
  //
  // The saved choice still wins, and "All cities" is a real saved choice:
  // it is stored as a sentinel rather than by removing the key, or somebody
  // who deliberately chose to see everything would be put back in Lagos on
  // their next visit.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sabie.city");
      if (saved === ALL_CITIES) { setCity(null); return; }
      setCity(saved || DEFAULT_CITY_ID);
    } catch {
      // A private window cannot remember, so it gets the default rather
      // than the whole catalogue.
      setCity(DEFAULT_CITY_ID);
    }
  }, []);

  // WHAT IS ACTUALLY IN EACH CITY, counted from the feed we already hold
  // rather than fetched again. A city row that says "2 places" is the
  // cheapest possible version of the uncovered-country honesty: it is said
  // BEFORE somebody picks, not after.
  const cityCounts = useMemo(() => {
    const idx = areaIndexFrom(listings);
    const out: Record<string, number> = {};
    for (const c of cities) {
      out[c.id] = listings.filter((l) => inCity(l, c.id, cities, idx)).length;
    }
    return out;
  }, [listings, cities]);

  // WHERE THE SENTENCE AT THE TOP SAYS THE PLACES ARE. The city's own name
  // when one is chosen, which is almost always, and a phrase rather than
  // "Everywhere" when none is: "107 places in Everywhere" is not English.
  // Falls back to the picker's own label if a saved city id is no longer in
  // the collection, which can happen to somebody who chose a city that was
  // later renamed.
  const whereLabel = city
    ? cities.find((c) => c.id === city)?.name ?? "Lagos"
    : "every city we cover";

  // THE PHOTOGRAPH AT THE TOP, chosen from the whole catalogue rather than
  // from the filtered feed. A visitor who has narrowed to Food & Drink in
  // Nottingham should still meet the site's best photograph; the hero is the
  // front door, not a search result. lib/hero-listing.ts explains why the
  // eligible set is named by hand and not ranked.
  const hero = useMemo(() => pickHero(listings, listingSlug), [listings]);
  // Three more, never the hero, from the same hand-picked list.
  const featured = useMemo(() => pickFeatured(listings, listingSlug, hero), [listings, hero]);

  const pickCity = (id: string | null) => {
    setCity(id);
    try {
      window.localStorage.setItem("sabie.city", id ?? ALL_CITIES);
    } catch { /* the choice still applies to this visit */ }
  };

  // The place and the category are resolved here so the feed can be filtered
  // and ranked without every card working it out again.
  const feed = useMemo(() => {
    // inCity understands that Lekki and Ikeja are Lagos, but ONLY when it is
    // given the city list and the learned area index. Called with neither it
    // compares bare slugs, so every listing stored by its neighbourhood drops
    // out of its own city's feed: Lagos would lose most of its 31. Explore
    // passes both and so does this.
    const forCity = city
      ? listings.filter((l) => inCity(l, city, cities, areaIndexFrom(listings)))
      : listings;
    const placed = forCity.map((l) => {
      const place = listingPlace(l);
      return {
        ...l,
        city: place.city,
        citySlug: place.citySlug,
        // From the one role-to-category table, so the tab a visitor presses
        // and the category a card belongs to can never disagree.
        category: categoryOf(l.role, l.subCategory),
        categoryLabel: categoryLabelOf(l.role, l.subCategory),
      };
    });
    // THE TAB, applied where you stand.
    //
    // These used to be links to /explore: a page load, and a scroll position
    // lost. The app filters in place and so does this.
    const forTab = tab === "all" ? placed : placed.filter((l) => l.category === tab);
    // /explore was this page with a search box on it, so the box moved here
    // and /explore now points at it. One feed, one place to look.
    const found = term.trim() ? forTab.filter((l) => matchesSearch(l, term)) : forTab;

    // "FOR YOU" IS NOT A SHUFFLE. The app ranks it by how complete a listing
    // is (useForYouData.js:382), the point being that a listing with a price
    // and photos is a better first impression than one without. This is that
    // idea in its simplest honest form: a price, a photo and a place each
    // count, newest breaks the tie. No pretend personalisation.
    const score = (l: Listing) =>
      (getListingPriceParts(l, { rates: {}, ready: false, to: "" }).amount ? 2 : 0) +
      (getListingImage(l) ? 2 : 0) +
      (listingPlace(l).city ? 1 : 0);

    return [...found].sort((a, b) => score(b) - score(a));
  }, [listings, city, cities, tab, term]);

  return (
    // NO SCROLL-REVEAL ON THE FEED. This div used to carry a ref from
    // useReveal, and the hook ignores the ref: it watches the document. There
    // is no .reveal element anywhere on this page, so all the hook did here
    // was install a MutationObserver on <body> with subtree:true whose
    // callback ran a full-document querySelectorAll. Sixty cards mounting and
    // sixty lazy images swapping in is several hundred of those scans, paid
    // for in dropped frames, on the one page that must never scroll badly.
    <div className="min-h-screen bg-surface">
      {/* THE FIRST SCREEN IS A PHOTOGRAPH NOW. components/Hero.tsx carries
          the reasoning: every one of the four reference sites measured opens
          on an image, and this one opened on 606px of empty cream.

          Null only if none of the hand-picked hero listings is live, in
          which case the page simply starts at the filter bar rather than
          reaching for whatever photograph happens to be first. A bad hero is
          worse than no hero. */}
      {hero && <Hero listing={hero} count={feed.length} where={whereLabel} />}

      {/* THE STEP BETWEEN ONE ENORMOUS PHOTOGRAPH AND A GRID OF THUMBNAILS,
          which the page did not have. Every reference measured has one:
          Airbnb's named rows, Aman's full-bleed sections, Revolut's one
          product per band. */}
      <Featured listings={featured} />

      {/* AND THE WALL IS A SECTION NOW, not the page continuing. Without a
          name over it, forty-three tiles under three large ones read as the
          same thing twice. */}
      <div className="px-gutter pt-2 sm:px-8">
        <h2 className="t-head text-ink">Everywhere else</h2>
        <p className="mt-2 text-body text-ink-muted">
          All {feed.length} of them, in {whereLabel}.
        </p>
      </div>

      {/* ONE BAR, NOT A HERO.
          This was a 28px headline, a subtitle, a city row and a search box
          stacked down the page: the whole first screen spent saying what the
          site is to somebody who is already on it. Amazon opens on products
          and TikTok opens on video; neither pitches itself above the fold to
          a visitor who has already arrived. The pitch lives on /about.

          Sticky, because the city and the search are how you steer a feed and
          steering it should not mean scrolling back up to find the controls. */}
      {/* TRANSLATED, NOT UNMOUNTED. The bar is sticky, so moving it up by its
          own height lands it entirely inside the 64px the fixed nav already
          covers: the nav is opaque and sits above it, so the bar is simply
          gone, and nothing below it moves because a stuck element is out of
          the flow. Unmounting it would reflow the feed on every scroll.

          motion-reduce drops the slide for anybody who has asked for less
          movement; the bar still hides, it just does not travel.

          PHONE WIDTHS ONLY. md:translate-y-0 pins it open from the tablet
          breakpoint up, because the space this buys back is a phone problem:
          at 1440 the feed has four columns and the bar costs a fraction of
          the screen it costs at 390. Nothing changes on a laptop. */}
      <div
        data-sticky-filters
        data-hidden={barHidden ? "true" : undefined}
        className={`sticky top-16 z-20 border-b border-line bg-surface/95 backdrop-blur transition-transform duration-200 motion-reduce:transition-none ${ barHidden ?"-translate-y-full md:translate-y-0" : "translate-y-0"
        }`}
      >
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          {/* ALWAYS IN THE ROW, EVEN BEFORE THE CITIES ARRIVE.
              This was gated on `cities.length > 0`, and the cities come from a
              fetch, so the sticky bar painted with no city picker in it and
              then grew one. In a flex-wrap row that pushes the search box
              sideways, and on a narrow screen it re-wraps the row and changes
              the BAR'S HEIGHT, which moves everything below it. The picker
              reads "Everywhere" and refuses to open until it has somewhere to
              send you, which is a label changing width rather than a control
              appearing out of nothing. */}
          <CityPicker cities={cities} selected={city} onSelect={pickCity} counts={cityCounts} />

          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search places, food, experiences"
              aria-label="Search places"
              /* 16px, AND IT HAS TO STAY 16px. This was dropped to 14 to
                 quieten the bar and that is a real iPhone bug: Safari zooms
                 the page when a focused input is under 16px, and it does not
                 zoom back. layout.tsx sets width=device-width and
                 initialScale 1 with no maximum-scale, correctly, so nothing
                 prevents it. The height comes down instead, which costs
                 nothing. ios-viewport.test.mjs guards the size. */
              className="w-full border border-line bg-card py-2 pl-9 pr-9 text-body text-ink placeholder:text-ink-faint"
            />
            {term && (
              <button
                type="button"
                onClick={() => setTerm("")}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-ink-muted hover:bg-surface-sunken"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

      {/* THE TABS FILTER WHERE YOU STAND.
          These were links to /explore: a page load, and the scroll position
          gone. The app filters the feed in place, and the first tab is "For
          you" rather than "All" because it is not everything in no order, it
          is everything with the most complete listings first.

          Scrolling behaviour is explore's, which worked it out first:
          snap-mandatory so a flick lands on a chip rather than between two,
          and scroll-pl-4 because scroll-snap-align: start snaps to the
          SCROLLPORT edge and ignores padding.

          FILLED, NOT OUTLINED, and the chosen one takes the SELECTION colour,
          which is charcoal. This comment used to say purple, from before the
          de-purpling, and that is exactly how a retired colour creeps back in.
          globals.css is explicit now: gold FILLS the one thing you press on a
          screen, and charcoal marks the things that are simply true, a chosen
          category among them. A gold pill here would compete with the one gold
          button on the page. ui-recipes.test.mjs asserts it. */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide snap-x snap-mandatory scroll-pl-4 px-4 pb-3 sm:px-6 lg:px-8">
        {CATEGORIES.map((c) => {
          const active = tab === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setTab(c.id)}
              aria-pressed={active}
              className={`snap-start whitespace-nowrap ${pillClass({ size:"md", chosen: active })}`}
            >
              {c.id === "all" ? "For you" : c.label}
            </button>
          );
        })}
        </div>
      </div>

      {loading ? (
        // A SKELETON THE SHAPE OF THE WALL. The listings are fetched in the
        // browser, so the first paint is always this, and for a long time it
        // was the wrong shape in two ways at once: two columns where the wall
        // has up to five, and a caption a third too short, so the page
        // re-laid-out AND grew when the data landed. Both halves now live in
        // FeedSkeleton beside the arithmetic the wall itself uses.
        <FeedSkeleton />
      ) : failed ? (
        <LoadError what="the places" onRetry={load} />
      ) : feed.length ? (
        <MasonryFeed listings={feed} />
      ) : (
        // Nothing to show is a thing to say plainly, not a thing to hide behind
        // an empty row with a heading over it.
        <EmptyState
          bare
          icon={<MapPin size={26} />}
          title="Nothing here yet"
          body="We are adding places every week. Try again shortly."
        />
      )}


      {/* THE CLAIM THE BUSINESS RESTS ON, on the only inverted surface the
          page has. Both sentences are already live on /why; a front page is
          not where you invent a promise. */}
      <Visited />

      {/* THE APP ASK, AND IT IS NO LONGER THE FIRST THING ON THE PAGE.
          It sat above everything, so the first screen opened on a black pill
          button and a yellow icon in a band of its own colour, directly over
          the one line the page is built around. Nothing else on the site
          competes with that line, and this did: a filled button is the
          loudest thing a screen can carry and there is supposed to be at most
          one of them, somewhere the eye arrives LAST.

          It is the same strip, same dismissal, same one line with an X. It
          now sits where an app ask belongs, under the places, so the people
          who see it are the ones who scrolled the whole feed and might
          actually want it. Airbnb's reasoning in the header above still
          holds; it was only ever about the ask being ONE thing rather than
          three, not about it being first. */}
      <AppStrip />

      {/* THE STORY, THE TESTIMONIALS AND THE PARTNER LOGOS HAVE MOVED.
          They sat under the feed, which meant a visitor had to scroll past
          every listing to reach them and anybody browsing hit a wall of
          marketing in the middle of what they were doing. A feed does not end
          in a pitch. They live on /about, which exists and is linked from the
          footer on every page that has one. */}
    </div>
  );
}
