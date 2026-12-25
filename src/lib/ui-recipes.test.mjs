// THE AFFORDANCE RULES, asserted on the real recipes.
//
// The founder's complaint was "the Book is same colour, doesn't show any
// different colours". The cause was two-fold: the action colour was the text
// colour (theme-contrast.test.mjs guards that now), and the control itself
// was a twelve-pixel WORD with no fill, no border and no padding sitting next
// to a price in the same colour.
//
// A colour guard alone would not have caught the second half. These are the
// rules about shape: no affordance is distinguished by the colour of its text
// alone, exactly one variant carries the action's fill, every size is a real
// touch target, and there is one radius and one focus treatment.
//
// Imported as DATA from ui-recipes.ts, which is why that file exists apart
// from the components: a .tsx cannot be imported here, so every check would
// otherwise be a grep for a spelling, and this repo has been burned five
// times by exactly that.
//
// Run: tsx src/lib/ui-recipes.test.mjs

import { readFileSync } from "node:fs";
import { BUTTON, PILL, FIELD, ROW, CARD, CONTAINER, FOCUS, RADIUS, cx } from "./ui-recipes.ts";
import { contrast, AA_BODY, AA_LARGE } from "./contrast.ts";
import { readThemeTokens, ROLES } from "./theme.ts";

let fails = 0;
const ok = (cond, label) => {
  if (!cond) { console.error("  FAIL " + label); fails++; } else { console.log("  ok   " + label); }
};

const T = readThemeTokens(readFileSync("src/app/globals.css", "utf8"));
const n = (x) => Math.round(x * 100) / 100;

// Resolve the colour a class names, so a recipe is judged against the LIVE
// token file rather than against a hex copied into this test.
const tokenOf = (cls, prefix) => {
  const m = cls.match(new RegExp(`(?:^|\\s)${prefix}-([a-z0-9-]+)`));
  return m ? m[1] : null;
};
const hexOfClass = (cls, prefix) => {
  const t = tokenOf(cls, prefix);
  return t && T[t] ? T[t] : null;
};

console.log("\nthe recipes are there to be checked");
ok(Object.keys(BUTTON.variant).length >= 3, `${Object.keys(BUTTON.variant).length} button variants parsed`);
ok("primary" in BUTTON.variant, "there is a primary variant (if this fails, nothing below is checked)");
ok(Object.keys(T).length > 25, "and the theme parsed");

// ------------------------------------------------------- the founder's bug
console.log("\nno affordance is distinguished by its text colour alone");
// THIS IS THE ONE. A twelve-pixel charcoal word is not a button, whatever
// colour it is. Every variant must declare a background or a border.
// THREE WAYS TO BE AN AFFORDANCE: a fill, a border, or an underline. Colour
// is not one of them. A control distinguished from the sentence beside it
// only by the colour of its own text is the twelve-pixel "Book" this whole
// day started with, and no palette repair rescues it.
for (const [name, cls] of Object.entries(BUTTON.variant)) {
  const hasFill = /(?:^|\s)bg-(?!transparent)/.test(cls);
  const hasEdge = /(?:^|\s)border(?:\s|-)/.test(cls) && !/border-transparent/.test(cls);
  const hasRule = /(?:^|\s)underline(?:\s|$)/.test(cls);
  ok(hasFill || hasEdge || hasRule, `${name} is a fill, a border or an underline, not a text colour`);
}

console.log("\nexactly one variant carries the action fill");
// One gold control on screen at a time, mechanically rather than by comment.
const golden = Object.entries(BUTTON.variant).filter(([, c]) => /(?:^|\s)bg-action(?:\s|$)/.test(c));
ok(golden.length === 1, `${golden.length} variant(s) use bg-action, expected exactly 1 (${golden.map((g) => g[0]).join(", ")})`);
ok(golden[0]?.[0] === "primary", "and it is the one called primary");

console.log("\nand a pill never takes it, so nothing competes with the button");
for (const [name, cls] of Object.entries(PILL.tone)) {
  ok(!/(?:^|\s)bg-action(?:\s|$)/.test(cls), `the ${name} pill is not the action's gold`);
}

