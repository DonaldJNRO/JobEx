// "THEY TAP ON IT, IT COMES OUT AT THE TOP, IT'S LIKE ANOTHER SCREEN."
//
// Airbnb's listing does not replace the feed, it arrives over it, and the
// photo you tapped is the photo at the top. Ours swapped one page for
// another, which is why the flow read as flat next to theirs.
//
// A view transition is the browser API for exactly that: it photographs the
// page before and after and animates between them, and two elements sharing
// a view-transition-name are treated as ONE element that moved.
//
// Run: tsx src/lib/screen-transition.test.mjs

import { readFileSync } from "node:fs";

let fails = 0;
const ok = (cond, label) => {
  if (!cond) { console.error("  FAIL " + label); fails++; } else { console.log("  ok   " + label); }
};

const CONFIG = readFileSync("next.config.ts", "utf8");
const CARD = readFileSync("src/components/front/Row.tsx", "utf8");
const PAGE = readFileSync("src/app/listing/[id]/ListingClient.tsx", "utf8");
const LOADING = readFileSync("src/app/listing/[id]/loading.tsx", "utf8");
const CSS = readFileSync("src/app/globals.css", "utf8");

console.log("\nthe navigation is a transition at all");
ok(/viewTransition:\s*true/.test(CONFIG), "Next wraps client navigations in startViewTransition");

console.log("\nthe photo you tapped is the photo at the top");
// Both ends must carry the SAME name or the browser has nothing to pair,
// and the morph silently degrades to a cross-fade that looks like nothing.
const NAME = "listing-hero";
ok(CARD.includes(`"${NAME}"`), "the card names its photo");
ok(PAGE.includes(`viewTransitionName: "${NAME}"`), "the hero carries the same name");
ok(LOADING.includes(`viewTransitionName: "${NAME}"`), "and so does the loader, so the photo lands before the page does");

