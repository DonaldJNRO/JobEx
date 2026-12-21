// THE SCALE HAS A TOP, AND THE WEIGHT RUNS THE RIGHT WAY.
//
// Three sites were measured in a real browser before this was written, because
// "make it look premium" is not a thing you can assert and the differences
// that actually separate them are.
//
//   Revolut   h1 87.57px / weight 500 / line-height 1.00 / tracking -2.08px
//             body 16px. 12px appears 110 times. Weight 700 appears TWICE on
//             an 8,709px page.
//   Aman      headings 31.08px / weight 400 serif. Property tiles 915x541 and
//             439x541, photograph filling 105-107% of the tile, border radius
//             ZERO, all text outside the frame.
//   SpaceX    two sizes on the entire site, 13.008px and 12px.
//
// Against those, Sabie's feed ran an 18px card name at weight 700 over 14px
// body: a biggest-to-body ratio of 1.3 to 1, with the heaviest weight on the
// smallest type. Both of those are now fixed, and both are the kind of thing
// that creeps back one component at a time.
//
// Run: tsx src/lib/premium-type.test.mjs

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

let fails = 0;
const ok = (cond, label) => {
  if (!cond) { console.error("  FAIL " + label); fails++; } else { console.log("  ok   " + label); }
};

const css = readFileSync("src/app/globals.css", "utf8");
const walk = (d) => readdirSync(d).flatMap((n) => {
  const f = join(d, n);
  return statSync(f).isDirectory() ? walk(f) : /\.tsx$/.test(n) ? [f] : [];
});
const files = ["src/app", "src/components"].flatMap(walk);
// Comments in this repo describe the sizes they are arguing about, so a scan
// for a class name has to ignore them or it finds its own reasoning. This was
// written stripping only block comments and it failed on its FIRST run against
// correct code: the note beside the tile explaining that the radius used to be
// rounded-2xl is a `//` line comment, so the test read the word "rounded-2xl"
// in the sentence saying it had been removed. Line comments are matched only
// where one opens a line, so a `https://` inside an attribute survives.
const code = (f) =>
  readFileSync(f, "utf8")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^[ \t]*\/\/[^\n]*/gm, "");

console.log("\nthe ratio: the biggest thing on the page against the body");
const rung = (name) => {
  const m = css.match(new RegExp(`--text-${name}:\\s*([\\d.]+)rem`));
  return m ? parseFloat(m[1]) * 16 : null;
};
const monument = rung("monument");
const hero = rung("hero");
const body = rung("body");
ok(body === 16, `body is ${body}px`);
ok(monument === 88, `monument is ${monument}px, Revolut's figure`);
ok(hero === 56, `hero is ${hero}px, the phone step of the same line`);
ok(monument / body === 5.5, `${monument / body} to 1 against the body, where Revolut is 5.5 and this site was 1.3`);

console.log("\nand monument is reserved to the one line that earns it");
// A top rung every page reaches for is not a top rung. One h1, on the home
// page, is the whole budget.
const monumentUses = files.flatMap((f) =>
  (code(f).match(/text-monument(?![\w-])/g) || []).map(() => f.replace("src/", "")),
);
ok(monumentUses.length === 1, monumentUses.length === 1
  ? `used once, in ${monumentUses[0]}`
  : `used ${monumentUses.length} times: ${monumentUses.join(", ")}`);
ok(monumentUses[0] === "components/Opening.tsx", `and it is the opening line`);

console.log("\nlarge and light, not small and heavy");
// The base rule, which every h1 and h2 on the site inherits.
const h = css.match(/h1,\s*h2\s*\{[^}]*\}/);
ok(!!h, "the h1/h2 rule is still there");
ok(/font-weight:\s*500/.test(h?.[0] ?? ""), "display weight is 500, Revolut's figure, not 600");
ok(/letter-spacing:\s*-0\.02em/.test(h?.[0] ?? ""), "and tracking is -0.02em");

// The opening line itself, which overrides nothing and must not.
const opening = code("src/components/Opening.tsx");
ok(/font-medium/.test(opening), "the opening line is set at font-medium");
ok(!/font-(semibold|bold|extrabold|black)/.test(opening), "and nothing on it is bolder");
ok(/leading-\[1\.02\]/.test(opening), "line-height 1.02, where the browser default at this size would be 1.2");

