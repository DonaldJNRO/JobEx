// THE DESKTOP RAIL WAS FOUR LINKS AND A LONG DROP.
//
// Measured on the live home screen: the rail is 224px wide and runs from
// under the nav to the bottom of the window. At 1440x900 that is 836px tall
// holding 208px of links, so 628 pixels, 75% of it, were empty panel. At
// 768x1024 it was 78%.
//
// Two things were wrong with that, and only one of them is decoration.
//
// BOOKINGS WAS NOT IN IT. /bookings is in the top header and in the phone's
// drawer and was nowhere in the rail, so the one place a desktop visitor
// looks for navigation could not take them to what they had booked.
//
// AND THE FOOTER IS DELIBERATELY ABSENT HERE. showsFooter is
// isMarketingRoute, because a feed you scroll for ever should not end in a
// sitemap. That rule is right and it left How it works, About, Contact,
// Privacy and Terms reachable from the feed by exactly one header link on a
// desktop. On a phone the drawer carries them; on a desktop the rail is the
// whole of the navigation.
//
// So the rail carries both groups now: the destinations at the top, the
// quiet pages on the bottom edge. The feed still does not end in a sitemap.
//
// Run: npx tsx src/lib/desktop-rail.test.mjs

import { existsSync } from "node:fs";
import { readFileSync } from "node:fs";

let fails = 0;
const ck = (ok, label) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${label}`); };

const SHELL = readFileSync(new URL("../components/AppShell.tsx", import.meta.url), "utf8");
const live = SHELL.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const block = (name) => {
  const i = live.indexOf(`const ${name}`);
  return i === -1 ? "" : live.slice(i, live.indexOf("];", i));
};
const hrefs = (name) => [...block(name).matchAll(/href:\s*"([^"]+)"/g)].map((m) => m[1]);

const TABS = hrefs("TABS");
const RAIL_ONLY = hrefs("RAIL_ONLY");
const RAIL_PAGES = hrefs("RAIL_PAGES");

// ── the gap that was actually a gap ────────────────────────────────────────
console.log("\nthe rail can reach what you booked");
ck(RAIL_ONLY.includes("/bookings"), "bookings is in the rail");
ck(!TABS.includes("/bookings"),
  "and not in TABS, so the phone's bottom bar stays four thumbs wide");
ck(/\[\.\.\.tabs,\s*\.\.\.RAIL_ONLY\]/.test(live), "the rail renders both lists, the bottom bar only its own");

// THE PHONE BAR IS UNCHANGED. Five icons across 390px is how a bar stops
// being tappable, and the app's own bar does not carry bookings either.
const barBlock = live.slice(live.indexOf('data-chrome="bar"'));
ck(!/RAIL_ONLY/.test(barBlock), "the bottom bar never sees the rail's extra");

// ── the quiet half ─────────────────────────────────────────────────────────
console.log("\nand the pages the feed otherwise hides on a desktop");
for (const p of ["/how-it-works", "/about", "/contact", "/privacy", "/terms"]) {
  ck(RAIL_PAGES.includes(p), `the rail offers ${p}`);
}
ck(/mt-auto/.test(live), "pinned to the bottom edge, so the spare height is a gap between groups");

// NOT THE FOOTER MOVED. The feed must still not end in a sitemap, which is
// what showsFooter is for; this is persistent chrome, not the end of a
// scroll, and it stays shorter than the footer's own list.
const FOOTER = readFileSync(new URL("../components/Footer.tsx", import.meta.url), "utf8");
const footerLinks = [...FOOTER.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
ck(RAIL_PAGES.length < footerLinks.length,
  `the rail's list is shorter than the footer's (${RAIL_PAGES.length} against ${footerLinks.length})`);
ck(/showsFooter/.test(SHELL), "and the footer rule is untouched");

// ── and no link in it can rot ──────────────────────────────────────────────
//
// A rail link that 404s is worse than no rail link: it is on every app
// screen. Each one is checked against the route that has to exist for it.
console.log("\nevery link in the rail points at a page that exists");
for (const href of [...TABS, ...RAIL_ONLY, ...RAIL_PAGES]) {
  const dir = href === "/" ? "src/app" : `src/app${href}`;
  ck(existsSync(`${dir}/page.tsx`), `${href} has a page`);
}

// ── and it survives a short window ─────────────────────────────────────────
//
// A laptop at 1280x600 leaves the rail 536px for ten links and a divider. It
// fits today, and overflow-y-auto is what stops the quiet group being
// unreachable on the day it does not.
console.log("\nand a short laptop can still reach the bottom of it");
ck(/overflow-y-auto/.test(live), "the rail scrolls rather than clipping when it runs out of height");

// ── THE BAR ABOVE IT HAS TO SHARE ITS LEFT EDGE ───────────────────────────
//
// The Navbar centred its contents in a max-w-6xl box, always. On a marketing
// page that is right, because the body is centred in the same box. On any
// page carrying the rail it is wrong: the rail takes the left 224px and the
// body is inset behind it, so nothing under the bar is centred in the window
// any more.
//
// Measured at 1440x900 before the fix: the wordmark sat at x=176. The window
// edge is 0, the rail's icon column is 28, the content column is 476. It
// lined up with none of them and floated in dead space over the sidebar,
// which is what the founder photographed and read as the chrome being in two
// unrelated pieces.
//
// After: 28 on every page with a rail, directly above Home. The front page
// keeps its own masthead at the page gutter and the marketing pages keep the
// centred box their own text uses.
console.log("\nthe bar and the rail share one left edge");
const NAV = readFileSync("src/components/Navbar.tsx", "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .split("\n").filter((l) => !l.trimStart().startsWith("//")).join("\n");
ck(/showsShell\(pathname\)/.test(NAV),
  "the bar asks whether this page has a rail before choosing a grid");
ck(/\?\s*"px-gutter md:px-7"/.test(NAV),
  "with a rail it runs full width and indents to the rail's own icon column");
ck(/max-w-6xl mx-auto/.test(NAV),
  "and without one it keeps the centred box the page body uses");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
