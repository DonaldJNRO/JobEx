/* A COLUMN BESIDE THE RAIL IS NOT CENTRED ON THE WINDOW.
   The rail is fixed at 224px and AppShell clears it with md:pl-56, so
   mx-auto centres a column in what is LEFT of the window: its middle lands
   112px right of the window's middle. Measured at 1440 on 25 Dec, the
   account page's 672px column sat at 384..1056 in a 1440 window, which
   leaves 384 on the left and 384 on the right of the CONTENT BOX and 224
   more on the left of the window.
   .column-centred takes half the rail back off the left margin. It reads
   the column width from the Tailwind class that sets it, so the two cannot
   drift, and that is the thing this file actually guards. */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

let fails = 0;
const ok = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); if (!cond) fails++; };
const walk = (d) => readdirSync(d).flatMap((n) => {
  const f = join(d, n);
  return statSync(f).isDirectory() ? walk(f) : /\.tsx$/.test(n) ? [f] : [];
});
const files = ["src/app", "src/components"].flatMap(walk);
const css = readFileSync("src/app/globals.css", "utf8");

ok("the utility is defined", /\.column-centred\s*\{/.test(css));
ok("it takes half the rail off the left margin, not a guessed number",
  /margin-left:\s*max\(0px,\s*calc\(50% - var\(--column\) \/ 2 - 7rem\)\)/.test(css));
ok("and floors at 0 so it can never slide under the rail",
  /max\(0px,/.test(css));
ok("it only applies where the rail exists", /@media \(min-width: 768px\)[\s\S]{0,400}\.column-centred \{/.test(css));

/* THE TABLET DECISION, HELD IN PLACE.
   At 768 and 1024 the column cannot reach the window's middle, because it
   is already at or under its maximum and the only way to centre it is to
   make it narrower. Asked directly, the founder chose the full-width
   column over a centred pinched one. So this centres with margin ALONE:
   the moment the rule grows a width, a max-width or a padding, it has
   started paying for centring with column width, which is the thing that
   was decided against. */
const rules = [...css.matchAll(/\.column-centred[^{]*\{([^}]*)\}/g)].map((m) => m[1]);
ok("the utility has rules to inspect", rules.length >= 2);
ok("it never buys centring with column width",
  !rules.some((r) => /(^|;|\s)(max-)?width\s*:/.test(r)));
ok("and never with padding either",
  !rules.some((r) => /(^|;|\s)padding(-inline|-left|-right)?\s*:/.test(r)));

/* THE DRIFT THIS EXISTS TO CATCH: a page changes max-w-2xl to max-w-3xl and
   the shift stays sized for the old column, so the page is off-centre again
   with nothing visibly wrong in the markup. */
const widths = [...css.matchAll(/\.column-centred\.(max-w-\dxl)\s*\{\s*--column:\s*(\d+)rem/g)]
  .map((m) => m[1]);
ok("every width the utility knows about declares a column", widths.length >= 3);

const users = [];
for (const f of files) {
  for (const m of readFileSync(f, "utf8").matchAll(/column-centred\s+(max-w-[\w[\]-]+)/g)) {
    users.push({ f, w: m[1] });
  }
}
ok("the four narrow columns beside the rail use it", users.length === 5);
ok("and every one of them uses a width the utility declares",
  users.every((u) => widths.includes(u.w)));
const bad = users.filter((u) => !widths.includes(u.w));
if (bad.length) console.log("    offenders: " + bad.map((u) => `${u.f} ${u.w}`).join(", "));

/* mx-auto beside the rail is the bug itself, so no page that wears the
   utility may also carry it: the two set the same margins and the loser
   depends on source order in the generated sheet. */
ok("no page wears both the utility and mx-auto on one element",
  !files.some((f) => /(mx-auto\s+column-centred|column-centred\s+mx-auto)/.test(readFileSync(f, "utf8"))));

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
