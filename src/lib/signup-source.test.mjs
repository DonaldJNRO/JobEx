/* THE WELCOME EMAIL A WEB SIGNUP GETS, DECIDED BY ONE FIELD WRITTEN HERE.
   onNewUserWelcome in sabie-v53-main/functions/welcomeEmails.js fires on
   every new users/{uid} doc and routes on its `source`. With no source it
   treats the account as a MOBILE signup and sends the traveller letter,
   whose button is the App Store on the stated grounds that somebody who
   signed up inside the app already has the app.
   This site writes that doc too, and wrote no source, so everybody who made
   an account at sabieapp.com was congratulated and then sent to the App
   Store by an email written on the assumption they already had it. On a
   laptop that button is a dead end. Found 26 Dec, fixed 31 Dec.
   The other half of the fix is in the other repo and needs a Functions
   deploy. This half is only correct if the value stays exactly "web". */
import { readFileSync } from "node:fs";

let fails = 0;
const ok = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); if (!cond) fails++; };
const src = readFileSync(new URL("../contexts/AuthContext.tsx", import.meta.url), "utf8");
/* A comment quoting the thing a gate forbids has failed these before. */
const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

ok("the user doc carries where the account was made", /source:\s*"web"/.test(code));

/* ONE PLACE WRITES THE DOC, and the comment above it says so. If a second
   setDoc on users/ appears, one of them will forget the field and that
   person silently gets the wrong letter, which is exactly how this bug
   existed unnoticed. */
const writes = (code.match(/setDoc\(/g) || []).length;
ok(`only one place writes it (${writes})`, writes === 1);

/* EXACTLY "web", NOT A PREFIX OF IT AND NOT LONGER. The function matches the
   operator sources with startsWith("web_studio") and only then checks for an
   exact "web", so a value like "web_app" would fall through to the traveller
   letter and a value like "web_studio_site" would be read as an OPERATOR and
   sent to the Studio dashboard. */
ok("the value is exact, not a web_ prefix", !/source:\s*"web[_-]/.test(code));
ok("and it is not a template or a variable", !/source:\s*[`{]/.test(code));

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
