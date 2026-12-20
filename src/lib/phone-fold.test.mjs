// THE PHONE FOLD.
//
// Measured on the live home screen at 390x844 on 20 December:
//
//     fixed nav          64px
//     sticky filter bar 116px   (city and search 70, category pills 45)
//     bottom tab bar     ~64px
//     ----------------------
//                       244px, 29% of the screen
//
// and 180 of those stay spoken for the whole way down the feed, because the
// nav and the bar are both pinned. A reader going down a wall of photographs
// pays 116px a screen for two controls they are not touching.
//
// (An earlier note in this session said 56%. That was read off a screenshot
// taken at deviceScaleFactor 2 and never halved. The figure is 28%, and it
// is written down here so nobody re-derives the wrong one.)
//
// The bar cannot simply go: the home page's own note says steering a feed
// should not mean scrolling back up to find the controls. So it goes away on
// the way DOWN, which is when you are reading, and returns on the first
// scroll UP, which is the same gesture as reaching for it.
//
// Run: npx tsx src/lib/phone-fold.test.mjs

import { readFileSync } from "node:fs";
import { chromeHidden, SHOW_ABOVE, THRESHOLD } from "./scroll-chrome.ts";

let fails = 0;
const ck = (ok, label) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${label}`); };

// ── the rule ───────────────────────────────────────────────────────────────
console.log("\nnear the top the bar is always there");
ck(chromeHidden({ y: 0, lastY: 0, hidden: false }) === false, "at the very top");
ck(chromeHidden({ y: 120, lastY: 0, hidden: false }) === false, "and while the page has barely moved");
// Even if it was hidden further down, coming back to the top shows it: that
// is where somebody picks a city or a category.
ck(chromeHidden({ y: 40, lastY: 600, hidden: true }) === false,
  "and scrolling back to the top brings it back whatever it was doing");

console.log("\npast that, down hides and up shows");
ck(chromeHidden({ y: 600, lastY: 400, hidden: false }) === true, "scrolling down hides it");
ck(chromeHidden({ y: 400, lastY: 600, hidden: true }) === false, "scrolling up brings it back");
ck(chromeHidden({ y: 900, lastY: 880, hidden: true }) === true, "and it stays hidden while you keep going down");

console.log("\na twitch is not a scroll");
// WITHOUT THIS THE BAR FLICKERS. Momentum scrolling reports small moves in
// both directions as it settles, and an unguarded y > lastY flips the bar
// several times a second under a thumb that is barely moving.
ck(chromeHidden({ y: 605, lastY: 600, hidden: false }) === false,
  `a ${5}px drift does not hide it (threshold ${THRESHOLD})`);
ck(chromeHidden({ y: 595, lastY: 600, hidden: true }) === true,
  "and a 5px drift the other way does not show it either");
ck(chromeHidden({ y: 600, lastY: 600, hidden: true }) === true, "no movement changes nothing");

console.log("\nand the thresholds are the ones the measurement produced");
ck(SHOW_ABOVE === 180, `always shown above ${SHOW_ABOVE}px, the nav plus the bar`);
ck(THRESHOLD >= 8 && THRESHOLD <= 24, `and a ${THRESHOLD}px threshold, about a line of text`);

// ── and the bar actually uses it ───────────────────────────────────────────
const FEED = readFileSync(new URL("../components/HomeFeed.tsx", import.meta.url), "utf8");
const live = FEED.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

console.log("\nthe feed's bar is driven by that rule");
ck(/chromeHidden\(/.test(live), "the scroll handler asks the rule rather than comparing inline");
ck(/-translate-y-full/.test(live), "and the bar is moved out of the way when it says so");

// TRANSLATED, NOT UNMOUNTED. The bar is sticky: moving it up by its own
// height lands it inside the 64px the opaque fixed nav already covers, and
// nothing below it moves because a stuck element is out of the flow.
// Unmounting it would reflow the whole feed on every scroll.
ck(/data-sticky-filters/.test(live), "the bar is still in the markup, which short-screen.test.mjs needs");
ck(/sticky top-16/.test(live), "and still sticky, so it comes back pinned where it was");

// SOMEBODY WHO ASKED FOR LESS MOVEMENT GETS LESS MOVEMENT. The bar still
// hides, it just does not travel to get there.
ck(/motion-reduce:transition-none/.test(live), "the slide is dropped under prefers-reduced-motion");

// A PHONE PROBLEM, FIXED AT PHONE WIDTHS. At 1440 the feed has four columns
// and the bar costs a fraction of what it costs at 390, so a laptop keeps
// the bar exactly where it was.
ck(/md:translate-y-0/.test(live), "and the bar stays put from the tablet breakpoint up");

// ONE READ PER FRAME. Touching scrollY on every scroll event reads layout
// dozens of times a second on the one page that must not scroll badly.
ck(/requestAnimationFrame/.test(live), "and scroll position is sampled once a frame");
ck(/removeEventListener\("scroll"/.test(live), "with the listener removed on unmount");
ck(/\{ passive: true \}/.test(live), "and registered passive, so it cannot block the scroll");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
