// A text area is the one control that is not control height.
//
// `--radius-control` is 9999px, a pill, and that is right for the 48px
// objects the system chose it for. A text area is 142px tall, MEASURED on
// /contact and on /report, and at that height a 9999px radius stops being a
// pill and becomes a lozenge whose curve eats the first character of the
// first line. Three live forms wore it: contact, the booking request and the
// tester report page.
//
// The system's rule is one radius per meaning. This is the one place where
// `control` quietly meant "a control of control height", so a text area
// takes the tile radius instead.
//
// Run: tsx src/lib/field-radius.test.mjs

import { FIELD, RADIUS, fieldClass } from "./ui-recipes.ts";

let fails = 0;
const ok = (cond, label) => {
  if (!cond) { console.error("  FAIL " + label); fails++; } else { console.log("  ok   " + label); }
};

console.log("\na text area is never a pill");
ok(!fieldClass({ area: true }).includes(RADIUS.control), "fieldClass({area}) drops the control radius");
ok(fieldClass({ area: true }).includes(RADIUS.card), "fieldClass({area}) takes the tile radius");
ok(!FIELD.textarea.includes(RADIUS.control), "FIELD.textarea drops the control radius");
ok(FIELD.textarea.includes(RADIUS.card), "FIELD.textarea takes the tile radius");

console.log("\nand a control still is one, because the pill was a decision");
ok(fieldClass({}).includes(RADIUS.control), "a single line field keeps the pill");
ok(FIELD.input.includes(RADIUS.control), "FIELD.input keeps the pill");

console.log("\nexactly one radius each, so Tailwind's order never decides");
for (const [name, cls] of [
  ["fieldClass({area})", fieldClass({ area: true })],
  ["fieldClass({})", fieldClass({})],
  ["FIELD.textarea", FIELD.textarea],
  ["FIELD.input", FIELD.input],
]) {
  const found = (cls.match(/rounded-[a-z-]+/g) ?? []);
  ok(found.length === 1, `${name} names one radius, not ${found.length} (${found.join(" ")})`);
}

console.log(fails ? `\n${fails} failed` : "\nall passed");
process.exit(fails ? 1 : 0);
