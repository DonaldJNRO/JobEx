/* THE FLOATING BAR NEEDS SOMETHING TO FLOAT ON.
   The front page's masthead has no background of its own at the top of the
   page: a white wordmark and cream-coloured links, which only read against
   the hero photograph. Reported 25 Dec with two photographs from a phone.
   Pull the page down past the top and iOS rubber-bands the hero away,
   exposing the cream page behind a bar still in its floating state. The
   wordmark becomes a ghost outline, Log in disappears into the cream
   entirely, and the gold Sign up pill survives, which is why it reads as
   the logo alone being broken. Safari's app banner does the same by pushing
   the hero down while the bar stays pinned to the viewport.
   It used to decide from window.scrollY and infer the rest. Now it measures
   the photograph. Proved in a browser: hero pushed down 110px, bar went
   solid cream and the wordmark went dark. */
import { readFileSync } from "node:fs";

let fails = 0;
const ok = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); if (!cond) fails++; };
/* Comments quoting the thing a gate forbids have failed these four times
   already, so strip both forms before looking. */
const code = (p) => readFileSync(new URL(p, import.meta.url), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const opening = code("../components/front/Opening.tsx");
const mast = code("../components/front/Masthead.tsx");

ok("the hero photograph is marked", /data-hero-photo/.test(opening));
ok("and it is on the photograph, not on the section",
  /<Image[^>]*data-hero-photo/.test(opening.replace(/\s+/g, " ")));

ok("the masthead looks the photograph up", /querySelector\("\[data-hero-photo\]"\)/.test(mast));
ok("and measures it rather than assuming", /getBoundingClientRect/.test(mast));
/* THE REGRESSION THIS EXISTS TO CATCH: going back to deciding from the
   scroll position alone. That is what produced the ghost. */
ok("it no longer decides from the scroll position alone",
  !/setSolid\(window\.scrollY[^)]*\)/.test(mast));
ok("but it still takes its ground as soon as the page moves",
  /scrollY <= 8/.test(mast));
ok("the bar's own height is a named constant, not a literal in the test",
  /BAR_H\s*=\s*\d+/.test(mast) && /r\.bottom > BAR_H/.test(mast));
/* No photograph on screen means no floating. If the image fails to load,
   a floating bar would be white on cream with nothing to fall back to. */
ok("no photograph means no floating", /!!r &&/.test(mast));

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
