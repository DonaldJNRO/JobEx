/**
 * The catalogue, read on the server, so the home page arrives with places on
 * it instead of arriving empty and then asking.
 *
 * WHAT THIS REPLACED, MEASURED ON THE LIVE DATA. The home page was a static
 * shell that called getPublicCatalogue() from the browser on mount. That is
 * getDocs() against all six role collections with no limit, so every visitor
 * downloaded every listing document in full:
 *
 *     112 documents, 4,544 KB, before one card could be drawn
 *     2.8 seconds to the first card, on a fast machine on fast internet
 *
 * Sabię's visitors are on Nigerian mobile data. Three seconds of grey boxes
 * on a fast connection is considerably worse than three seconds on theirs,
 * and the whole of that wait buys a feed the server could have sent already
 * rendered.
 *
 * THREE THINGS MAKE IT CHEAP, and they compound:
 *
 * 1. REST, NOT THE SDK. The Firebase JS SDK opens its own connection and
 *    knows nothing about Next's cache, so one visitor's read cannot be shared
 *    with the next. A plain fetch() with `next.revalidate` is cached and
 *    deduplicated by the framework, so the catalogue is read once per window
 *    for everybody rather than once per person. It also keeps initializeApp,
 *    auth, storage and functions out of the server bundle, which is what
 *    importing listings.ts would have dragged in.
 *
 * 2. A FIELD MASK. A card needs a name, one photograph, a price and a place.
 *    The documents carry room lists, amenity arrays and full descriptions.
 *    Asking Firestore for only the fields a card reads takes the server's own
 *    read from 4,544 KB to 760 KB.
 *
 * 3. ONE IMAGE PER CARD. 107 public listings hold 643 image URLs between
 *    them; a card shows one. Trimming to the first takes what reaches the
 *    BROWSER down to about 62 KB for the entire catalogue, and it arrives
 *    inside the HTML rather than a round trip later.
 *
 * So: 4,544 KB fetched by every visitor becomes 62 KB delivered with the
 * page. The whole catalogue still comes down, uncapped, because the city
 * filter, the category tabs and the search box all work across it without
 * another read. That was true before and it stays true.
 *
 * THE KEY IS NOT A SECRET. It is the public web config already in
 * firebase.ts and already in the client bundle, and it is not what protects
 * the data: firestore.rules is. These collections are world-readable because
 * the listings are a shop window.
 */

import { isPublicListing } from "./listing-public";
import type { Listing, ListingRole } from "./listings";

const PROJECT = "sabie-5a231";
const KEY = "AIzaSyDdYVdY09hHPn9Q34ebTQUjvCIqUd3Rc7c";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

/** Same six as listings.ts ROLE_COLLECTIONS, and they must stay the same six.
 *  catalogue-server.test.mjs holds the two lists against each other. */
export const ROLE_COLLECTIONS: ListingRole[] = [
  "Landlord", "Host", "HospitalityManager", "ExperienceProviders", "EventOrganizer", "FoodBeverageManager",
];

/**
 * Everything a card reads, and nothing else.
 *
 * `status` and `userId` are not drawn: they are what isPublicListing needs to
 * decide whether the card should exist at all, and leaving them out of the
 * mask would quietly publish the founder's test data.
 */
export const CARD_FIELDS = [
  "businessName", "title", "slug",
  "imageUrls", "coverImage", "coverAspectRatio",
  "customPrice", "pricingUnit", "currency", "priceOnRequest",
  // THE PRICE A STAY ACTUALLY HAS, and the reason twenty cards said
  // "Price on request" above a listing page reading "from ₦80,000".
  //
  // Measured against the live data on 25 Dec 2026, over 107 public
  // listings: 34 carry a customPrice, 46 carry a menu, 7 have genuinely
  // no price of any kind, and the remaining 20 are priced somewhere this
  // mask could not see. Nineteen of those are stays whose rates live in
  // the roomTypesData summary (Jaemul homes, sixteen rooms from
  // ₦135,000; Cherry Luxury Apartment, which the founder opened and
  // found "from £84.36" on) and one is priced on a service tier.
  //
  // listing-price.ts has read all three of these since it was written.
  // It was never the card's rule that was wrong, only what the card was
  // given, which is why this looked like a pricing bug and was a field
  // mask.
  //
  // `country` comes too, because nativeCurrencyOf falls back to it when
  // a listing carries no `currency`, and its fallback after that is GBP:
  // without the country a naira price can be drawn with a pound sign.
  "roomTypesData", "country",
  // Trimmed to bare prices by toCard before any of it reaches a browser,
  // because services alone are 152 KB across the catalogue and a card
  // draws one number from them. See trimPrices.
  "services", "packages",
  // WHAT THE CARD SAYS WHERE THERE IS NO PRICE. Every live café has no
  // price at all and 46 of the 51 have a menu, so noPriceLabel sends a
  // visitor to the menu rather than telling them to ask. Leave these out of
  // the mask and the field is simply absent, hasMenu answers false, and all
  // 51 go back to "Price on request" with nothing to show for it.
  "menuPdfUrl", "menuPhotos", "menu",
  "location", "city", "area",
  "likesCount", "likes", "fireCount",
  "subCategory", "subCategoryLabel",
  "isPromoted", "rating",
  "status", "userId",
] as const;

