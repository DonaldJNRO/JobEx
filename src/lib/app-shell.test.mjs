// The bar is on the app and off the website.
//
// Run: tsx src/lib/app-shell.test.mjs

import { showsShell, showsBottomBar, showsFooter, showsNavbar, isChatRoute, isMarketingRoute } from "./app-shell.ts";

let fails = 0;
const ok = (cond, label) => {
  if (!cond) { console.error("  FAIL " + label); fails++; } else { console.log("  ok   " + label); }
};

console.log("\nthe app surfaces get the shell");
// "/" IS NOT HERE ANY MORE, and that is the change rather than a casualty
// of it. The front page was an app surface: the shared Navbar above it, the
// 224px icon rail down its left, the shared Footer under it. Airbnb, SpaceX,
// Revolut and Aman were each loaded in a browser and not one has a rail on
// its home page. A door should not be assembled out of the furniture from
// the rooms behind it, so src/components/front supplies its own masthead,
// hero, index and foot, and every one of these helpers stands down for "/".
for (const p of ["/explore", "/listing/arrows-den", "/trips", "/cart", "/bookings", "/account"]) {
  ok(showsShell(p), p);
}

console.log("\nand the footer is on the website pages only");
for (const p of ["/about", "/terms", "/privacy", "/contact", "/auth/login", "/sources"]) {
  ok(showsFooter(p), `${p} has a footer`);
}
for (const p of ["/trips", "/cart", "/bookings", "/account", "/listing/x"]) {
  ok(!showsFooter(p), `${p} does not`);
}

console.log("\nthe website does not");
for (const p of ["/about", "/contact", "/terms", "/privacy", "/blog", "/auth/login", "/auth/signup", "/sources"]) {
  ok(!showsShell(p), p);
}

console.log("\nthe trips screen has no room for a bar");
// BOTH PANES LIVE AT /trips NOW, with ?t= choosing the thread, the way
// Studio's messages page and WhatsApp Web lay it out. It was two routes, and
// opening a chat replaced the list — which on a desktop left a narrow column
// of bubbles beside an empty half screen.
//
// It is h-[calc(100vh-4rem)] with a composer pinned to the bottom, so a bar
// under it would be two bars fighting for the same sixty pixels.
ok(isChatRoute("/trips"), "/trips is the whole screen");
// IT KEEPS THE RAIL. LinkedIn keeps its nav on Messaging, and dropping it
// here left no way back to the feed or the basket from inside a
// conversation. Only the PHONE bar steps aside, because the composer is
// pinned to the same sixty pixels.
ok(showsShell("/trips"), "it keeps the rail, so there is a way out");
ok(!showsBottomBar("/trips"), "but not the phone bar, which the composer needs");
// AND NO FOOTER. This is the bug that made the message "shift up": /trips
// dropping the shell also GAVE it a footer, and a full-height chat with a
// footer under it scrolls the page instead of the thread.
ok(!showsFooter("/trips"), "and no footer under a conversation");
ok(!isChatRoute("/trips/anything"), "a child route is not it, and there are none");
ok(!isChatRoute("/"), "nor is the feed");

console.log("\na prefix is a path segment, not a string match");
// "/aboutface" is not "/about". Matching on startsWith alone would hide the
// bar on a route nobody meant to exclude.
ok(showsShell("/aboutface"), "/aboutface is not /about");
ok(showsShell("/blogging"), "/blogging is not /blog");
ok(!showsShell("/about/team"), "but /about/team is under /about");

console.log("\nnothing throws on the shapes a router can hand you");
// The front page takes none of the shared chrome: it brings all four.
ok(!showsShell("/"), "the front page has no rail");
ok(!showsFooter("/"), "nor the shared footer");
ok(!showsBottomBar("/"), "nor the phone bar");
ok(!showsNavbar("/"), "nor the shared top bar");
ok(showsNavbar("/cart"), "but every other surface still has one");
// AN UNKNOWN PATH READS AS THE FRONT PAGE, AND THIS ASSERTION USED TO SAY
// THE OPPOSITE. It asserted showsShell("") === true and called the full
// shell the safer failure. On 25 Dec production showed it is not: `/` is the
// one page with `revalidate`, Vercel re-renders it on a timer, usePathname()
// did not come back as "/" in that render, and the cached HTML carried the
// shared rail, top bar and phone bar on top of the chrome the front page
// brings itself. Two wordmarks, four pixels apart, for five minutes at a
// time. A missing rail is a page you can still use; two mastheads is not.
ok(showsShell("") === false, "an unknown path stands the shell down");
ok(!showsNavbar(""), "and the shared top bar with it");
ok(!showsBottomBar(""), "and the phone bar");
ok(showsShell("/cart"), "a path it DOES know still gets the shell");
// Falsy was the likely shape, but it was never confirmed, and a bare token
// would have slipped through a `|| "/"` normalisation and turned the whole
// shell back on. Nothing without a leading slash is a route.
for (const junk of ["index", "undefined", "null", "home"]) {
  ok(!showsShell(junk), `"${junk}" is not a path, so it turns no chrome on`);
}
// /index IS THE FRONT PAGE, and this line used to assert the opposite.
// Vercel hands the layout the prerender output file name on its five-minute
// re-render of "/". Read off the live page on 25 Dec, not guessed.
ok(!showsShell("/index"), "/index is what Vercel calls the front page");
ok(!showsNavbar("/index"), "so it takes no shared top bar either");
ok(!showsBottomBar("/index"), "nor the phone bar");
ok(!showsFooter("/index"), "nor the shared footer");
ok(isChatRoute("") === false, "empty string is not a chat");
ok(typeof showsShell("/trips/a/b") === "boolean", "a deeper trips path still answers");
ok(showsShell("/trips/abc/settings"), "a hypothetical trip sub-page would keep the shell");

console.log(fails ? `\n${fails} FAILED\n` : "\nALL PASSED\n");
process.exit(fails ? 1 : 0);
