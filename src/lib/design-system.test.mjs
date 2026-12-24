// THE SYSTEM, ENFORCED.
//
// This replaces premium-type.test.mjs, which guarded the results of four
// rounds of tuning. The tuning is gone; what is guarded now is the decision
// itself, so a component cannot quietly reopen it.
//
// WHAT WAS DECIDED, AND AGAINST WHAT. Four sites were measured in a real
// browser at 1440x900 with one script, reading the computed style of every
// element that renders its own text:
//
//              ratio  sizes  faces  colours  600s  700s  radii
//   Revolut      5.5      8      3        6    11     4      6
//   Grok         1.8      4      2        4     0     0      8
//   SpaceX       0.8      2      1        2     0    29      1
//   Aman         2.2      7      3        4     0     0      0
//
// Sabie before: eight sizes in no roles, 403 uses, of which text-small was
// 164 against text-body's 33 (THE SITE WAS SET IN 14px); 157 radii across
// ELEVEN shapes; 134 of 249 weighted elements at 600 or above; seven text
// colours, two of them the same hex under two names.
//
// Run: tsx src/lib/design-system.test.mjs

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

let fails = 0;
const ok = (c, l) => { if (!c) { console.error("  FAIL " + l); fails++; } else console.log("  ok   " + l); };

const css = readFileSync("src/app/globals.css", "utf8");
const walk = (d) => readdirSync(d).flatMap((n) => {
  const f = join(d, n);
  return statSync(f).isDirectory() ? walk(f) : /\.tsx$/.test(n) ? [f] : [];
});
const files = ["src/app", "src/components"].flatMap(walk);
// This repo argues with itself in comments, quoting the class names it is
// arguing about, so a scan for a class has to drop them or it finds its own
// reasoning. Line comments are matched only where one opens a line, so a
// `https://` inside an attribute survives.
const code = (f) => readFileSync(f, "utf8")
  .replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^[ \t]*\/\/[^\n]*/gm, "");
const all = files.map(code).join("\n");

console.log("\nfive sizes, in five roles");
const rung = (n) => {
  const m = css.match(new RegExp(`--text-${n}:\\s*([\\d.]+)rem`));
  return m ? parseFloat(m[1]) * 16 : null;
};
const SCALE = { hero: 56, title: 32, head: 20, body: 16, caption: 12 };
for (const [n, px] of Object.entries(SCALE)) ok(rung(n) === px, `${n} is ${px}px`);
const defined = (css.match(/--text-[a-z]+:/g) || []).length;
ok(defined === 5, `five rungs defined, not ${defined}`);
// The three the site used to reach for when it could not decide, and a
// fourth that was reached for once. monument was 88px, Revolut's figure, and
// it was too big the first time it was looked at on a real screen: three of
// the four sites measured sit near 2 to 1 against their body, and the scale
// was built toward the single outlier. The statement shares the page-title
// pair now and is told apart by its measure and its leading.
for (const dead of ["display", "heading", "small", "monument"]) {
  ok(rung(dead) === null, `--text-${dead} is gone`);
  ok(!new RegExp(`(?<![\\w-])(?:sm:)?text-${dead}(?![\\w-])`).test(all), `and nothing asks for text-${dead}`);
}

console.log("\nand a display size is a ROLE, never a size on its own");
// t-figure is the seventh, and it was found the same way, by looking: after
// the sweep the listing page's price was a section head, so ₦32,000 rendered
// in Fraunces and the naira sign's two crossbars read as a line THROUGH the
// number. A struck-out price is the one thing a booking page must never show
// by accident. Money is the text face, always, with tabular numerals.
//
// t-lead is the sixth: the sentence under a page title. It was found by this
// gate, not designed in: about, why, how-it-works, blog and sources were all
// setting a standfirst with the section-head SIZE, which put a paragraph in
// the display face and left a <p> claiming to be a heading.
// The bug that proved this was needed: the display face was bound to the
// TAG, `h1, h2`, so a statement written in a <p> came out in the text face
// at 88px and nothing was wrong with the CSS. A role is not a tag.
for (const r of ["t-statement", "t-title", "t-head", "t-lead", "t-figure"]) {
  ok(new RegExp(`\\.${r}[\\s,{]`).test(css), `.${r} is defined`);
  ok(new RegExp(`(?<![\\w-])${r}(?![\\w-])`).test(all), `and is used`);
}
ok(/\.t-statement,\s*\n\s*\.t-title,\s*\n\s*\.t-head\s*\{[^}]*font-family:\s*var\(--font-display\)/.test(css),
  "all three carry the display face themselves, not by tag");
ok(/\.t-statement,\s*\n\s*\.t-title,\s*\n\s*\.t-head\s*\{[^}]*font-weight:\s*500/.test(css),
  "and the weight, and the tracking, so a page cannot assemble half a role");