/** How long a read is good for. The catalogue changes when Scout publishes a
 *  business, which is a handful of times a day, so a visitor seeing a listing
 *  five minutes late costs nothing and a read per visitor costs a great deal. */
export const CATALOGUE_REVALIDATE_SECONDS = 300;

// ── Firestore's typed JSON ──────────────────────────────────────────────────
// The REST API answers in { stringValue } / { mapValue: { fields } } form
// rather than plain JSON, so it has to be unwrapped. Deliberately total: an
// unknown wrapper returns undefined rather than throwing, because one odd
// field on one document must not cost the whole front page.

export type FsValue = Record<string, unknown>;

export function plain(v: FsValue | undefined): unknown {
  if (v == null) return undefined;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) {
    const a = v.arrayValue as { values?: FsValue[] } | undefined;
    return (a?.values ?? []).map(plain);
  }
  if ("mapValue" in v) {
    const m = v.mapValue as { fields?: Record<string, FsValue> } | undefined;
    return Object.fromEntries(Object.entries(m?.fields ?? {}).map(([k, x]) => [k, plain(x)]));
  }
  return undefined;
}

interface FsDoc { name?: string; fields?: Record<string, FsValue> }

/** Read one role's collection. Returns null when the read fails, which is
 *  NOT the same as a role with nothing in it: an outage must not read as an
 *  empty marketplace, which is the rule failure-is-not-empty.test.mjs holds
 *  the rest of the site to. */
async function readRole(role: ListingRole): Promise<Listing[] | null> {
  const mask = CARD_FIELDS.map((f) => `mask.fieldPaths=${f}`).join("&");
  const url = `${BASE}/ads/${role}/documents?pageSize=300&${mask}&key=${KEY}`;
  try {
    const res = await fetch(url, { next: { revalidate: CATALOGUE_REVALIDATE_SECONDS } });
    if (!res.ok) return null;
    const body = (await res.json()) as { documents?: FsDoc[] };
    return (body.documents ?? []).map((d) => {
      const out: Record<string, unknown> = { id: (d.name ?? "").split("/").pop(), role };
      for (const [k, v] of Object.entries(d.fields ?? {})) out[k] = plain(v);
      return out as unknown as Listing;
    });
  } catch {
    return null;
  }
}

/** The first photograph, in the two shapes the data actually uses. */
function firstImage(l: Listing): string | undefined {
  const urls = (l as { imageUrls?: { url?: string }[] }).imageUrls;
  return urls?.[0]?.url || (l as { coverImage?: string }).coverImage || undefined;
}

/**
 * Keep the card's fields and drop the rest of the gallery.
 *
 * Shaped as a `Listing` on purpose rather than as some new CardListing type,
 * so the feed and its cards read it exactly as they read a client-fetched one
 * and nothing downstream had to change. The masonry pair this was written for
 * has since been replaced by src/components/front/Row.tsx, which reads the
 * same shape.
 */
/**
 * A service or package stripped to the only thing a card reads: its price.
 *
 * `services` is 152 KB across the catalogue and `packages` another 27 KB,
 * all of it names, descriptions, durations, day rules and tier labels that
 * the listing page renders and a card never does. priceParts walks exactly
 * two keys of it, `price` and `tiers[].price`, so that is what travels.
 *
 * Shaped as the same structure rather than as a list of numbers, so
 * listing-price.ts keeps its one implementation and nothing had to learn a
 * second input: a trimmed row satisfies PriceableListing as it stands.
 */
function trimPrices(rows: unknown): { price?: unknown; tiers?: { price?: unknown }[] }[] | undefined {
  if (!Array.isArray(rows) || rows.length === 0) return undefined;
  const out = rows.map((r) => {
    const row = (r ?? {}) as { price?: unknown; tiers?: unknown };
    const tiers = Array.isArray(row.tiers)
      ? row.tiers.map((t) => ({ price: (t as { price?: unknown })?.price })).filter((t) => t.price !== undefined)
      : undefined;
    const kept: { price?: unknown; tiers?: { price?: unknown }[] } = {};
    if (row.price !== undefined) kept.price = row.price;
    if (tiers && tiers.length) kept.tiers = tiers;
    return kept;
  });
  // Rows with no price at all are not a price, and an empty object per row
  // is still an array entry the page has to serialise.
  const priced = out.filter((r) => r.price !== undefined || r.tiers);
  return priced.length ? priced : undefined;
}

