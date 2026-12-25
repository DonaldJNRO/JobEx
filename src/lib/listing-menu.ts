/**
 * Where a menu actually lives, and whether it is ours to show.
 *
 * WHAT WAS WRONG. "See the menu" was a bare anchor to whatever string is in
 * `menuPdfUrl`, opened in a new tab. For most listings that string is a file
 * in our own Firebase bucket, so a visitor who tapped it landed on a page
 * whose address bar read `firebasestorage.googleapis.com`. The founder's
 * words: "is it possible not to show file-based storage, but instead sabie
 * something?" It is, and this is the rule that decides how.
 *
 * `menuPdfUrl` IS A MISNOMER AND THE DATA PROVES IT. Measured over the 51
 * live Food & Drink listings on 25 Dec 2026, 33 carry the field and four of
 * those are not files at all:
 *
 *     https://sainte.cafe
 *     https://tasteofnatures.bigmerchant.ng/
 *     https://whiskeymistressabuja.com/menu
 *     https://menu.vynk.ng/restaurant/table/6/menu?...
 *
 * They are the operator's own website. Those must keep leaving the site,
 * clearly labelled, because sending somebody to sainte.cafe is the right
 * answer and dressing another company's page up as ours is not.
 *
 * So the question is not "what kind of menu is it" but "whose is it":
 *
 *     ours   a file in the sabie-5a231 bucket. Served from sabieapp.com.
 *     theirs an address somewhere else. Opened as the link it is.
 *
 * THE COUNTS, same measurement: 26 with a file only, 13 with photographs
 * only, 6 with both, 1 with all three, 5 with nothing. The photographs
 * matter more than they look: thirteen listings have menu photographs and no
 * file, their cards all say "See the menu", and the listing page rendered a
 * link only when `menuPdfUrl` was set. Thirteen cards promised a menu and the
 * page they led to had none on it.
 *
 * Imports nothing, the same arrangement as listing-price.ts and categories.ts,
 * so a test can load it with plain node.
 */

/** The bucket this project owns. A file anywhere else is somebody else's. */
const OUR_BUCKET = "sabie-5a231";
const OUR_HOSTS = new Set(["firebasestorage.googleapis.com", "storage.googleapis.com"]);

export interface MenuSource {
  menuPdfUrl?: string | null;
  menuPhotos?: unknown[] | null;
}

/**
 * Is this a file in our own storage?
 *
 * THIS IS A SECURITY BOUNDARY, not a tidy-up. The route handler that serves
 * the file fetches whatever this returns true for, and the value comes out of
 * Firestore, which an operator writes through Studio and a rep writes through
 * Scout. Without the check, "menuPdfUrl" is a request for our server to fetch
 * any address an operator can type, internal ones included.
 *
 * Parsed with URL rather than matched with a substring, because
 * `https://evil.test/firebasestorage.googleapis.com/x` contains the host name
 * and is not it. http is refused as well as the obvious: our bucket is only
 * ever served over TLS, so a plain-http URL claiming to be ours is not.
 */
export function isOurFile(url?: string | null): boolean {
  const raw = String(url || "").trim();
  if (!raw) return false;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  if (!OUR_HOSTS.has(u.hostname)) return false;
  // /v0/b/<bucket>/o/<path> on firebasestorage, /<bucket>/<path> on the
  // plain storage host. Either way the bucket has to be ours: another
  // project's bucket is served by the same hostname.
  return u.pathname.includes(`/${OUR_BUCKET}.appspot.com/`)
    || u.pathname.includes(`/${OUR_BUCKET}.firebasestorage.app/`)
    || u.pathname.startsWith(`/${OUR_BUCKET}/`);
}

/**
 * A Scout capture path, which a traveller can never open.
 *
 * Captures live under `visits/{id}/` and that prefix is staff-only in the
 * Storage rules: a signed-out visitor gets 403 AccessDenied and an <img>
 * pointing at one renders as a broken image. The admin repo states the rule
 * plainly, "Scout photos cannot be linked as proof, only copied", and the
 * verification badge solved the same problem by copying the bytes into a
 * public bucket path rather than linking the capture.
 *
 * Found on a phone sweep on 25 Dec 2026: the menu page drew a broken image
 * on house-43. Measured across the catalogue, 5 of 196 menu photographs sit
 * on this path, on four listings: jemas-kitchen, thee-midnight-chef,
 * farm-flavors and house-43. Every one of those four also carries a menu
 * file, and none of them has a single readable photograph, so dropping
 * these costs nothing and removes four broken images.
 *
 * A RANGE REQUEST DOES NOT TELL YOU THIS. Asking for bytes 0-0 came back
 * 206, which read as "fine"; a whole GET is 403 with an XML error body.
 * That is why this is checked by path rather than by fetching.
 *
 * Both spellings, because the same object is addressed two ways: a slash on
 * storage.googleapis.com and an encoded %2F on firebasestorage.
 */