console.log("\nevery variant's label is readable on its own fill");
for (const [name, cls] of Object.entries(BUTTON.variant)) {
  const bg = hexOfClass(cls, "bg");
  const fg = hexOfClass(cls, "text") || (/text-white/.test(cls) ? "#FFFFFF" : null);
  if (!bg || !fg) { ok(true, `${name} has no opaque pair to measure`); continue; }
  const r = contrast(bg, fg);
  ok(r >= AA_BODY, `${name}: label on fill is ${n(r)}:1, needs ${AA_BODY}`);
  // And distinct from the body text, which is the whole point.
  const vsBody = contrast(bg, T[ROLES.text.body]);
  ok(vsBody >= AA_LARGE, `${name}: its fill is ${n(vsBody)}:1 against body text`);
}

// ------------------------------------------------------------------ shape
console.log("\nsizes are touch targets");
const px = (cls) => {
  const h = cls.match(/h-(\d+)/);
  if (h) return Number(h[1]) * 4;
  const min = cls.match(/min-h-\[(\d+)px\]/);
  return min ? Number(min[1]) : null;
};
for (const [name, cls] of Object.entries(BUTTON.size)) {
  const h = px(cls);
  ok(h !== null, `${name} declares a height`);
  if (name !== "sm") ok(h >= 44, `${name} is ${h}px, needs 44 for a page action`);
}
ok(px(BUTTON.size.sm) >= 36, `sm is ${px(BUTTON.size.sm)}px, allowed inside a row only`);

console.log("\ntwo radii: one for things you press, one for things with content in");
// THIS SECTION HAS BEEN WRONG IN BOTH DIRECTIONS NOW, which is worth
// recording. It first asserted three radii for three objects, then zero for
// everything, and the zero came from Aman, a site that was never part of the
// brief. Measured at 1440 in a real browser, Airbnb rounds at 20px 128 times
// with its photographs at 20px, and a pill is the commonest shape on
// Revolut's entire page. Two radii, named by role.
//
// The original note, which is still the reason the map exists at all:
// Nineteen button treatments existed partly because a pill and a button were
// the same shape, rounded-full on seven and rounded-xl on nine, so the fix
// then was to give the three kinds of object three distinct radii and hold
// them apart. The design system replaced that: there is ONE radius and it is
// zero, so a control, a pill and a card are told apart by what they are made
// of, a fill, a tone, a photograph, rather than by how their corners are cut.
// The map survives empty so every call site still names which kind of object
// it is building. See design-system.test.mjs, which fails on the first corner
// that comes back anywhere in the markup.
const radii = new Set(Object.values(BUTTON.variant).concat([BUTTON.base]).flatMap((c) => c.match(/rounded-[a-z0-9-]+/g) || []));
ok(radii.size === 1, radii.size === 1 ? `one shape for a button: ${[...radii][0]}` : `buttons carry ${radii.size} shapes`);
ok(RADIUS.control === "rounded-control" && RADIUS.pill === "rounded-control",
  "a button and a pill are the same shape, because both are things you press");
ok(RADIUS.card === "rounded-tile",
  "and a card is the other one, because it has content inside it rather than a label on it");

console.log("\none focus treatment, shared by every primitive");
for (const [name, cls] of Object.entries({ button: BUTTON.base, input: FIELD.input, textarea: FIELD.textarea, row: ROW.interactive })) {
  ok(cls.includes(FOCUS), `${name} uses the shared focus recipe`);
}
ok(/focus-visible/.test(FOCUS) && !/(?:^|\s)focus:/.test(FOCUS), "it is focus-visible, so a mouse click leaves no ring behind");
ok(/ring-offset/.test(FOCUS), "with an offset, or the ring vanishes into a filled button");

console.log("\ndisabled is not optional");
// Thirteen of twenty-one buttons had no disabled treatment, so a submitting
// form looked identical to a ready one.
ok(/disabled:/.test(BUTTON.base), "every button inherits a disabled treatment");
const disBg = BUTTON.base.match(/disabled:bg-([a-z0-9-]+)/)?.[1];
const disFg = BUTTON.base.match(/disabled:text-([a-z0-9-]+)/)?.[1];
if (disBg && disFg && T[disBg] && T[disFg]) {
  const r = contrast(T[disBg], T[disFg]);
  ok(r >= AA_LARGE, `a disabled label is still legible at ${n(r)}:1`);
}

console.log("\nthe spacing token finally has a consumer");
// --spacing-gutter existed unused while the padding it exists for was
// written as px-4 forty-nine times.
ok(/px-gutter/.test(CONTAINER.base), "Container uses px-gutter");

console.log("\nand one separation mechanic for rows");
ok(/divide-y/.test(ROW.group), "rows separate with divide-y, not four different ways");

