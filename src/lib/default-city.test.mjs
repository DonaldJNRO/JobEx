// THE TWO FRONT DOORS OPEN ON THE SAME CITY.
//
// The app has had a default since it shipped: GridHomeScreen's
// DEFAULT_CITY is 'Lagos'. The website had the picker and the filtering and
// NO default, so it opened on every city at once. Not a bug anybody could
// see in a screenshot, and a different product from the one the phone
// sells.
//
// Lagos because that is where the inventory is, measured against
// production 21 Oct 2026: 31 of 62 listings in Lagos, 54 of 62 in Nigeria,
// and the four in the UK carrying no services between them.
//
// Run: tsx src/lib/default-city.test.mjs

import { readFileSync, existsSync } from "node:fs";
import { readSibling, skipNote } from "./sibling.mjs";

let fails = 0;
const ok = (cond, label) => {
  if (!cond) { console.error("  FAIL " + label); fails++; } else { console.log("  ok   " + label); }
};
const code = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");

const PLACE = code("src/lib/listing-place.ts");
// THE FEED MOVED, AND THE PAGE STAYED.
// src/app/page.tsx is a server component now: it reads the catalogue and
// hands it to the feed, so the home page arrives with places on it instead of
// 2.8 seconds of skeleton. Everything this file is about lives in the feed.
const HOME = code("src/components/front/Front.tsx");

console.log("\nthe website opens where the app opens");
ok(/DEFAULT_CITY_ID = "lagos"/.test(PLACE), "the default is written down, not typed into a component");
ok(/useState<string \| null>\(DEFAULT_CITY_ID\)/.test(HOME), "a first visit lands in Lagos, from the first render");

// THE STORAGE RULE MOVED OUT, and this test moved with it rather than being
// loosened. The account page writes the same key, and for a while it cleared
// it for Everywhere while this page stored a sentinel, so a choice made in
// one place meant something else in the other. Both now go through
// lib/city-choice.ts, and city-choice.test.mjs owns the three states and the
// private-window case. What belongs HERE is that the front page delegates
// rather than keeping a second opinion.
console.log("\nand a deliberate choice survives, through the one module that owns it");
const CHOICE = code("src/lib/city-choice.ts");
ok(/from "@\/lib\/city-choice"/.test(HOME), "the front page reads the choice through the shared module");
ok(/readCity\(\)/.test(HOME) && /writeCity\(/.test(HOME), "both directions, not just the read");
ok(!/"sabie\.city"/.test(HOME), "and does not spell the key itself, which is how the two drifted");
ok(/EVERYWHERE = "__all__"/.test(CHOICE),
  '"All cities" is stored as a sentinel, so choosing everywhere is not undone by the default');
ok(/setItem\(CITY_KEY, id \?\? EVERYWHERE\)/.test(CHOICE),
  "and is written rather than cleared, which is what made it indistinguishable from never having chosen");
ok(/catch \{\s*return undefined;/.test(CHOICE),
  "a private window that cannot remember reads as never-chosen, so the default stands");

console.log("\nand nobody walks into an empty city without being told");
// THE OLD PICKER IS GONE AND SO ARE ITS COUNT ROWS. It was a
// full-screen sheet listing every city with "12 places" beside it. The
// front page replaced it with the Where control inside the search pill,
// which is a native select: it cannot carry a count per row, and a native
// select is the right control on a phone. The rule those assertions
// protected was about a picker that no longer exists. What still matters,
// and is asserted above, is which city the page opens on and that the
// choice is kept.

// THE OTHER HALF OF THE PAIR, where the phone is on disk.
const APP_SRC = readSibling("sabie-v53-main", "screens", "renter", "feed", "GridHomeScreen.js");
console.log("\nand the phone still agrees");
if (APP_SRC) {
  const src = APP_SRC;
  const m = src.match(/DEFAULT_CITY\s*=\s*'([^']+)'/);
  ok(!!m, "the app declares a default city");
  ok(m && m[1].toLowerCase() === "lagos",
    `and it is Lagos, which is what the website now matches (app says "${m ? m[1] : "?"}")`);
} else {
  console.log("  --   sabie-v53-main not on this machine, skipped");
}

console.log("\nand the list is ordered by what is in it");
// The cities collection's `order` had London at 2, ahead of Abuja's 12 and
// Jos's 10, on the strength of TWO listings, plus a tie at 4. A hand-set
// rank nobody maintains sends people to the emptiest city first.
ok(/count\.get\(b\.id\) \?\? -1\) - \(count\.get\(a\.id\) \?\? -1\)/.test(HOME),
  "deepest city first, by real count, not the hand-set order");
ok(/\(a\.order \?\? 99\) - \(b\.order \?\? 99\)/.test(HOME),
  "falling back to the stored order when two cities hold the same number");
ok(/localeCompare/.test(HOME),
  "and a stable tiebreak by name, so the list does not reshuffle");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