console.log("\nand only one card can own that name at a time");
// A view-transition-name must be unique in the document. This wall renders
// sixty cards: naming them all would name none of them.
ok(/onClick=\{\(e\)/.test(CARD), "the name is applied on tap, not at render");
ok(/viewTransitionName = ""/.test(CARD), "and taken off again, or the next tap collides with it");
ok(!/view-transition-name:/.test(CARD), "it is never set statically on every card");

console.log("\nthe screen arrives rather than replacing");
ok(/::view-transition-new\(root\)/.test(CSS), "the incoming page is animated");
ok(/translateY\(18px\)/.test(CSS), "from below, which is what reads as a screen arriving");
ok(/::view-transition-group\(listing-hero\)/.test(CSS), "and the photo's travel has its own timing");

console.log("\nthe photo moves rather than dissolving");
// Two photos cross-fading through each other WHILE moving reads as a
// glitch. One photo moving reads as the same photo.
const heroRule = CSS.slice(CSS.indexOf("::view-transition-old(listing-hero)"));
ok(/animation:\s*none/.test(heroRule.slice(0, 260)), "the old and new frames do not cross-fade during the move");
ok(/object-fit:\s*cover/.test(heroRule.slice(0, 260)), "and keep their crop, or the photo stretches mid-flight");

console.log("\nmotion is a preference");
// A full-screen slide is exactly what somebody who turned motion off was
// turning off. The morph can stay: a photo moving between two positions is
// not the kind of motion that causes trouble.
const reduced = CSS.slice(CSS.lastIndexOf("prefers-reduced-motion"));
ok(/::view-transition-new\(root\)[\s\S]{0,120}animation: none/.test(reduced), "the page slide is dropped");

console.log("\nand a browser without the API is unharmed");
// Every selector here is inert where the API is absent, so there is nothing
// to feature-detect and no fallback path to keep working.
ok(!/startViewTransition/.test(CARD), "no hand-rolled call that would need guarding");
ok(!/navigator\.|userAgent/i.test(CSS.slice(CSS.indexOf("THE SCREEN COMES OUT"))), "and no sniffing");

console.log("\na room opens the same way, and it is not a navigation");
// Next wraps PAGE navigations. A room is a state change putting an overlay
// up, so nothing wraps it and it appeared from nowhere.
const ROOMS = readFileSync("src/components/RoomList.tsx", "utf8");
// COMMENTS STRIPPED, ALWAYS. These files explain their own bugs in prose,
// and a guard that reads the prose is checking its own explanation rather
// than the code. That has now happened nine times in this repo, so it is a
// helper rather than a thing to remember.
const code = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
const GALLERY = code("src/components/RoomGallery.tsx");
const OPEN = readFileSync("src/lib/screen-open.ts", "utf8");
ok(/openAsScreen\(/.test(ROOMS), "the row opens the room as a screen");
ok(/startViewTransition/.test(OPEN), "through the same browser API, called by hand");
ok(/ROOM_HERO/.test(ROOMS) && /ROOM_HERO/.test(GALLERY), "with one name on both ends");
ok(/i === 0 \? \{ viewTransitionName: ROOM_HERO \}/.test(GALLERY),
  "on the FIRST photo only, since several elements claiming one name name none of them");
ok(/viewTransitionName = ""/.test(OPEN), "and the name is released afterwards");
// A browser without the API must still open the room.
ok(/if \(!doc\?\.startViewTransition\) \{\s*\n\s*change\(\);/.test(OPEN),
  "where the API is absent the state change still runs, so the screen opens as before");
ok(/\.finally\(/.test(OPEN), "released even when the transition is skipped or rejected");

console.log("\nand the booking is steps, not one long form");
// Seven fields at once put the total below the fold of the phone keyboard,
// so the figure being agreed to was the one thing not visible while
// agreeing to it.
const SHEET = readFileSync("src/components/BookingRequest.tsx", "utf8");
ok(/"when" \| "you" \| "review"/.test(SHEET), "three steps");
ok(/setStep\("when"\);/.test(SHEET), "reopening starts at the first, not on an abandoned summary");
ok(/Step \{step === "when" \? 1/.test(SHEET), "and the step is announced, not only drawn");

// THE REVIEW STEP IS AIRBNB'S: the choices already made, each with a Change
// beside it. Nothing on a review step is typing.
ok(/Change\s*\n\s*<\/button>/.test(SHEET) || /> *Change *</.test(SHEET), "the review lists what was chosen with a Change on each row");
ok((SHEET.match(/type="button"/g) || []).length >= 4, "and those are type=button, or each one submits the form it sits in");

console.log("\na named element still fills its container");
// THE ONE THAT COLLAPSED THE HERO. An element carrying a
// view-transition-name gets `contain: layout`. A block with an aspect-ratio
// and no explicit width then sizes to its CONTENT, and the content here is
// an <Image fill>, which is absolutely positioned and so no content at all.
// The hero shrank to a corner and the rest of the page ran full width
// beside it.
//
// Every element that takes a name and relies on aspect-ratio needs an
// explicit width. There is no warning and nothing fails to build.
const named = [
  ["src/app/listing/[id]/ListingClient.tsx", /style=\{\{ viewTransitionName: "listing-hero" \}\}/],
  ["src/app/listing/[id]/loading.tsx", /viewTransitionName: "listing-hero"/],
];
for (const [file, marker] of named) {
  const src = readFileSync(file, "utf8");
  ok(marker.test(src), `${file.split("/").pop()} carries the name`);
  // The class list on, or immediately around, the named element.
  const i = src.search(marker);
  const near = src.slice(Math.max(0, i - 900), i + 300);
  ok(/w-full/.test(near), `and sets an explicit width, or contain: layout collapses it`);
}

const ROOMS2 = readFileSync("src/components/RoomList.tsx", "utf8");
ok(/data-room-thumb[\s\S]{0,120}w-full/.test(ROOMS2), "the room thumbnail too");

console.log("\nand the room screen is a page, not a letterbox");
// flex-1 gave the photo the whole screen minus the footer, so a 4:3 photo
// contained in a tall box was a small photo between two black bars with the
// dates crushed into a strip underneath.
// THE THIRD SHAPE, and the first two were each wrong in the opposite
// direction. flex-1 with object-contain letterboxed a 4:3 photo into a tall
// box between two black bars. A fixed 4:3 left a band of empty cream
// between the picture and the dates on any room without a description,
// which is most of them.
//
// flex-1 AND object-cover is the pair: the photo grows into whatever height
// is going and fills it. No dead space, no letterbox.
// A FLOOR AND A CEILING. flex-1 alone let the photo take half the screen
// on a room with nothing to say, which read as too tall.
ok(/max-h-\[42dvh\] min-h-\[30dvh\] min-w-0 flex-1/.test(GALLERY),
  "the photo takes the space nobody else wants, between a floor and a ceiling");
ok(!/object-contain/.test(GALLERY), "and fills it, rather than fitting inside it between bars");
ok(/shrink-0 overflow-y-auto/.test(GALLERY), "the body takes only what it needs, or the two split the screen");

// ── THE WORDMARK IS ONE ELEMENT ACROSS A NAVIGATION ───────────────────────
//
// The root transition composites both pages: the old fades out over 160ms
// while the new fades in and slides up 18px. While every page shared one bar
// that was invisible, because both snapshots drew the mark in the same place.
// The front page has its own bar now, with the mark at 32 instead of 28 and
// inverted to cream over a photograph, so a navigation painted two marks a
// few pixels apart, one white over one ink. Reported as "when I scroll it's
// like in two different positions, the white one is over the black one".
//
// A shared view-transition-name pairs them, so the browser morphs one into
// the other and only ever paints one.
console.log("\nthe wordmark is one element across a navigation");
const NAV = readFileSync("src/components/Navbar.tsx", "utf8");
const MAST = readFileSync("src/components/front/Masthead.tsx", "utf8");
const MARK = 'viewTransitionName: "sabie-mark"';
ok(NAV.includes(MARK), "the shared bar names its wordmark");
ok(MAST.includes(MARK), "and the front page's bar gives it the same name");
ok(/::view-transition-group\(sabie-mark\)/.test(CSS),
  "and the stylesheet gives that pair its own timing");

// A DUPLICATE NAME IS WORSE THAN NO NAME: two elements sharing one
// view-transition-name in a single document makes the browser abort the whole
// transition, so the morph on the listing photo would go with it. Exactly one
// of these two bars renders on any route, which showsNavbar decides, and
// nothing else may take the name. The footer draws the same wordmark and must
// stay unnamed.
const FOOT = readFileSync("src/components/Footer.tsx", "utf8");
ok(!FOOT.includes(MARK), "the footer's wordmark stays unnamed, or the pair becomes a trio");
let claims = 0;
for (const f of ["src/components/Navbar.tsx", "src/components/front/Masthead.tsx",
                 "src/components/Footer.tsx", "src/app/sources/page.tsx"]) {
  if (readFileSync(f, "utf8").includes(MARK)) claims++;
}
ok(claims === 2, `exactly two surfaces claim the name (${claims})`);

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
