// TWO SURFACES, ONE KEY, TWO MEANINGS.
//
// The front page learned to open on Lagos and remember the choice, storing
// "everywhere" as the sentinel `__all__` rather than by clearing the key.
// That part was deliberate: a missing key cannot tell "has not chosen" apart
// from "chose everything", and on the front page a missing key means Lagos.
//
// The account page had been writing the same key for longer and did the
// opposite, removeItem for Everywhere. So somebody choosing Everywhere in
// their account went back to the home page and was put in Lagos, with the
// account page still showing Everywhere selected. Both halves read correct on
// their own, which is why nothing caught it.
//
// Both now go through lib/city-choice.ts and neither spells the key.
//
// Run: npx tsx src/lib/city-choice.test.mjs

import { readFileSync } from "node:fs";
import { CITY_KEY, EVERYWHERE, readCity, writeCity } from "./city-choice.ts";

let fails = 0;
const ok = (c, label) => { if (!c) { console.error("  FAIL " + label); fails++; } else { console.log("  ok   " + label); } };
const live = (p) => readFileSync(p, "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .split("\n").filter((l) => !l.trimStart().startsWith("//")).join("\n");

console.log("\nthree states, and the third is the one that was lost");
// A fake localStorage, because node has none.
const store = new Map();
globalThis.window = { localStorage: {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, v),
} };

ok(readCity() === undefined, "nothing stored reads as undefined, which means has not chosen");
writeCity("lagos");
ok(readCity() === "lagos", "a city reads back as itself");
writeCity(null);
ok(readCity() === null, "everywhere reads back as null, which means chose everything");
ok(store.get(CITY_KEY) === EVERYWHERE, "and is STORED, not cleared, or it becomes has-not-chosen");

console.log("\nand a private window does not take a page down with it");
globalThis.window = { localStorage: { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } } };
ok(readCity() === undefined, "a throwing read is has-not-chosen");
let threw = false;
try { writeCity("lagos"); } catch { threw = true; }
ok(!threw, "and a throwing write is swallowed");

console.log("\nboth surfaces go through the module, and neither spells the key");
for (const [f, what] of [
  ["src/components/front/Front.tsx", "the front page"],
  ["src/app/account/page.tsx", "the account page"],
]) {
  const src = live(f);
  ok(/from "@\/lib\/city-choice"/.test(src), `${what} imports it`);
  ok(/readCity\(/.test(src) && /writeCity\(/.test(src), `${what} reads and writes through it`);
  // The literal is the bug: a second copy of "sabie.city" is a second
  // opinion about what an absent value means.
  ok(!/"sabie\.city"/.test(src), `${what} does not spell the key itself`);
  ok(!/removeItem/.test(src), `${what} never clears it, which is what broke this`);
}

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
