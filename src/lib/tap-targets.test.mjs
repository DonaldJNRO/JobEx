/* THE ACCOUNT PAGE IS A PAGE OF PILLS, SO THE PILLS HAVE TO BE PRESSABLE.
   Measured on 25 Dec in a real browser at 393px: the currency and city
   pickers came back 30px tall, because they used PILL.size.md, which is a
   LABEL size. Seventeen of them are the whole page on a phone. Airbnb's
   login runs 40px controls, Grok's 48.
   This holds the floor by source, since the browser measurement is not
   something the suite can run. */
import { readFileSync } from "node:fs";

let fails = 0;
const ok = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); if (!cond) fails++; };
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
/* A comment quoting the thing a gate forbids has failed four of these tests
   already, so strip both comment forms before looking. */
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const recipes = code("./ui-recipes.ts");
ok("the pill recipe offers a tappable size", /lg:\s*"[^"]*h-11/.test(recipes));
ok("and the two small sizes are still there for labels",
  /sm:\s*"[^"]*text-caption/.test(recipes) && /md:\s*"[^"]*text-caption/.test(recipes));

const account = code("../app/account/page.tsx");
const pills = account.match(/pillClass\(\{[^}]*\}\)/g) ?? [];
ok("the account page has its four pickers", pills.length === 4);
ok("and every one of them asks for the tappable size",
  pills.length > 0 && pills.every((p) => p.includes('size: "lg"')));
ok("no picker is left on a label size",
  !pills.some((p) => /size: "(sm|md)"/.test(p)));
ok("the edit-profile button is a 44px square, not a 36px one",
  /h-11 w-11/.test(account) && !/p-2\.5 text-ink-muted/.test(account));

const studio = code("../components/ModelStudio.tsx");
ok("ModelStudio uses the size rather than bolting a height onto a label size",
  !/pillClass\([^)]*\)\s*,\s*"h-11/.test(studio));

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
