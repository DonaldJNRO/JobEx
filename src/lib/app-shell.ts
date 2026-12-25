// Which chrome each route gets.
//
// THREE SEPARATE QUESTIONS, and conflating them is what put a footer under
// the chat and scrolled the whole page instead of the thread:
//
//   the RAIL     where you can go. LinkedIn keeps its nav on Messaging and
//                so does this: losing it on /trips left no way back to the
//                feed or the basket from inside a conversation.
//   the BAR      the phone's version of the rail. It steps aside on /trips
//                because the composer is pinned to the same sixty pixels.
//   the FOOTER   a sitemap. It belongs on the pages that are a website and
//                nowhere near a list you scroll for ever.
//
// They used to be one boolean, so /trips dropping the rail also GAVE it the
// footer, and a full-height chat with a footer under it means the page
// scrolls rather than the thread — which reads as the message jumping away
// when you tap it.

/** Routes that are a website, not the app. */
// /sources is the investor deck's evidence page. It is a document, not an app
// surface, so it reads as a website: footer underneath, no rail and no bottom
// bar. It is reached by direct link only and appears in no navigation.
export const MARKETING_PREFIXES = ["/about", "/contact", "/terms", "/privacy", "/blog", "/auth", "/sources"];

/**
 * THE ROUTE A HELPER SHOULD REASON ABOUT, which is not always what the
 * router hands over.
 *
 * On 25 Dec the shared chrome rendered on top of the front page's own, on
 * the live site and nowhere else. `/` is the only page with `revalidate`,
 * so Vercel re-renders it every five minutes, and in THAT render
 * usePathname() returns "/index", the name of the prerender output file,
 * not the route. Not null, not "": a path, and not "/". So isFrontPage said
 * no, showsShell, showsNavbar and showsBottomBar all said yes, and the HTML
 * cached for the next five minutes carried a rail, a top bar, a phone bar
 * and two wordmarks four pixels apart.
 *
 * It was not inferred. A first fix normalised falsy values, shipped, and
 * did not work, which is what ruled those out. The value was then written
 * into a data attribute and read off the live page.
 *
 * Every helper goes through this, so there is one idea of what the route is
 * rather than four. Anything that is not a path cannot be a route, so it
 * reads as the front page: chrome that is not certain stays off, because a
 * missing rail is a page you can still use and two mastheads is not.
 */
function routeOf(pathname: string): string {
  if (!pathname || !pathname.startsWith("/")) return "/";
  if (pathname === "/index") return "/";
  return pathname;
}

export function isMarketingRoute(pathname: string): boolean {
  const p = routeOf(pathname);
  return MARKETING_PREFIXES.some((m) => p === m || p.startsWith(m + "/"));
}

/** The trips screen: two panes, full height, its own composer. */
export function isChatRoute(pathname: string): boolean {
  return routeOf(pathname) === "/trips";
}

/**
 * THE FRONT PAGE BRINGS ITS OWN EVERYTHING.
 *
 * `/` used to be an app surface: the 224px icon rail down its left side, the
 * shared Navbar above it, the shared Footer under it. Airbnb, SpaceX,
 * Revolut and Aman were each loaded in a browser and measured, and not one
 * of them has a rail on its home page. More to the point, a door should not
 * be assembled out of the furniture from the rooms behind it.
 *
 * So the root layout's chrome stands down here entirely, no rail, no top
 * bar, no bottom bar, no footer, and src/components/front/ supplies all four
 * itself. The rail is still right for /cart and /bookings, where somebody is
 * inside the product doing a job.
 */
export function isFrontPage(pathname: string): boolean {
  // IT NORMALISES LIKE THE OTHERS, AND IT DID NOT USED TO.
  //
  // This compared exactly, with a comment calling the full shell "the safer
  // failure" for an unknown or empty pathname. Production disproved that on
  // 25 Dec. `/` is the one page with `revalidate`, so Vercel re-renders it
  // every five minutes and caches the result, and in that re-render
  // usePathname() does not come back as "/". isMarketingRoute normalises and
  // said "not marketing"; this one did not and said "not the front page". So
  // all three of showsShell, showsNavbar and showsBottomBar turned on, the
  // shared chrome rendered on top of the chrome the front page brings
  // itself, and the cached HTML served for the next five minutes carried a
  // rail, a top bar, a phone bar and TWO wordmarks, one white over the
  // photograph and one dark on cream, four pixels apart.
  //
  // Measured: the live page was 362,410 bytes against the same build's own
  // prerender at 354,095, and the extra 8KB was exactly the shell. It
  // survived hydration with no console error, because the browser agreed
  // with the server: both had a pathname that was not "/".
  //
  // So the failure was never safe. A missing rail is a page you can still
  // use; two mastheads is a page that looks broken. Unknown now reads as the
  // front page, the shell stands down, and hydration puts any real route's
  // chrome back a moment later.
  return routeOf(pathname) === "/";
}

/** The rail, on every app surface except the front page. */
export function showsShell(pathname: string): boolean {
  return !isMarketingRoute(pathname) && !isFrontPage(pathname);
}

/** A listing: the page carries its own price and action at the bottom. */
export function isListingRoute(pathname: string): boolean {
  const p = routeOf(pathname);
  return p === "/listing" || p.startsWith("/listing/");
}

/**
 * The phone bar, everywhere the rail is except where the bottom of the
 * screen is already spoken for.
 *
 * A chat has its composer there. A listing has its price and its one
 * action there, which is what Airbnb does and for the same reason: the two
 * questions a person is holding the whole way down a listing are what does
 * it cost and how do I get it, and tab bars do not answer either. Two bars
 * stacked would also push the real one up off the thumb.
 */
export function showsBottomBar(pathname: string): boolean {
  if (isFrontPage(pathname)) return false;
  return showsShell(pathname) && !isChatRoute(pathname) && !isListingRoute(pathname);
}

/** The shared footer, on the website pages only. The front page has its own. */
export function showsFooter(pathname: string): boolean {
  return isMarketingRoute(pathname) && !isFrontPage(pathname);
}

/** The shared top bar, everywhere but the front page. */
export function showsNavbar(pathname: string): boolean {
  return !isFrontPage(pathname);
}
