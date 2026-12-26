// A BAR THAT OFFERS "SIGN UP" HAS TO KNOW WHETHER YOU ALREADY DID.
//
// The founder created an account, came back to the home page, and the bar
// still read Log in · Sign up. He had been invited to create a second one.
//
// The cause is the shape of the mistake rather than the line of code. The
// shared Navbar has read auth since the day it was written. The front page
// was rebuilt with its own masthead, from scratch, deliberately sharing no
// component with the old chrome, and that masthead simply never asked. It
// rendered the signed-out pair to everybody, signed in or not. A second
// implementation of a thing does not inherit the first one's knowledge, and
// nothing was watching for that.
//
// So: anything that puts a Log in or Sign up affordance on the screen must
// read auth state. Three places do it today and all three have to keep
// doing it, and a fourth bar cannot ship without it.
//
// Run: npx tsx src/lib/signed-in-chrome.test.mjs

import { readFileSync, readdirSync } from "node:fs";

let fails = 0;
const ck = (ok, label) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${label}`); };
// Blocks too, not just line comments: a gate that trips on the comment
// explaining it teaches you to stop writing the comment.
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
    else if (/\.tsx$/.test(e.name)) out.push(path);
  }
  return out;
}

// THE AUTH PAGES THEMSELVES ARE EXEMPT, and only they. /auth/login carries a
// "Don't have an account? Sign up" line and /auth/signup the reverse. Those
// are the two pages whose whole job is signing in, not chrome offering it to
// somebody who may already be signed in.
const EXEMPT = (f) => f.startsWith("src/app/auth/");

const files = [...walk("src/app"), ...walk("src/components")].filter((f) => !EXEMPT(f));

console.log("\nevery surface that offers an account reads whether you have one");
let offered = 0;
for (const f of files) {
  const src = live(readFileSync(f, "utf8"));
  // A link to either auth route is the affordance. A redirect built from
  // `next=` is not: that is a page sending a signed-out visitor to sign in,
  // which is the correct behaviour and already knows the answer.
  const offersUi = /href=["'`]\/auth\/(login|signup)["'`]/.test(src)
    || /href=\{`\/auth\/(login|signup)/.test(src);
  if (!offersUi) continue;
  offered++;
  ck(/useAuth\(/.test(src),
    `${f} offers an account and reads useAuth to see whether you have one`);
}
// TWO, and that is the real number rather than a floor picked loosely.
// Everywhere else that mentions an auth route builds it with a `next=`
// parameter, which is a page sending a signed-out visitor to sign in and
// come back. That already knows the answer and is not an offer. If a third
// bar appears, this line fails and somebody has to look at it, which is the
// point: the bug was a second bar nobody compared to the first.
ck(offered === 2, `exactly the two bars offer an account (${offered})`);

// ── the two bars, named, because they are the pair that disagreed ─────────
console.log("\nthe two bars agree about a signed-in person");
for (const [f, label] of [
  ["src/components/Navbar.tsx", "the shared bar"],
  ["src/components/front/Masthead.tsx", "the front page's own bar"],
]) {
  const src = live(readFileSync(f, "utf8"));
  ck(/const \{ user, userProfile, loading \} = useAuth\(\)/.test(src),
    `${label} reads user, profile and loading`);
  // loading is not optional. Drawing the signed-out pair while Firebase is
  // still answering, then swapping it for a name, is the flicker that makes
  // a site feel like it does not know you.
  ck(/!loading && user \?/.test(src),
    `${label} waits for the answer before deciding`);
  ck(/\/account/.test(src), `${label} takes a signed-in person to their account`);
  ck(/\/bookings/.test(src), `${label} offers bookings`);

  /* YOUR OWN FACE, IN BOTH BARS.
     AuthContext resolves profileImage from the app's own field and from the
     Google account's photoURL. The account page rendered it and the Navbar
     rendered it; the FRONT page's masthead drew a generic person icon
     whatever was there, so the one surface you land on after signing in was
     the one that never showed you yourself. Reported 26 Dec.
     The Navbar had its own half of it: the photograph carried neither a
     radius nor a crop, so anything not already square came out stretched,
     in a bordered square, beside the circular fallback it replaces. */
  ck(/profileImage \?/.test(src), `${label} renders the photograph when there is one`);
  ck(/<User/.test(src), `${label} still falls back to the icon when there is not`);
  const avatar = src.replace(/\s+/g, " ").match(/profileImage \?[\s\S]{0,400}?\/>/);
  ck(!!avatar && /rounded-(full|control)/.test(avatar[0]), `${label} crops the photograph round`);
  ck(!!avatar && /object-cover/.test(avatar[0]), `${label} covers rather than stretches it`);
}

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
