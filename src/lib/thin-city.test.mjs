// A CITY WITH ONE LISTING SHOWS THAT LISTING.
//
// The home page narrowed by city, and the thing it narrowed was a SAMPLE.
// getFeaturedListings(40) reads ceil(40 / 6) * 2 = 14 documents per role
// against 30 food listings, shuffles what survives and slices to 40.
//
// So Nottingham, whose only listing is Nita Cocktails, appeared when the
// sample happened to include it and read as empty when it did not. Same for
// Bamako, Nouakchott, and London's two: every thin city on the platform,
// which is every city except Lagos, Abuja and Jos.
//
// Nothing errored. The city picker said "1 place" and the feed said nothing
// here, and both were reading the same database.
//
// This is the family's recurring bug: filter a capped read and report the
// result as a fact about the data. A users list of 200 against a cap of 100
// did it, and a search that read 100 rows and said "No Results Found" did it.
//
// Run: tsx src/lib/thin-city.test.mjs

import { readFileSync } from "node:fs";

let fails = 0;
const ok = (cond, label) => {
  if (!cond) { console.error("  FAIL " + label); fails++; } else { console.log("  ok   " + label); }
};
const code = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");

const LISTINGS = code("src/lib/listings.ts");
const HOME = code("src/app/page.tsx");
const FEED = code("src/components/front/Front.tsx");
const SERVER = code("src/lib/catalogue-server.ts");

// THE READ MOVED TO THE SERVER, and the rule moved with it. The home page no
// longer fetches in the browser: it is a server component that reads the
// catalogue once per revalidate window for everybody. A sampled read there
// would hide a thin city exactly as the old one did, so the assertions
// follow the read rather than the file it used to live in.
console.log("\nthe page that filters reads everything");
ok(/getCatalogueOnServer\(\)/.test(HOME), "the home page reads the catalogue on the server");
ok(!/getFeaturedListings\(\d+\)/.test(HOME), "rather than a sampled featured read");
ok(!/getFeaturedListings\(\d+\)/.test(FEED), "and neither does the feed it hands them to");

console.log("\nand the server read genuinely does not cap");
const body = SERVER.slice(SERVER.indexOf("export async function getCatalogueOnServer"));
const fn = body.slice(0, body.indexOf("\n}"));
ok(!/\.slice\(/.test(fn), "no slice, which is half of the original bug");
ok(!/limit/i.test(fn), "and no limit, which is the other half");
ok(/isPublicListing/.test(fn), "while still hiding founder, test and hidden listings");
// pageSize is the REST API's own cap and the one number that could silently
// reintroduce this. 300 against a catalogue of 112 is room to grow; the day
// it is not, this test is where it should be noticed.
const PAGE_SIZE = Number((SERVER.match(/pageSize=(\d+)/) || [])[1]);
ok(PAGE_SIZE >= 300, `the per-role page size leaves room (${PAGE_SIZE})`);

console.log("\nand a failed read is still a failure, not an empty city");
ok(/export async function getPublicCatalogue/.test(LISTINGS), "there is a catalogue read that does not sample");
// The old feed fetched again from the browser when the server read failed.
// The front page is handed `failed` by the server and says so, which is the
// rule failure-is-not-empty.test.mjs holds the whole site to: an outage is a
// fact about us and an empty marketplace is a fact about the data.
ok(/failed/.test(FEED), "and the page is told when the read failed rather than rendering nothing");
const cbody = LISTINGS.slice(LISTINGS.indexOf("export async function getPublicCatalogue"));
const cfn = cbody.slice(0, cbody.indexOf("\n}"));
ok(/getAllListings\(\)/.test(cfn), "it goes through getAllListings, which has no limit()");
ok(!/limit\(/.test(cfn), "and adds no limit of its own");
ok(!/slice\(/.test(cfn), "and no slice, which is the other half of the same bug");
ok(/isPublicListing/.test(cfn), "while still hiding founder, test and hidden listings");

console.log("\nand getFeaturedListings still samples, for the strip that wants one");
ok(/export async function getFeaturedListings/.test(LISTINGS), "it still exists");
const feat = LISTINGS.slice(LISTINGS.indexOf("export async function getFeaturedListings"));
ok(/limit\(/.test(feat.slice(0, feat.indexOf("\n}"))), "and still caps its read, which is right for featured");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
