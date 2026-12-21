// EVERY FULL-SCREEN SURFACE IS BOUNDED ON A LAPTOP.
//
// The room screen was `fixed inset-0` with no width constraint in the file.
// Right at 390px, horrible at 1280: a room photo stretched across the whole
// monitor, a date field 630px wide for eight characters, and a price at the
// far left with its own button 1,200px away at the far right.
//
// Nothing was broken. Nothing was bounded either, and a thing nobody
// bounded is a thing that looks designed for one screen and abandoned on
// every other. This sweeps rather than spot-checks because spot-fixing one
// case and missing its sibling is the mistake of the day.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

let fails = 0;
const ck = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`); if (!cond) fails++; };

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = join(dir, e.name);
  return e.isDirectory() ? walk(p) : (/\.tsx$/.test(e.name) ? [p] : []);
});

const files = [...walk("src/components"), ...walk("src/app")];

// A surface that covers the window must say how wide it is willing to be.
const unbounded = [];
for (const f of files) {
  const src = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  if (/<ScreenPanel/.test(src)) continue;          // bounded BY the shell
  if (!/(<input|<select|<textarea|<h1|<h2|<p className)/.test(src)) continue;

  // THE ELEMENT ITSELF, not the file. The first version of this asked
  // whether "max-w-" appeared ANYWHERE in the source, and RoomGallery has a
  // max-w-xs on a date label, so unwrapping the whole screen still passed.
  // Ninth time a guard in this family matched a spelling instead of the
  // thing it cares about. Read the className that carries `fixed inset-0`
  // and ask whether THAT is capped.
  for (const m of src.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\}|\{cx\(([\s\S]*?)\)\})/g)) {
    const cls = m[1] ?? m[2] ?? m[3] ?? "";
    if (!/fixed inset-0/.test(cls)) continue;
    if (/(max-w-|md:max-w)/.test(cls)) continue;

    // A BACKDROP IS NOT AN UNBOUNDED SCREEN. The booking sheet and the city
    // picker cover the window on purpose, to CENTRE a capped child: the
    // outer element positions, the inner one is `sm:max-w-md`. Both were
    // already right, and a guard that called them wrong would have been
    // retuned until it stopped reporting anything.
    const isBackdrop = /justify-center/.test(cls) && /\bsm:max-w-|\bmd:max-w-|\bmax-w-/.test(src.replace(cls, ""));
    if (isBackdrop) continue;

    unbounded.push(`${f} → "${cls.slice(0, 60)}…"`);
  }
}
ck(unbounded.length === 0,
  `every full-screen surface with reading content caps its width${unbounded.length ? ": " + unbounded.join(", ") : ""}`);

// The shared shell exists and does the job, so the next screen inherits it.
const PANEL = readFileSync("src/components/ui/ScreenPanel.tsx", "utf8");
ck(/md:max-w-/.test(PANEL), "the shared screen shell caps its width");
ck(/md:max-h-\[90dvh\]/.test(PANEL), "and its height, in dvh, since a phone's vh lies");
// THIS ASSERTION USED TO READ `md:rounded-`, and it was right until the
// design system was decided. The rule now is one radius and it is zero, so
// a 24px curve on a modal is no longer available to say "this is a panel
// and not a torn-off page". It does not need to be: the panel floats on a
// dimmed scrim and carries a shadow, and those two together are what
// separate it from the page behind. A corner was never doing that work, it
// was decorating work already done.
ck(/md:shadow-/.test(PANEL), "the panel is separated by its shadow, not by a corner");
ck(!/rounded-(sm|md|lg|xl|2xl|3xl)/.test(PANEL), "and it keeps the system's one radius, which is zero");
ck(/onClose/.test(PANEL) && /md:absolute md:inset-0/.test(PANEL),
  "and the dimmed ground closes it, which is the gesture a panel teaches");

// ── one scale, not seven ────────────────────────────────────────────────
// Measured across the design systems that publish a number: GOV.UK 1020,
// NHS 960, USWDS 1024, Atlassian 1296 wide and 864 for long-form reading,
// Scottish Government 1120. NOBODY FILLS THE SCREEN, and everybody lands
// between about 960 and 1300.
//
// This site had seven answers, and the worst of them was that the navbar
// and footer were WIDER than every page beneath them, so the wordmark and
// the content under it did not share a left edge on a laptop.
const RECIPES = readFileSync("src/lib/ui-recipes.ts", "utf8");
ck(/WIDTH = \{/.test(RECIPES), "the scale is written down, with its reasons");
ck(/page: "max-w-6xl"/.test(RECIPES), "a page is 1152, inside the range every system agrees on");
ck(/panel: "max-w-4xl"/.test(RECIPES), "a panel is 896, Atlassian's long-form width");
ck(/prose: "max-w-2xl"/.test(RECIPES), "prose is 672, which is about 66 characters");

// THE CHROME MATCHES THE PAGE. A header wider than its content is visible
// as a wordmark that does not line up with anything below it.
const NAV = readFileSync("src/components/Navbar.tsx", "utf8");
const FOOT = readFileSync("src/components/Footer.tsx", "utf8");
const PAGE_W = /max-w-6xl/;
ck(PAGE_W.test(NAV), "the navbar is the page's width");
ck(PAGE_W.test(FOOT), "and so is the footer");

// NO PAGE IS UNBOUNDED. /trips was the one surface with no width at all.
const TRIPS = readFileSync("src/app/trips/page.tsx", "utf8");
ck(/WIDTH\.page/.test(TRIPS), "the inbox is capped like everything else");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
