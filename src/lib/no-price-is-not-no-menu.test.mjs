// EVERY CAFÉ ON THE SITE SAID "PRICE ON REQUEST".
//
// Counted against the live data on 20 December: all 51 publicly visible
// Food & Drink listings carry no price at all. Not customPrice, not a
// service tier, not a menu item. Checked three times, because the first two
// readings were wrong in opposite directions — once a lazy-loading artifact,
// once because a service's price lives in services[].tiers[].price and not
// in services[].price.
//
// It is not a bug in the card and no other field will fix it. Sabię does not
// take payment for a plate of food, so publish never writes a headline price
// for one: scoutListingDraft.js says so where it drops the row, "F&B is
// never payable on Sabię".
//
// But 46 of those 51 carry a menu — 33 a PDF, 20 photographs of the pages,
// 1 the structured sections — and the listing page already renders it. So
// the card was the only thing in the chain that did not know, and it was
// telling people to go and ask for something one tap away.
//
// The five with no menu keep the old words, because for them they are true.
//
// Run: npx tsx src/lib/no-price-is-not-no-menu.test.mjs

import { readFileSync } from "node:fs";
import { hasMenu, noPriceLabel, priceLine } from "./listing-price.ts";

let fails = 0;
const ck = (ok, label) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${label}`); };

// ── the three menu shapes that are actually in the data ────────────────────
console.log("\na menu is a menu in all three shapes it is stored in");
ck(hasMenu({ menuPdfUrl: "https://x/menu.pdf" }) === true, "a PDF the rep photographed (33 of the 51)");
ck(hasMenu({ menuPhotos: [{ url: "https://x/1.jpg" }] }) === true, "photographs of the pages (20)");
ck(hasMenu({ menu: [{ name: "The Bar", items: [] }] }) === true, "the structured sections publish builds (1)");

console.log("\nand nothing is not");
ck(hasMenu({}) === false, "a listing with none of them");
ck(hasMenu({ menuPdfUrl: "" }) === false, "an empty string, which is how a cleared field reads");
ck(hasMenu({ menuPdfUrl: "   " }) === false, "and whitespace, which is how a typed-then-deleted one reads");
ck(hasMenu({ menuPhotos: [] }) === false, "an empty photo array");
ck(hasMenu({ menu: [] }) === false, "an empty menu array, which is what 50 of the 51 carry");
ck(hasMenu(null) === false, "and no listing at all does not throw");

// ── what goes in the price slot ────────────────────────────────────────────
console.log("\nthe words in the price slot follow the menu, not the category");
ck(noPriceLabel({ menuPdfUrl: "https://x/menu.pdf" }) === "See the menu",
  "a café with a menu is told to look at it");
ck(noPriceLabel({}) === "Price on request",
  "and one with nothing keeps the old words, which are still true for it");

// DELIBERATELY NOT KEYED ON THE CATEGORY. A thing with a menu is a thing
// whose prices you read off the menu, whatever collection it came out of.
ck(noPriceLabel({ menuPhotos: [1], role: "ExperienceProviders" }) === "See the menu",
  "an experience that happens to carry a menu says the same thing");

// ── and the sentence version agrees with the card ──────────────────────────
//
// These were two separate strings saying the same wrong thing in two places:
// the card's span and priceLine, which feeds the listing page and the meta
// description a crawler reads. One rule now, so they cannot disagree.
console.log("\nthe card and the listing page say the same thing");
ck(priceLine({ menuPdfUrl: "https://x/menu.pdf" }) === "See the menu",
  "priceLine sends a café to its menu");
ck(priceLine({}) === "Price on request",
  "and still says price on request when there is genuinely nothing");

// A REAL PRICE STILL WINS. The whole point is the slot where there is no
// number, and a stay with a rate must be unaffected by any of this.
const priced = { customPrice: { price: 150000 }, currency: "NGN", menuPdfUrl: "https://x/menu.pdf" };
ck(/150,000/.test(priceLine(priced)), "a listing with a real price still prints the price, menu or not");

console.log("\nand both surfaces go through the one rule");
const CARD = readFileSync(new URL("../components/front/Row.tsx", import.meta.url), "utf8");
ck(/priceLine\(l, money\)/.test(CARD),
  "the card goes through priceLine, which picks the label and converts the money");
ck(!/>Price on request</.test(CARD), "and no longer carries its own copy of the words");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