function toCard(l: Listing): Listing {
  const img = firstImage(l);
  const card = { ...l } as Record<string, unknown>;
  // One URL, not the whole gallery: the other 536 across the catalogue are
  // for the listing page, which fetches the document itself.
  if (img) card.imageUrls = [{ url: img }];
  // THE CARD ASKS WHETHER THERE IS A MENU, never what is on it. A venue with
  // named parts carries its whole structured menu here and a café can carry
  // twenty photographs of its pages; the listing page reads the document
  // itself, so sending either down with the feed is paying for something
  // nothing on this screen renders. One element keeps hasMenu's answer and
  // drops the rest.
  const photos = (l as { menuPhotos?: unknown[] }).menuPhotos;
  if (Array.isArray(photos) && photos.length) card.menuPhotos = [photos[0]];
  const menu = (l as { menu?: unknown[] }).menu;
  if (Array.isArray(menu) && menu.length) card.menu = [true];
  // PRICES ONLY. The mask now asks for services and packages so that the
  // twenty listings priced in them stop saying "Price on request", and
  // priceParts reads two keys out of each row. Sending the rest would put
  // 179 KB of descriptions and day rules into the HTML of a page that
  // prints one number per card.
  const services = trimPrices((l as { services?: unknown }).services);
  if (services) card.services = services; else delete card.services;
  const packages = trimPrices((l as { packages?: unknown }).packages);
  if (packages) card.packages = packages; else delete card.packages;
  return card as unknown as Listing;
}

export interface ServerCatalogue {
  listings: Listing[];
  /** True when a read failed. The page renders LoadError on this rather than
   *  an empty state, because an outage is a fact about us and an empty
   *  marketplace is a fact about the data. */
  failed: boolean;
}

/**
 * The public catalogue, ready to render.
 *
 * Uncapped by design, the same as getPublicCatalogue before it: the feed
 * filters by city, category and search term in the browser, and a sampled
 * read would silently hide places from whoever searched for them.
 */
export async function getCatalogueOnServer(): Promise<ServerCatalogue> {
  const perRole = await Promise.all(ROLE_COLLECTIONS.map(readRole));

  // EVERY ROLE FAILING IS AN OUTAGE. One role failing is a hole in the feed,
  // and it is still worth showing the rest, so the flag is raised either way
  // and the listings that did arrive are kept.
  const failed = perRole.some((r) => r === null);
  const all = perRole.flatMap((r) => r ?? []);

  const listings = all
    .filter((l) => firstImage(l))
    .filter((l) => isPublicListing(l as { id: string; userId?: string; status?: string }))
    .map(toCard);

  return { listings, failed: failed && listings.length === 0 };
}

/**
 * The cities the office has published, for the picker.
 *
 * Read here for the same reason as the catalogue: it was a second round trip
 * from the browser on mount, and the city filter cannot resolve Lekki to
 * Lagos until it arrives, so the first feed a visitor saw was filtered on
 * bare slugs.
 */
export interface ServerCity {
  id: string;
  name: string;
  areas: string[];
  country: string | null;
  categories: string[];
  order: number;
  status: string | null;
}

export async function getCitiesOnServer(): Promise<ServerCity[]> {
  try {
    const res = await fetch(`${BASE}/cities?pageSize=200&key=${KEY}`, {
      next: { revalidate: CATALOGUE_REVALIDATE_SECONDS },
    });
    if (!res.ok) return [];
    const body = (await res.json()) as { documents?: FsDoc[] };
    return (body.documents ?? [])
      .map((d) => {
        const f = Object.fromEntries(
          Object.entries(d.fields ?? {}).map(([k, v]) => [k, plain(v)]),
        ) as Record<string, unknown>;
        const id = (d.name ?? "").split("/").pop() ?? "";
        return {
          id,
          name: (f.name as string) || id,
          areas: Array.isArray(f.areas) ? (f.areas as string[]) : [],
          country: (f.country as string) || null,
          // What is live there. The office keeps this in sync from the
          // listings, so it is read and never derived here.
          categories: Array.isArray(f.categories) ? (f.categories as string[]) : [],
          order: typeof f.order === "number" ? f.order : 99,
          status: (f.status as string) || null,
        };
      })
      // The office's own order, Lagos first. Falling back to name keeps it
      // stable when two share a number, which they do: Bamako and Jos are
      // both 4.
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
  } catch {
    // A missing city list is not an error worth a page for: the filter falls
    // back to whatever the listings themselves say, unfolded.
    return [];
  }
}
