/**
 * Which photograph opens the site.
 *
 * A HERO IS AN EDITORIAL CHOICE, NOT A SORT ORDER, which is why this is a
 * list of names and not a scoring function. The catalogue was rendered as a
 * contact sheet and looked at, all forty-three at once, and the honest
 * result is this:
 *
 *   NINE of the forty-three are a LOGO, not a photograph of a place: Jaemul
 *   Homes, Neeta's Kitchen, Naileditbyd, The Milkshk Factory, Orllycooks,
 *   Farm Flavors, Goodie, Jema's Kitchen, Thee Midnight Chef. Artwork on a
 *   flat ground. Several more are unusable at any size: a man photographing
 *   himself in a mirror, a close-up of grey floor tile, an unlit shipping
 *   container, a sign on tarmac at night.
 *
 *   Roughly six are genuinely good.
 *
 * No ranking rule separates those. "Most likes", "largest file", "has a
 * price", "newest" each put a logo at the top of the page eventually, and a
 * logo stretched across a 1440px hero is the worst thing this site could
 * show. So the eligible set is named, by hand, by somebody who looked.
 *
 * TO ADD ONE: look at it full width, not as a thumbnail. It has to survive
 * being 1440px wide with cream text over its lower third, so a bright or
 * busy bottom is a problem and a logo is disqualifying.
 *
 * First one that is live wins, so the order is a preference order. If none
 * is live the page renders without a hero rather than reaching for whatever
 * happens to be first: a bad hero is worse than no hero.
 */
export const HERO_SLUGS = [
  // Boards standing in the sand, four figures looking out to sea, soft
  // overcast light. The only photograph here that would not look out of
  // place on a site charging for the view.
  "gp-surfing",
  // A pool at dusk under magenta light, palms behind it. Properly landscape
  // and dark enough at the bottom to hold text.
  "bamboo-lounge",
  // Thatched roof, the water, the Lagos skyline across it. Says where you
  // are, which none of the others do.
  "ocean-view-resort",
  // Grey sky over an empty beach. Quieter and a little flat, but real.
  "la-campagne-tropicana-beach-resort",
] as const;

/** The one that opens the page, or null when none of them is live. */
export function pickHero<T>(listings: readonly T[], slugOf: (l: T) => string): T | null {
  for (const want of HERO_SLUGS) {
    const found = listings.find((l) => slugOf(l) === want);
    if (found) return found;
  }
  return null;
}
