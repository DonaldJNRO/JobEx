// The menu is served from sabieapp.com, and only when it is ours to serve.
//
// "When showing scene menu, is it possible not to show file-based storage,
// but instead sabie something?" Tapping "See the menu" was a bare anchor at
// whatever string sits in menuPdfUrl, so a visitor landed on a page whose
// address bar read firebasestorage.googleapis.com.
//
// Two things are guarded here and they pull in opposite directions:
//
//   1. OUR files must be served under OUR name, or the fix does not exist.
//   2. SOMEBODY ELSE'S address must never be fetched by our server, because
//      menuPdfUrl is written by an operator through Studio and by a rep
//      through Scout. A handler that fetches user input is a server-side
//      request forgery unless something stops it, and four live listings
//      already hold a third-party website in that field, so the dangerous
//      case is the ordinary one rather than an attack nobody has tried.
//
// Run: npx tsx src/lib/listing-menu-host.test.mjs

import { readFileSync } from "node:fs";
import { isOurFile, menuOf, menuPhotosOf, hostOf } from "./listing-menu.ts";

let fails = 0;
const ck = (ok, label) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${label}`); };
const live = (p) => readFileSync(p, "utf8").split("\n")
  .filter((l) => { const t = l.trimStart(); return !t.startsWith("//") && !t.startsWith("*") && !t.startsWith("/*"); })
  .join("\n");

const OURS = "https://firebasestorage.googleapis.com/v0/b/sabie-5a231.appspot.com/o/users%2Fx%2FmenuPdfs%2Fa.pdf?alt=media&token=1";

console.log("\na file in our own bucket is ours");
ck(isOurFile(OURS), "the firebasestorage address the data actually uses");
ck(isOurFile("https://firebasestorage.googleapis.com/v0/b/sabie-5a231.firebasestorage.app/o/x.pdf"),
  "and the newer .firebasestorage.app bucket name");
ck(isOurFile("https://storage.googleapis.com/sabie-5a231/menus/a.pdf"),
  "and the plain storage host");

console.log("\nanything else is not, and these four are real listings");
// sainte-cafe-and-bistro, natures-crunch-and-burst, whiskey-mistress and
// bamboo-lounge all put their own website in menuPdfUrl.
for (const u of [
  "https://sainte.cafe",
  "https://tasteofnatures.bigmerchant.ng/",
  "https://whiskeymistressabuja.com/menu",
  "https://menu.vynk.ng/restaurant/table/6/menu?branch=6575a85b&from_qr=1",
]) {
  ck(!isOurFile(u), `${u} is the operator's own site, not ours to serve`);
}

console.log("\nand the ways a check like this is usually got round");
ck(!isOurFile("https://evil.test/firebasestorage.googleapis.com/v0/b/sabie-5a231.appspot.com/o/x"),
  "our host name inside somebody else's path is not our host");
ck(!isOurFile("https://firebasestorage.googleapis.com.evil.test/v0/b/sabie-5a231.appspot.com/o/x"),
  "nor is our host name as a prefix of theirs");
ck(!isOurFile("http://firebasestorage.googleapis.com/v0/b/sabie-5a231.appspot.com/o/x"),
  "plain http is refused: our bucket is only ever served over TLS");
ck(!isOurFile("https://firebasestorage.googleapis.com/v0/b/someone-else.appspot.com/o/x"),
  "another project's bucket on the same host is not ours");
ck(!isOurFile("file:///etc/passwd"), "a file URL");
ck(!isOurFile("http://169.254.169.254/latest/meta-data/"), "the metadata address");
ck(!isOurFile(""), "empty");
ck(!isOurFile(null), "null");
ck(!isOurFile("not a url at all"), "something that does not parse");

console.log("\nmenuOf sorts a listing into ours, theirs or nothing");
ck(menuOf({ menuPdfUrl: OURS }).kind === "ours", "a file of ours");
ck(menuOf({ menuPhotos: ["https://x.test/a.jpg"] }).kind === "ours",
  "photographs alone, which thirteen live listings have and had no link at all");
ck(menuOf({ menuPdfUrl: "https://sainte.cafe" }).kind === "theirs", "somebody else's site");
ck(menuOf({ menuPdfUrl: "https://sainte.cafe" }).host === "sainte.cafe",
  "and the host is named, so the link can say where it goes");
ck(menuOf({}).kind === "none", "nothing at all");