// A page that writes the size by hand has re-opened the decision.
const raw = [];
for (const f of files) {
  if (/globals\.css|system\/page/.test(f)) continue;
  for (const m of code(f).matchAll(/(?<![\w-])(?:sm:|md:|lg:)?text-(hero|title|head)(?![\w-])/g)) {
    raw.push(`${f.replace("src/", "")}: ${m[0]}`);
  }
}
ok(raw.length === 0, raw.length ? `${raw[0]} sets a display size by hand` : "no page sets a display size by hand");

console.log("\ntwo weights");
// 134 of 249 weighted elements were 600 or heavier. Grok and Aman: zero.
const heavy = (all.match(/(?<![\w-])font-(semibold|bold|extrabold|black)(?![\w-])/g) || []);
ok(heavy.length === 0, heavy.length ? `${heavy.length} elements still above 500 (${heavy[0]})` : "400 and 500, and nothing else");

console.log("\ntwo radii and a circle, measured off the three sites in the brief");
// THIS ASSERTED ZERO AND THAT WAS WRONG. The figure came from Aman, which
// does measure 0px and was never one of the three. Measured at 1440 in a
// real browser: Airbnb 20px 128 times with its PHOTOGRAPHS at 20px, Revolut
// pill 48 times with its photographs at 22.5px, SpaceX 2px ten times and no
// photo cards at all. Two of the three round their photographs.
ok(/--radius-tile:\s*1\.25rem/.test(css), "tile is 20px, Airbnb's figure");
ok(/--radius-control:\s*9999px/.test(css), "and a control is a pill, which is Revolut's commonest shape");
ok(/--radius-device:\s*2\.25rem/.test(css), "and a device is 36px, because it is depicting a phone");
// The gate used to scan for Tailwind's own names and would not have noticed
// a brand new one, which is exactly what rounded-tile is. Allow the two
// roles and the circle; anything else is somebody choosing a number again.
const ALLOWED = new Set(["rounded-tile", "rounded-control", "rounded-device", "rounded-full"]);
const adhoc = [];
for (const f of files) {
  for (const cls of code(f).matchAll(/className=\{?[`"]([^`"]*)[`"]/g)) {
    for (const m of cls[1].matchAll(/(?<![\w-])rounded(?:-[\w[\]./%-]+)?(?![\w-])/g)) {
      if (!ALLOWED.has(m[0])) adhoc.push(`${f.replace("src/", "")}: ${m[0]}`);
    }
  }
}
ok(adhoc.length === 0, adhoc.length ? `${adhoc.length} ad-hoc radii, e.g. ${adhoc[0]}` : "and nothing picks its own corner");

console.log("\nand the chrome is told apart by ink, not by size");
// There is no 14px any more, so a nav label and a sentence are both 16 and
// the difference is carried by colour. This REPLACES an assertion that the
// rail sat "a step below the content", which only made sense while a middle
// rung existed to sit on.
const shell = code("src/components/AppShell.tsx");
ok(/text-ink-faint/.test(shell) && /text-ink(?![\w-])/.test(shell),
  "the rail separates its current page from the rest by ink");
ok(!/bg-card/.test(shell), "and sits on the page's own ground, not a white panel");

console.log("\ntwo inks on cream, and no third one hiding behind a sensible name");
// THE GATE DID NOT CHECK COLOUR, and that is how this was missed. The home
// page, the listing page and the city sheet all looked right while 50
// elements rendered in #6b6b70, a grey-PURPLE left over from before the
// brand moved off purple. It survived because --color-text-muted was still
// declared, so Tailwind kept generating text-text-muted and the name reads
// as perfectly sensible. A dead token is a utility the build goes on
// offering, and somebody takes it.
const DEAD = ["text-primary", "text-muted", "neutral-light", "neutral-dark",
              "card-light", "card-dark", "border-light", "border-dark"];
for (const t of DEAD) {
  ok(!new RegExp(`--color-${t}\\s*:`).test(css), `--color-${t} is gone from the theme`);
}
const stray = [];
for (const f of files) {
  for (const m of code(f).matchAll(/(?<![\w-])(?:text|bg|border)-(?:text-(?:primary|muted)|neutral-(?:light|dark)|card-(?:light|dark)|border-(?:light|dark))(?![\w-])/g)) {
    stray.push(`${f.replace("src/", "")}: ${m[0]}`);
  }
}
ok(stray.length === 0, stray.length ? `${stray.length} still on a retired colour, e.g. ${stray[0]}` : "and nothing asks for one");
// The two that are real.
ok(/--color-ink:\s*#2C2C2A/i.test(css), "the ink is the brand's charcoal");
ok(/--color-ink-muted:\s*#5F5E5A/i.test(css), "and the fact beside it is the brand's stone");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
