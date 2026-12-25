// THE WORDMARK ALREADY CONTAINS THE BEE.
//
// House rule, and the one with no gate behind it until now: the bee lives in
// the bowl of the b in the Sabię lockup, so a page shows the wordmark OR the
// standalone mark, never both. The studio app's own notes say the rule "could
// not be broken by accident because no image existed", then "the day a real
// wordmark image or a bee glyph arrives, this becomes a live risk", and that
// there is no gate for it unlike the type scale.
//
// It was broken here. /auth/login and /auth/signup each drew
// public/images/logo-sabie.jpg, the standalone bee on charcoal, at 48px in
// the middle of the page, with the wordmark in the Navbar directly above it.
// Both marks, one screen, on the two pages where somebody meets the brand for
// the first time. Found from a photograph of the login page, not from the
// code.
//
// So the rule gets a gate. It is written the strict way on purpose: the
// standalone mark may not appear in a page or a component AT ALL, because the
// Navbar renders on every route except the front page, and the front page's
// own Masthead carries the wordmark too. There is nowhere left that the mark
// could sit without the wordmark being somewhere above it.
//
// Run: npx tsx src/lib/brand-marks.test.mjs

import { readFileSync, readdirSync } from "node:fs";

let fails = 0;
const ck = (ok, label) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${label}`); };
// STRIP THE COMMENTS PROPERLY, blocks included.
//
// Every other source-reading test in this repo filters out lines that START
// with // or * or /*, which leaves the middle of a JSX {/* ... */} block
// behind, because those lines begin with ordinary prose. That has now caused
// three false failures in one day: a comment saying "rounded-2xl", one saying
// what the old time input was, and the comment immediately below explaining
// which file this very rule is about. A gate that fails on its own
// explanation teaches you to stop writing explanations.
//
// So: remove /* ... */ spans first, across lines, then the // lines.
const live = (s) => s
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .split("\n")
  .filter((l) => !l.trimStart().startsWith("//"))
  .join("\n");

function walk(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const path = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(path));
    else if (/\.tsx?$/.test(e.name)) out.push(path);
  }
  return out;
}

const files = [...walk("src/app"), ...walk("src/components")];
ck(files.length > 40, `swept ${files.length} pages and components`);

// ── 1. the standalone mark appears nowhere ─────────────────────────────────
//
// logo-sabie.jpg is the bee alone on charcoal. Nothing may draw it. If a page
// genuinely needs a mark rather than words, it needs the wordmark, which is
// what Navbar, Footer, Masthead and the sources page already use.
console.log("\nthe standalone bee mark is drawn by nothing");
for (const f of files) {
  const src = live(readFileSync(f, "utf8"));
  ck(!src.includes("logo-sabie"),
    `${f} does not draw the bee on its own, because the wordmark is already above it`);
}

// ── 2. and the app icon is now drawn by nothing either ────────────────────
//
// sabie-app-icon.png is the same bee. AppStrip drew it beside the words "Get
// the app", which was a defensible exemption: a picture OF the iOS app, the
// way an App Store badge is, rather than the brand mark placed beside the
// brand wordmark. AppStrip was part of the feed the front page replaced and
// has been deleted, so the exemption has no user and the rule now holds
// without one.
//
// Zero rather than one, deliberately. If a surface needs to show the app
// icon again the case has to be made here first, which is the same bargain
// the exemption was under when it existed.
console.log("\nand the app icon is drawn by nothing either");
const appIconUsers = files.filter((f) => live(readFileSync(f, "utf8")).includes("sabie-app-icon"));
ck(appIconUsers.length === 0,
  `nothing draws the standalone app icon (${appIconUsers.join(", ") || "none"})`);

// ── 3. the auth pages, named, because they are where it broke ──────────────
console.log("\nthe two pages it was broken on");
for (const f of ["src/app/auth/login/page.tsx", "src/app/auth/signup/page.tsx"]) {
  const src = live(readFileSync(f, "utf8"));
  ck(!/<Image/.test(src), `${f} draws no mark of its own; the bar above it carries the wordmark`);
  // And while we are here: the card they sit in is on the shared radius and
  // the shared ground, not a square white panel on a cream page.
  ck(/rounded-tile border border-line bg-surface/.test(src),
    `${f} puts its form on cream with one hairline, not a white panel`);
  ck(!/bg-card border border-line p-8 shadow-sm/.test(src),
    `${f} has no white drop-shadowed panel left`);
  ck(/rounded-control bg-card/.test(src),
    `${f} gives the Google button the same pill as every other control`);
}

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
