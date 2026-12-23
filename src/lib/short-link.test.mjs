// A BUSINESS IS STORED TWICE AND THE TWO IDS NEVER MATCH.
//
// Measured 23 Dec 2026 against production: 128 `businesses_index`
// documents, 116 carrying an `adId`, and ZERO whose own id equals it. The
// index id is a composite of owner, role and name; the ad lives under
// `ads/<Role>/documents/<short id>`.
//
// On the same business, on the same day:
//
//   www.sabieapp.com/b/miZd2EZQVNMw1jm6Czbd              307 -> the listing
//   www.sabieapp.com/b/0bty…_the_ice_cream_factory       404
//
// The app shared the index form before 29 Oct 2026, so every business link
// shared in that period is still dead in somebody's WhatsApp. A share link
// that 404s is worse than no share link: the person who sent it looks like
// they sent a broken thing, and nobody reports it because nobody knows.
//
// This cannot call Firestore, so it holds the SHAPE of the resolver: that
// the index is tried at all, and that it is tried in the one order that is
// correct.
//
// Run: tsx src/lib/short-link.test.mjs

import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const SRC = readFileSync(new URL("./listings.ts", import.meta.url), "utf8");

let pass = 0;
const it = (what, fn) => {
  try { fn(); pass++; console.log(`  PASS  ${what}`); }
  catch (e) { console.log(`  FAIL  ${what}\n        ${e.message}`); process.exitCode = 1; }
};

console.log();

it("THE GUARD CAN FAIL: the resolver was found", () => {
  assert.ok(SRC.includes("export async function resolveListing"), "no resolveListing");
  assert.ok(SRC.includes("export async function getListingById"), "no getListingById");
});

it("there is a lookup that goes through businesses_index", () => {
  assert.match(SRC, /export async function getListingByBusinessId/,
    "nothing bridges an index id to its ad, so /b/<index id> is a 404");
});

it("and it reads the index and follows adId, rather than guessing", () => {
  const at = SRC.indexOf("export async function getListingByBusinessId");
  const body = SRC.slice(at, SRC.indexOf("\n}", at));
  assert.match(body, /businesses_index/, "it does not read businesses_index");
  assert.match(body, /adId/, "it does not follow adId");
  assert.match(body, /getListingById/, "it does not resolve the ad it found");
});

it("AN INDEX ENTRY WITH NO adId RESOLVES TO NOTHING", () => {
  /*
    Twelve of the 128 have no listing behind them. A 404 is the honest
    answer for a business that is not there, and inventing one would put a
    dead page behind a real looking link.
  */
  const at = SRC.indexOf("export async function getListingByBusinessId");
  const body = SRC.slice(at, SRC.indexOf("\n}", at));
  assert.match(body, /if \(!adId\) return null/,
    "a missing adId does not short circuit, so it will try to fetch an empty id");
});

it("THE ORDER IS right: direct id, then the index, then the prefix guess", () => {
  /*
    The direct hit is cheaper, and an exact match in the index must always
    beat a fuzzy match on the front of an id. Reordered, a business could
    resolve to whichever other listing happens to share its first
    characters.
  */
  const at = SRC.indexOf("export async function resolveListing");
  const body = SRC.slice(at, SRC.indexOf("\n}\n", at));
  const byId = body.indexOf("getListingById(value)");
  const byBiz = body.indexOf("getListingByBusinessId(value)");
  const byPrefix = body.indexOf("getListingByIdPrefix(value)");
  assert.ok(byId > -1, "no direct id lookup");
  assert.ok(byBiz > -1, "resolveListing never tries the index");
  assert.ok(byPrefix > -1, "no prefix fallback");
  assert.ok(byId < byBiz, "the index is tried before the direct id lookup");
  assert.ok(byBiz < byPrefix, "the prefix guess is tried before the exact index match");
});

it("a lookup failure is swallowed rather than thrown at the visitor", () => {
  /*
    Same rule the route already follows: Firestore blinking is not a
    missing business, and telling somebody their link is dead because of
    it is the wrong answer.
  */
  const at = SRC.indexOf("export async function getListingByBusinessId");
  const body = SRC.slice(at, SRC.indexOf("\n}", at));
  assert.match(body, /catch\s*\{[\s\S]*?return null/, "an error escapes the lookup");
});

console.log();
console.log(pass === 6 ? "  short-link: 6/6 passed" : `  short-link: ${pass}/6`);
