/**
 * The home page is the listings, and now it arrives with them on it.
 *
 * WHAT CHANGED AND WHY. This file was the feed itself, marked "use client",
 * so the route built to a static shell and every visitor fetched the whole
 * catalogue from their own browser on mount. Measured against the live data:
 * 112 documents, 4,544 KB, 2.8 seconds before the first card could be drawn,
 * on a fast machine on a fast connection. Sabię sells places in Lagos to
 * people on Nigerian mobile data, and we were spending their first three
 * seconds on grey rectangles and their bundle on a read the server could
 * have done once for everybody.
 *
 * So the read happens here, on the server, cached for five minutes across
 * all visitors, masked down to the fields a card actually shows and trimmed
 * to one photograph each: about 62 KB, delivered inside the HTML. The
 * arithmetic is in lib/catalogue-server.ts.
 *
 * The feed itself did not change. components/HomeFeed.tsx is the same
 * component, with the same city picker, tabs, search and ranking, handed its
 * listings instead of going to find them. Filtering happens in the browser
 * on an array it already holds, which is what makes it feel like an app
 * rather than a search page.
 *
 * It also means Google and every link preview see the places. A static shell
 * that fills in later is a blank page to anything that does not run the
 * script, and the listings ARE the product.
 */

import HomeFeed from "@/components/HomeFeed";
import { getCatalogueOnServer, getCitiesOnServer } from "@/lib/catalogue-server";

/**
 * Five minutes. Scout publishes a handful of businesses a day, so a listing
 * appearing five minutes late costs nothing, and a read per visitor costs
 * every visitor.
 *
 * WRITTEN OUT, NOT IMPORTED. Next reads this at build time by looking at the
 * file, so an imported constant is not a number it can see: it fails the
 * build with "Invalid segment configuration export". The same figure lives in
 * catalogue-server.ts as CATALOGUE_REVALIDATE_SECONDS, which is what the
 * fetches themselves use, and catalogue-server.test.mjs holds the two
 * together so this copy cannot drift.
 */
export const revalidate = 300;

export default async function HomePage() {
  // Together, because neither waits on the other and the page waits on both.
  const [catalogue, cities] = await Promise.all([
    getCatalogueOnServer(),
    getCitiesOnServer(),
  ]);

  // `failed` rather than an empty array, because an outage is a fact about us
  // and an empty marketplace is a fact about the data. HomeFeed renders
  // LoadError on it, with a retry that reads from the browser.
  return (
    <HomeFeed
      initialListings={catalogue.listings}
      initialCities={cities}
      initialFailed={catalogue.failed}
    />
  );
}