console.log("\nthe card is a photograph, not a box");
const card = code("src/components/ListingCard.tsx");
const skeleton = code("src/components/FeedSkeleton.tsx");
// Aman's tiles measure 0px. This was rounded-2xl, 16px, the last piece of
// card chrome left after the border and the panel background went.
ok(!/rounded-2xl/.test(card), "the tile has no corner radius");
ok(!/rounded-2xl/.test(skeleton), "and neither does the placeholder that stands in for it");
// The skeleton is what the visitor looks at until the photographs land, so a
// gap it does not share is a reflow on every tile at once.
const gapsOf = (src) => (src.match(/gap-\d+/g) || []).join(",");
ok(gapsOf(code("src/components/MasonryFeed.tsx")) === gapsOf(skeleton),
  `the wall and its skeleton use the same gaps (${gapsOf(skeleton)})`);

console.log("\nand nothing on a card is bold");
// The name is the one thing that may be larger. Everything else, the place,
// the category, the rating, the price and its unit, sits at 12px.
ok(/<h3 className="font-medium text-body/.test(card), "the name is 16px at weight 500");
ok(!/font-semibold|font-bold/.test(card), "no weight above 500 anywhere on the card");
ok(!/text-small/.test(card), "and no 14px: the card is two sizes, 16 and 12");

console.log("\nand the chrome sits below the content, on the content's own ground");
// THE RAIL WAS WHITE ON A CREAM PAGE. bg-card is #ffffff; the page, the
// navbar above it and the feed beside it are all #FAF6ED. So a pure white
// panel ran the window's full height down the left of a cream page, with a
// hairline between them doing nothing, and the phone's tab bar did the same
// along the bottom. Every reference measured puts its navigation on the same
// ground as the page. The hairline separates; the colour should not.
const shell = code("src/components/AppShell.tsx");
ok(!/bg-card/.test(shell), "the rail and the tab bar are on the page's cream, not white");
ok(/border-r border-line/.test(shell), "and one hairline does the separating");

// The current page was a filled rounded-xl panel with its label at weight
// 700: the only rounded container left on the site once the tiles went
// square, and the heaviest type on a screen whose card names are 16px at 500.
ok(!/rounded-(xl|lg|2xl|full)/.test(shell), "nothing in the chrome is a rounded container");
ok(!/font-(semibold|bold|extrabold)/.test(shell), "and nothing in it is bolder than the card names beside it");
ok(/w-\[2px\] bg-ink/.test(shell), "the current page is marked by a rule, not a box");
// 14px against the feed's 16. Navigation that is set at the same size as the
// name of a business is competing with it.
ok(!/text-body/.test(shell), "and the rail's labels sit a step below the content");

console.log("\nand the inversion is gone from every page, not just the home page");
// THE AUDIT THAT PRODUCED THIS SECTION. Sixteen pages were measured in a
// real browser at 1440x900, reading the computed size and weight of every
// element that renders its own text. Before:
//
//   /                 5.5 to 1        the one page that had been redesigned
//   /why /sources     3.5 to 1        the editorial pages
//   /listing/*        2.3 to 1        the page where somebody spends money
//   /trips /cart /bookings /auth/*
//                     1.5 to 1        five pages behind one shared component
//
// and 56 headings set at weight 600, 700 or 800. Revolut uses weight 700
// twice on an 8,709px page. The site now has none at all, anywhere, and no
// page is below 3.5 to 1.
const everyTsx = files.map(code).join("\n");
ok(!/font-(extrabold|black)(?![\w-])/.test(everyTsx), "nothing on the site is set above weight 700");
// A display size is a voice. A voice does not also need to shout.
const SIZE = /(?:sm:|md:|lg:|xl:)?text-(?:title|display|hero|monument)(?![\w-])/;
const HEAVY = /font-(?:semibold|bold|extrabold|black)(?![\w-])/;
const shouting = [];
for (const f of files) {
  for (const line of code(f).split("\n")) {
    if (SIZE.test(line) && HEAVY.test(line)) shouting.push(f.replace("src/", "") + ": " + line.trim().slice(0, 60));
  }
}
ok(shouting.length === 0, shouting.length ? shouting[0] : "and no display size is paired with a weight above 500");

// Five pages sat at 1.5 to 1 because one component set their title at 24px.
const header = code("src/components/ui/PageHeader.tsx");
ok(/text-display sm:text-hero/.test(header), "the shared page title is 36px on a phone and 56px above it");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