console.log("\nand an operator who gave us both keeps their own link");
// Whiskey Mistress: five photographs of the menu AND their own website.
const both = menuOf({ menuPdfUrl: "https://whiskeymistressabuja.com/menu", menuPhotos: ["https://x.test/a.jpg"] });
ck(both.kind === "ours", "our photographs are what the page shows");
ck(both.site === "https://whiskeymistressabuja.com/menu", "and their address comes with them");
ck(both.siteHost === "whiskeymistressabuja.com", "named, so the link can say where it goes");
ck(menuOf({ menuPdfUrl: OURS }).site === null, "a file of ours carries no second link");
ck(menuOf({ menuPdfUrl: "   " }).kind === "none", "a blank string is nothing");

console.log("\nboth stored shapes of a photograph, the lesson imageUrls taught");
ck(menuPhotosOf({ menuPhotos: ["https://x.test/a.jpg"] }).length === 1, "a bare string");
ck(menuPhotosOf({ menuPhotos: [{ url: "https://x.test/a.jpg" }] }).length === 1, "a { url } map");
ck(menuPhotosOf({ menuPhotos: ["https://x.test/a.jpg", "https://x.test/a.jpg"] }).length === 1,
  "and the same page twice is one page");
ck(menuPhotosOf({ menuPhotos: ["javascript:alert(1)", "/relative.jpg", null, 7] }).length === 0,
  "nothing that is not an https address gets rendered");

console.log("\nand a Scout capture is dropped, because nobody can open one");
// visits/{id}/ is staff-only in the Storage rules. A whole GET on this exact
// URL is 403 AccessDenied; a Range request for one byte answers 206, which
// is why this is decided by path and not by asking the server.
ck(menuPhotosOf({ menuPhotos: ["https://storage.googleapis.com/sabie-5a231.appspot.com/visits/v-1788790406118-542730/the-menu"] }).length === 0,
  "a capture on storage.googleapis.com, which is house-43's broken image");
ck(menuPhotosOf({ menuPhotos: ["https://firebasestorage.googleapis.com/v0/b/sabie-5a231.appspot.com/o/visits%2Fv-1%2Fx.jpg?alt=media"] }).length === 0,
  "and the same object addressed with an encoded slash");
ck(menuPhotosOf({ menuPhotos: ["https://firebasestorage.googleapis.com/v0/b/sabie-5a231.appspot.com/o/users%2Fx%2FmenuPhotos%2Fa.jpg?alt=media"] }).length === 1,
  "while an ordinary menu photograph still renders");
// All four affected listings carry a file as well, so they lose nothing.
ck(menuOf({ menuPdfUrl: OURS, menuPhotos: ["https://storage.googleapis.com/sabie-5a231.appspot.com/visits/v-1/x"] }).photos.length === 0,
  "so those four fall back to their menu file with no broken image");
ck(hostOf("https://www.sainte.cafe/menu") === "sainte.cafe", "the www is dropped from a label");

console.log("\nthe route that serves the file keeps the allowlist");
const ROUTE = live("src/app/listing/[id]/menu/file/route.ts");
ck(/isOurFile\(/.test(ROUTE), "it asks whether the file is ours before fetching it");
ck(/redirect: "manual"/.test(ROUTE),
  "and does not follow a redirect, which would walk straight past the check");
ck(/SERVABLE/.test(ROUTE) && /application\/pdf/.test(ROUTE),
  "it serves only the document types a menu can be");
ck(/MAX_BYTES/.test(ROUTE), "and caps the size");
ck(!/NextResponse\.redirect/.test(ROUTE),
  "it streams the bytes rather than redirecting, which would put the bucket back in the address bar");

console.log("\nand nothing links at the bucket any more");
const CLIENT = live("src/app/listing/[id]/ListingClient.tsx");
const PAGE_EARLY = live("src/app/listing/[id]/menu/page.tsx");
ck(!/href=\{listing\.menuPdfUrl\}/.test(CLIENT),
  "the listing page no longer sends anybody straight to storage");
ck(/\/menu\/file`/.test(CLIENT),
  "a menu that is one document opens as that document, under our own domain");
ck(/target="_blank"/.test(CLIENT),
  "in its own tab, which is what it always did and all that was asked for");
ck(!/<object/.test(PAGE_EARLY),
  "and nothing embeds the document in a page of ours: the ask was about the address");
ck(/menu\.kind === "theirs"/.test(CLIENT),
  "and an operator's own website is still a link out, labelled with its host");

const PAGE = live("src/app/listing/[id]/menu/page.tsx");
ck(/menu\.kind !== "ours"/.test(PAGE) && /notFound\(\)/.test(PAGE),
  "the menu page refuses to wrap somebody else's website in our chrome");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
