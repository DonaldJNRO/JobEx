// THE FRONT PAGE ARRIVES WITH PLACES ON IT.
//
// It used to arrive empty. app/page.tsx was "use client", so the route built
// to a static shell and every visitor fetched the catalogue from their own
// browser on mount: all six role collections, no limit, whole documents.
// Measured against the live data on 20 December:
//
//     112 documents, 4,544 KB, 2.8 seconds to the first card
//
// on a fast machine on a fast connection. Sabię sells places in Lagos to
// people on Nigerian mobile data. After the read moved to the server, with a
// field mask and one photograph per card: 53 KB gzipped, ~200ms to the first
// card, and the listings are in the HTML so a crawler and a link preview can
// see them.
//
// What this file guards is the four ways that quietly comes undone.
//
// Run: tsx src/lib/catalogue-server.test.mjs

import { readFileSync } from "node:fs";
import {
  plain,
  CARD_FIELDS,
  ROLE_COLLECTIONS,
  CATALOGUE_REVALIDATE_SECONDS,
} from "./catalogue-server.ts";

let fails = 0;
const ok = (cond, label) => {
  if (!cond) { console.error("  FAIL " + label); fails++; } else { console.log("  ok   " + label); }
};
const code = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");

const SERVER = code("src/lib/catalogue-server.ts");
const PAGE = code("src/app/page.tsx");
const FEED = code("src/components/HomeFeed.tsx");
const LISTINGS = code("src/lib/listings.ts");

// ── 1. the page is a server component, and the feed is handed its data ──────
console.log("\nthe page reads on the server and the feed is given the answer");
ok(!/"use client"/.test(PAGE), "app/page.tsx is not a client component");
ok(/getCatalogueOnServer/.test(PAGE), "it reads the catalogue on the server");
ok(/"use client"/.test(FEED), "the feed still runs in the browser, where the filtering happens");
ok(/initialListings/.test(FEED) && /useState<Listing\[\]>\(initialListings\)/.test(FEED),
  "and starts from what the server sent rather than an empty array");

// THE WHOLE POINT, in one assertion. A useEffect that calls the catalogue on
// mount puts the 4,544 KB back and makes the server read pure overhead.
const mountFetches = /useEffect\(\s*\(\)\s*=>\s*\{?\s*(load\(\)|getPublicCatalogue)/.test(FEED);
ok(!mountFetches, "and does not fetch the catalogue again as soon as it mounts");

// ── 2. the mask still carries what the public filter needs ──────────────────
//
// isPublicListing reads `status` and `userId`. Drop either from the mask and
// the field is simply absent from the document, the filter sees undefined,
// and the founder's test listings go on the front page. Nothing errors.
console.log("\nthe field mask carries what the public filter reads");
for (const f of ["status", "userId"]) {
  ok(CARD_FIELDS.includes(f), `the mask asks for ${f}, which isPublicListing reads`);
}
console.log("\nand what a card draws");
for (const f of ["businessName", "imageUrls", "customPrice", "location", "slug"]) {
  ok(CARD_FIELDS.includes(f), `the mask asks for ${f}`);
}

// THE ONE THAT WAS ALREADY MISSED ONCE. noPriceLabel decides between "See
// the menu" and "Price on request" by looking at these three. They were not
// in the mask when the label shipped, so the fields were absent from every
// server-rendered listing, hasMenu answered false, and all 51 cafés said
// "Price on request" exactly as before — a fix that passed its own unit test
// and changed nothing on the screen.
console.log("\nand what noPriceLabel reads, which the mask forgot once already");
for (const f of ["menuPdfUrl", "menuPhotos", "menu"]) {
  ok(CARD_FIELDS.includes(f), `the mask asks for ${f}`);
}

// ── 3. the two role lists cannot drift ──────────────────────────────────────
//
// A role in listings.ts and not here is a whole category missing from the
// front page while the retry in the browser still finds it, which reads as
// listings appearing and disappearing.
console.log("\nthe server reads the same six collections as the browser");
const clientRoles = (LISTINGS.match(/const ROLE_COLLECTIONS: ListingRole\[\] = \[([\s\S]*?)\]/) || [])[1] || "";
const named = [...clientRoles.matchAll(/"([A-Za-z]+)"/g)].map((m) => m[1]);
ok(named.length === 6, `listings.ts still names six roles (${named.length})`);
ok(named.every((r) => ROLE_COLLECTIONS.includes(r)) && ROLE_COLLECTIONS.length === named.length,
  `and the server reads exactly those six (${ROLE_COLLECTIONS.join(", ")})`);

// ── 4. the revalidate written into the page matches the one the fetch uses ──
//
// Next will not read an imported constant for a segment config: it looks at
// the file and fails the build on anything it cannot see, so the number is
// written out in page.tsx. Two copies, held together here.
console.log("\nthe page's revalidate and the fetch's agree");
const pageRevalidate = Number((PAGE.match(/export const revalidate = (\d+)/) || [])[1]);
ok(pageRevalidate === CATALOGUE_REVALIDATE_SECONDS,
  `page.tsx says ${pageRevalidate}, catalogue-server says ${CATALOGUE_REVALIDATE_SECONDS}`);

// ── 5. an outage is not an empty marketplace ────────────────────────────────
console.log("\na failed read says so");
ok(/failed/.test(SERVER) && /failed/.test(PAGE), "the server reports failure and the page passes it on");
ok(/return null/.test(SERVER), "a role that cannot be read returns null, not an empty list");

// ── 6. the decoder ──────────────────────────────────────────────────────────
//
// Firestore's REST API answers in { stringValue } form. Getting this wrong
// does not throw, it returns undefined, and a card renders without its price
// or its name. Each wrapper the catalogue actually uses, checked.
console.log("\nFirestore's typed JSON unwraps to what a card expects");
ok(plain({ stringValue: "Luazo Crib" }) === "Luazo Crib", "a string");
ok(plain({ integerValue: "32000" }) === 32000, "an integer, which arrives as a string");
ok(plain({ doubleValue: 1.21 }) === 1.21, "a double");
ok(plain({ booleanValue: true }) === true, "a boolean");
ok(plain({ nullValue: null }) === null, "a null");
ok(plain(undefined) === undefined, "an absent field");
ok(plain({ somethingNew: 1 }) === undefined, "and an unknown wrapper is undefined rather than a throw");

const imgs = plain({
  arrayValue: { values: [{ mapValue: { fields: { url: { stringValue: "https://x/1.jpg" } } } }] },
});
ok(Array.isArray(imgs) && imgs[0].url === "https://x/1.jpg", "an array of maps, which is imageUrls");

const price = plain({
  mapValue: { fields: { price: { integerValue: "150000" }, model: { stringValue: "per_night" } } },
});
ok(price.price === 150000 && price.model === "per_night", "a nested map, which is customPrice");

// An empty map and an empty array are real shapes in this data.
ok(JSON.stringify(plain({ mapValue: {} })) === "{}", "an empty map");
ok(JSON.stringify(plain({ arrayValue: {} })) === "[]", "an empty array");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