console.log("\nand a card has one definition, not twenty-five");
// There were 25 hand-rolled cards across 10 files in 7 radius and shadow
// variants and 11 paddings, for one idea. A <Card> is right where a card is
// its own box; half of these are a <section>, an <li> or a wrapper that
// already carries layout, and turning those into components means
// rewriting JSX trees for no behaviour change, which is how a migration
// breaks a page. The string form fixes the thing that actually mattered.
import { readdirSync as rd, statSync as st } from "node:fs";
import { join as jn } from "node:path";
const tsxFiles = (dir) => rd(dir).flatMap((n) => {
  const f = jn(dir, n);
  return st(f).isDirectory() ? tsxFiles(f) : /\.tsx$/.test(n) ? [f] : [];
});
const all = ["src/app", "src/components"].flatMap(tsxFiles).filter((f) => !f.includes("/ui/"));
const RECIPE_SRC = readFileSync("src/lib/ui-recipes.ts", "utf8");
const FIELD_CALLS = all.reduce((n, f) => n + (readFileSync(f, "utf8").match(/fieldClass\(/g) || []).length, 0);
let rogue = [];
for (const f of all) {
  const src = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  for (const m of src.matchAll(/rounded-2xl border border-line bg-card/g)) {
    rogue.push(f.replace("src/", ""));
  }
}
ok(all.length > 20, `swept ${all.length} components outside the primitives`);
ok(rogue.length === 0, rogue.length ? `${rogue[0]} still spells a card by hand` : "every card goes through cardClass");

console.log("\nand a field has one definition, not fourteen");
// 14 treatments for one control: rounded-2xl nine times, rounded-xl eleven,
// rounded-lg four; bg-card ten and bg-surface fourteen. And a focus ring on
// fourteen of twenty-four, ABSENT ON TEN, so a keyboard user could not see
// where they were in half the forms on this site.
ok(/export function fieldClass/.test(RECIPE_SRC), "there is one");
ok(FIELD_CALLS >= 14, `${FIELD_CALLS} inputs go through it`);
ok(/FOCUS,/.test(RECIPE_SRC.slice(RECIPE_SRC.indexOf("export function fieldClass"))),
  "and every one of them gets the focus ring, which ten never had");

let rogueField = [];
for (const f of all) {
  const src = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  if (/focus:ring-primary\/30/.test(src)) rogueField.push(f.replace("src/", ""));
}
ok(rogueField.length === 0, rogueField.length ? `${rogueField[0]} still spells its own focus ring` : "and none spells its own");

console.log("\nand a pill has one definition, not sixteen");
// 16 badge treatments across 8 padding recipes, 4 type sizes and 2 radii,
// for three jobs that were never told apart: a STATEMENT (a status, a
// photo count, "Open now"), a CHOICE (a filter, a currency, a city) and a
// COUNT (unread).
ok(/export function pillClass/.test(RECIPE_SRC), "there is one");
const pillCalls = all.reduce((n, f) => n + (readFileSync(f, "utf8").match(/pillClass\(|COUNT_BADGE/g) || []).length, 0);
ok(pillCalls >= 8, `${pillCalls} badges go through it`);

// THE CHOICE IS THE ONE THAT MATTERS. A chosen filter is charcoal and an
// action is gold; keeping those apart is what stops a page having four
// gold things on it.
ok(/chosen \? "selected" : "neutral"/.test(RECIPE_SRC), "a chosen pill takes the selection colour, not the action's");
// THE FILL, NOT THE WASH. bg-action-wash is the deliberate gold CHIP, the
// one that is not pressable, and my first version of this matched it
// because /bg-action/ matches bg-action-wash too. What must never appear
// on a pill is the action's FILL, which is what a button wears.
const PILL_BLOCK = RECIPE_SRC.slice(RECIPE_SRC.indexOf("export const PILL"));
const PILL_TONES = PILL_BLOCK.slice(0, PILL_BLOCK.indexOf("} as const"));
ok(/bg-action-wash/.test(PILL_TONES), "the non-pressable gold chip is a tone");
ok(!/bg-action(?![\w-])/.test(PILL_TONES), "and no pill tone is ever the action's FILL, which is a button's");

let roguePill = [];
for (const f of all) {
  const src = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  if (/\? "bg-primary text-white"\s*\n?\s*: "bg-surface-sunken/.test(src)) roguePill.push(f.replace("src/", ""));
}
ok(roguePill.length === 0, roguePill.length ? `${roguePill[0]} still spells a chosen pill by hand` : "and none spells its own");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
