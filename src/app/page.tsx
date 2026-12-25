/**
 * The front page.
 *
 * REBUILT, not restyled. Seven rounds of work went into the type, the
 * colour, the corners, the weights and the motion of the page that used to
 * be here, and every one of them restyled the same structure: a 224px icon
 * rail, a sticky filter bar, and a forty-three tile masonry wall. That is a
 * dashboard. Airbnb, SpaceX, Revolut and Aman were each loaded in a real
 * browser and measured and not one has a rail on its home page.
 *
 * Nothing under src/components/front imports a component that existed
 * before it. The shared Navbar, AppShell and Footer stand down here, and
 * the masonry feed, its card, its skeleton, its city picker and its app
 * strip have since been deleted outright, because this page was the only
 * thing that rendered them;
 * lib/ is shared, because that is the data layer and it encodes real bugs
 * about prices, slugs and currency units that would only be rediscovered.
 *
 * The read is still server-side and still cached for five minutes across
 * all visitors, which is what makes the index arrive in the HTML rather
 * than after a round trip. lib/catalogue-server.ts has that arithmetic.
 */

import Front from "@/components/front/Front";
import { getCatalogueOnServer, getCitiesOnServer } from "@/lib/catalogue-server";

/**
 * Five minutes. Written out rather than imported: Next reads this by looking
 * at the file, so an imported constant fails the build with "Invalid segment
 * configuration export". catalogue-server.ts holds the same figure as
 * CATALOGUE_REVALIDATE_SECONDS and a test holds the two together.
 */
export const revalidate = 300;

export default async function HomePage() {
  const [catalogue, cities] = await Promise.all([
    getCatalogueOnServer(),
    getCitiesOnServer(),
  ]);

  // `failed` rather than an empty array, and this was dropped in the rebuild
  // until catalogue-server.test.mjs caught it. An outage is a fact about us;
  // an empty marketplace is a fact about the data, and an index with no rows
  // reads as the second when it is the first.
  return <Front listings={catalogue.listings} cities={cities} failed={catalogue.failed} />;
}
