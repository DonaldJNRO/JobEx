/**
 * Which photograph opens the site.
 *
 * A HERO IS AN EDITORIAL CHOICE, NOT A SORT ORDER, and that is the whole
 * reason this file is a list of names rather than a scoring function. The
 * catalogue was laid out as a contact sheet and looked at, all forty-three of
 * them at once, and the honest result is this:
 *
 *   NINE of the forty-three are a LOGO, not a photograph of a place. Jaemul
 *   Homes, Neeta's Kitchen, Naileditbyd, The Milkshk Factory, Orllycooks,
 *   Farm Flavors, Goodie, Jema's Kitchen and Thee Midnight Chef are all
 *   artwork on a flat ground. Several more are unusable at any size: a man
 *   photographing himself in a mirror, a close-up of grey floor tile, an
 *   unlit shipping-container corridor, a sign on tarmac at night.
 *
 *   Roughly six are genuinely good.
 *
 * No ranking rule can tell those apart. "Largest file", "most likes",
 * "landscape", "has a price" all put a logo at the top of the page sooner or
 * later, and a logo stretched across a 1440px hero is the single worst thing
 * this site could show. So the eligible set is named, by hand, by somebody
 * who looked.
 *
 * TO ADD ONE: look at it full width first, not as a thumbnail. It has to
 * survive being 1440px wide with white text over its lower half, which means
 * a dark or busy lower third is a problem and a logo is disqualifying.
 *
 * The first slug that is actually live wins, so the order is a preference
 * order. If none of them is live the home page falls back to no hero at all
 * rather than reaching for whatever is first in the feed.
 */
export const HERO_SLUGS = [
  // Boards standing in the sand, four figures looking out to sea, soft
  // overcast light. The only photograph in the catalogue that would not look
  // out of place on a site charging for the view.
  "gp-surfing",
  // A pool at dusk under magenta light with palms behind it. Atmospheric,
  // properly landscape, and the lower third is dark enough to hold text.
  "bamboo-lounge",
  // Thatched roof, the water, and the Lagos skyline across it. Says where
  // you are, which none of the others do.
  "ocean-view-resort",
  // Grey sky over an empty beach. Quieter than the rest and a little flat,
  // but it is a real photograph of a real place.
  "la-campagne-tropicana-beach-resort",
] as const;

/**
 * SHOWN LARGE, BUT NOT AT THE TOP. The same editorial judgement applies to
 * anything given a whole column of a screen: a logo at 460px tall is as bad
 * as a logo at 1440px wide. These are the rest of the photographs from the
 * contact sheet that survive being enlarged, in preference order, and the
 * hero is skipped automatically so the same place is not shown twice.
 *
 * Deliberately NOT the six "best by likes" or "newest". A front page that
 * reorders itself by engagement will eventually put a logo at the top, and
 * the whole point of this file is that nothing does that without a person
 * having looked at it.
 */
export const FEATURED_SLUGS = [
  "bamboo-lounge",
  "ocean-view-resort",
  "la-campagne-tropicana-beach-resort",
  "sunset-haven",
  "25-pskyn",
  "dinner-with-shay",
] as const;

/** The one that opens the page, or null when none of them is live. */
export function pickHero<T>(
  listings: readonly T[],
  slugOf: (l: T) => string,
): T | null {
  for (const want of HERO_SLUGS) {
    const found = listings.find((l) => slugOf(l) === want);
    if (found) return found;
  }
  return null;
}

/**
 * The places shown large under the hero. Never the hero itself, and never
 * more than `take`, because a curated row that runs on stops reading as
 * curated.
 */
export function pickFeatured<T>(
  listings: readonly T[],
  slugOf: (l: T) => string,
  exclude: T | null,
  take = 3,
): T[] {
  const out: T[] = [];
  for (const want of FEATURED_SLUGS) {
    if (out.length >= take) break;
    const found = listings.find((l) => slugOf(l) === want);
    if (found && found !== exclude) out.push(found);
  }
  return out;
}