function isStaffOnlyCapture(url: string): boolean {
  let path: string;
  try {
    path = new URL(url).pathname;
  } catch {
    return false;
  }
  // firebasestorage addresses the object after /o/ with its slashes encoded,
  // so `visits/v-1/x.jpg` arrives as `/o/visits%2Fv-1%2Fx.jpg`. The plain
  // storage host writes it straight: `/sabie-5a231.appspot.com/visits/...`.
  // Decoding first means one rule covers both rather than two patterns that
  // each cover one, which is how the first version of this missed the form
  // the live data actually uses.
  const object = path.includes("/o/") ? path.slice(path.indexOf("/o/") + 3) : path;
  let decoded: string;
  try {
    decoded = decodeURIComponent(object);
  } catch {
    decoded = object;
  }
  return decoded.split("/").some((seg) => seg.toLowerCase() === "visits");
}

/** The photographs of the menu pages, as a clean list of https addresses. */
export function menuPhotosOf(l: MenuSource): string[] {
  const raw = Array.isArray(l?.menuPhotos) ? l.menuPhotos : [];
  const out: string[] = [];
  for (const p of raw) {
    // Two stored shapes, the same lesson imageUrls taught: a bare string on
    // what Scout wrote, a { url } map on what Studio wrote.
    const s = typeof p === "string" ? p : (p as { url?: string })?.url;
    const t = String(s || "").trim();
    if (!t.startsWith("https://")) continue;
    // A photograph nobody can open is not a photograph. Rendering it is a
    // broken image where a menu should be, which is worse than no link.
    if (isStaffOnlyCapture(t)) continue;
    if (!out.includes(t)) out.push(t);
  }
  return out;
}

/** The host a visitor is about to be sent to, for the label on the link. */
export function hostOf(url?: string | null): string {
  try {
    return new URL(String(url || "")).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export type Menu =
  /** Nothing to show. The price line says "Price on request" for these. */
  | { kind: "none" }
  /**
   * Ours to serve: a file in our bucket, and any photographs beside it.
   *
   * `site` is the operator's own address when they gave one AS WELL. Whiskey
   * Mistress has five photographs of its menu and whiskeymistressabuja.com in
   * the same field, and showing our copy while quietly dropping their link
   * would be taking something away from them to fix a bug of ours.
   */
  | { kind: "ours"; file: string | null; photos: string[]; site: string | null; siteHost: string }
  /** The operator's own website. Theirs, and it stays theirs. */
  | { kind: "theirs"; url: string; host: string };

/**
 * What to do about this listing's menu.
 *
 * OUR OWN CONTENT WINS over an external address when a listing has both,
 * because a page on sabieapp.com keeps the visitor in the booking flow and
 * the operator's site does not. Only one listing in the catalogue has both
 * today, so this is a tie-break rather than a policy with much riding on it.
 */
export function menuOf(l: MenuSource): Menu {
  const photos = menuPhotosOf(l);
  const url = String(l?.menuPdfUrl || "").trim();
  const external = /^https?:\/\//i.test(url) && !isOurFile(url) ? url : null;
  const host = external ? hostOf(external) : "";

  if (isOurFile(url)) return { kind: "ours", file: url, photos, site: null, siteHost: "" };
  // Photographs are ours to show even when the operator also gave an address,
  // and the address comes along rather than being dropped.
  if (photos.length) {
    return { kind: "ours", file: null, photos, site: host ? external : null, siteHost: host };
  }
  // Nothing of ours at all, so their page is the only menu there is.
  if (external && host) return { kind: "theirs", url: external, host };
  return { kind: "none" };
}

/** True when this listing has a menu a visitor can actually reach. */
export function hasReachableMenu(l: MenuSource): boolean {
  return menuOf(l).kind !== "none";
}
