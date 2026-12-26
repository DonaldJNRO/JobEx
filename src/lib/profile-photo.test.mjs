/* SETTING YOUR OWN PICTURE, which this site could not do until 26 Dec.
   It could READ a profile photograph from the day it shipped. Signing in
   with Google carried a photoURL across, so those accounts had a face by
   accident, and anyone who signed up with an email address had a coloured
   circle with a letter in it and nowhere to go.
   The write mirrors contexts/ProfileContext.js in sabie-v53-main field for
   field. That is what this file mostly guards: a second convention would put
   a photograph set here and one set on the phone in two different places. */
import { readFileSync } from "node:fs";
import { photoProblem, storagePathFor, bustCache, MAX_BYTES, ACCEPT } from "./profile-photo.ts";

let fails = 0;
const ok = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); if (!cond) fails++; };
const jpeg = (size) => ({ type: "image/jpeg", size });

console.log("what it refuses, and in words you can act on");
ok("a real photograph passes", photoProblem(jpeg(2_000_000)) === null);
ok("nothing chosen is caught", !!photoProblem(null));
ok("a PDF is refused", /JPEG/.test(photoProblem({ type: "application/pdf", size: 10 }) || ""));
/* HEIC IS THE TRAP, not a hypothetical: it is what an iPhone shoots by
   default. Safari renders it and Chrome does not, so accepting it means a
   picture that looks right on the phone that uploaded it and is broken for
   everybody else, including inside a trip chat. */
ok("HEIC is refused rather than half supported", !!photoProblem({ type: "image/heic", size: 10 }));
ok("and the picker never offers it", !/heic/i.test(ACCEPT));
ok("the picker is a list, not image/*", !/image\/\*/.test(ACCEPT));
ok("an empty file is refused", !!photoProblem(jpeg(0)));
ok("over 5MB is refused", /5MB/.test(photoProblem(jpeg(MAX_BYTES + 1)) || ""));
ok("exactly 5MB is allowed", photoProblem(jpeg(MAX_BYTES)) === null);
ok("every refusal says what to do", ["application/pdf", "image/heic"].every(
  (t) => (photoProblem({ type: t, size: 10 }) || "").length > 20));
/* House rule: no dashes as punctuation in anything a person reads. */
const copy = [photoProblem(null), photoProblem(jpeg(0)), photoProblem(jpeg(MAX_BYTES + 1)),
  photoProblem({ type: "image/heic", size: 10 })].join(" ");
ok("no dashes in any of it", !/[—–]/.test(copy) && !/ - /.test(copy));

console.log("\nand it agrees with the app about where a picture lives");
ok("one fixed path per person", storagePathFor("abc") === "profileImages/abc");
ok("so a re-upload replaces rather than piles up", storagePathFor("abc") === storagePathFor("abc"));

/* THE CACHE BUST. The path is fixed and the file is cached for a year, so a
   re-upload returns the SAME URL and every surface keeps serving the old
   picture until the app is reinstalled. The app hit this and its note is
   still in ProfileContext.js. */
console.log("\nand a new picture actually shows");
ok("a bare URL gets a question mark", bustCache("https://x/y", 7) === "https://x/y?v=7");
ok("a URL that already has a query gets an ampersand",
  bustCache("https://x/y?alt=media&token=k", 7) === "https://x/y?alt=media&token=k&v=7");
ok("two uploads give two URLs", bustCache("https://x/y", 1) !== bustCache("https://x/y", 2));

console.log("\nthe write matches the traveller app field for field");
const src = readFileSync("src/lib/profile-photo.ts", "utf8");
ok("same cache header", /max-age=31536000/.test(src));
ok("same three fields", /profileImage:/.test(src) && /updatedAt:/.test(src) && /_updateTimestamp:/.test(src));
ok("the raw storage URL is stored, not a CDN one", !/cdn/i.test(src.replace(/\/\*[\s\S]*?\*\//g, "")));
/* `uploadBytes` against the CALL, not the import at the top of the file,
   which is what the first version of this line matched and why it failed
   while the code was right. */
ok("it refuses before it uploads",
  src.indexOf("photoProblem(file)") < src.indexOf("await uploadBytes("));

console.log("\nand the page actually offers it");
const page = readFileSync("src/app/account/page.tsx", "utf8");
ok("the picture is a file control", /type="file"/.test(page) && /accept=\{ACCEPT\}/.test(page));
ok("it is a label, so it is focusable and named",
  /aria-label="Change your picture"/.test(page));
/* THE AFFORDANCE HAS TO SURVIVE A PHONE. The darkening overlay is
   hover and focus only, and the device this was reported from has
   neither, so a badge that is always painted is what says the circle
   can be changed. A regression here is invisible on a laptop. */
const hoverOnly = /opacity-0[^"]*group-hover:opacity-100/.test(page);
ok("there is a hover state for a mouse", hoverOnly);
ok("and a badge that does not depend on hover",
  /-bottom-0\.5 -right-0\.5/.test(page));
ok("the bar at the top is told to re-read the profile", /refreshProfile\(\)/.test(page));
ok("a failure is shown on the page, not in an alert box",
  /role="alert"/.test(page) && !/window\.alert/.test(page));
ok("choosing the same file twice still fires", /e\.target\.value = ""/.test(page));

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
