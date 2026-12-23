import { collection, getDocs, doc, getDoc, query, limit, where, orderBy, startAt, endAt, documentId } from "firebase/firestore";
import { db } from "./firebase";
import { makeSlug, slugCandidates, slugForListing } from "./slug";
import { listingPlace, type KnownCity } from "./listing-place";
import { CATEGORY_ROLES, categoryOf, categoryLabelOf, type ListingRole } from "./categories";
import { priceParts, priceLine, type MoneyContext as MoneyCtx } from "./listing-price";
import { isPublicListing } from "./listing-public";

export { listingPlace, citiesOf, inCity, parentCity, areaIndexFrom } from "./listing-place";
export type { ListingPlace, CityOption, KnownCity, AreaIndex } from "./listing-place";

// The one role-to-category table. Re-exported so everything that already
// imports from listings.ts keeps working, the same arrangement as listing-place.
export { CATEGORY_ROLES, CATEGORY_LABELS, CATEGORY_IDS, categoryOf, categoryLabelOf, subCategoryKey } from "./categories";
export type { ListingRole } from "./categories";


const ROLE_COLLECTIONS: ListingRole[] = [
  "Landlord", "Host", "HospitalityManager", "ExperienceProviders", "EventOrganizer", "FoodBeverageManager",
];

export interface Listing {
  id: string;
  role: string;
  title?: string;
  businessName?: string;
  description?: string;
  imageUrls?: { url: string }[];
  coverImage?: string;
  /**
   * The cover photo's width over its height, backfilled onto the listings and
   * present on 60 of the 61 live ones.
   *
   * It is what lets the masonry reserve a tile's box BEFORE the image loads,
   * so the page never jumps. The type simply never read it, which is why the
   * website had nothing to size a tile from and the app did.
   */
  coverAspectRatio?: number;
  /**
   * How many people have liked this, denormalised onto the document.
   *
   * 59 of 61 carry one and 58 of those agree exactly with their `likes`
   * subcollection, so a count on a card costs no extra read. Three spellings
   * exist in the wild; see likeCountOf in listing-likes.ts, which also bounds
   * the figure because one listing claims 1,000,002.
   */
  likesCount?: number;
  likes?: number;
  fireCount?: number;
  customPrice?: { price: number; model?: string };
  pricingUnit?: string;
  currency?: string;
  /**
   * TWO SHAPES, AND BOTH ARE REAL. Older documents store a single string,
   * "Rayfield, Jos, Plateau". Anything created through Studio's LocationInput
   * stores the object, and stores MORE of it than this type used to admit:
   * the fields below are LocationData in sabie-studio/src/components/
   * LocationInput.tsx, field for field.
   *
   * Understating a stored shape is not a harmless omission here. The same
   * mistake on `subCategory`, recorded a few lines down, emptied the type pill
   * and the Type row on every listing page, and nothing looked broken while it
   * did. Read this through listingPlace() rather than reaching in.
   */
  location?:
    | string
    | {
        address?: string;
        city?: string;
        area?: string;
        areaSlug?: string;
        state?: string;
        country?: string;
        postalCode?: string;
        name?: string;
        latitude?: number;
        longitude?: number;
        placeId?: string;
      };
  coordinates?: { latitude: number; longitude: number };
  rating?: number;
  subCategory?: string | { id: string; name: string };
  amenities?: string[];
  selectedAmenities?: string[];
  userId?: string;
  businessName_lower?: string;
  status?: string;
  isPromoted?: boolean;
  createdAt?: { seconds: number };
  category?: string;
  viewsCount?: number;
  views?: number;
  // Read these through visitedBySabie() in verified.ts rather than reaching
  // in, so one file decides what the badge means. The reasoning, and the
  // measurement behind requiring both halves, lives there.
  isVerifiedBusiness?: boolean;
  verifiedMethod?: string;
  verificationMethod?: string;
  /**
   * WHAT THE OPERATOR ALREADY TOLD US and the site was not reading. Measured
   * across the 38 public listings: openingHours on 100%, menuPdfUrl on 50%,
   * businessModel and a named rep on about half. Read these through
   * operator-info.ts rather than reaching in, so one file decides what a page
   * may claim from them.
   *
   * phone, whatsapp and instagram are on the documents too and are
   * DELIBERATELY ABSENT from this type. Publishing an operator's direct line
   * turns a marketplace into a directory: the guest rings them, no booking
   * record exists, and the commission that paid for the visit is never
   * earned. Adding them here is a business decision, not a display one.
   */
  openingHours?: Record<string, { open?: string; close?: string; closed?: boolean }> | null;
  menuPdfUrl?: string | null;
  businessModel?: string | null;
  verifiedRepName?: string | null;
  // The human link. Written by admin when a listing is published; absent on
  // every listing created before slugs existed, which listingSlug() covers.
  slug?: string;
  // Already on every ad document and already normalised the way a slug wants
  // it: "abuja", "port-harcourt". Preferred over digging into location.
  citySlug?: string;
  areaSlug?: string;
  listingName?: string;
  // The real shape of subCategory in Firestore is a STRING key
  // ("adventure_outdoor") with the human label in its own field. The object
  // form below it is what this file used to assume, and assuming it is why
  // the type pill and the Type row on the listing page never rendered.
  subCategoryLabel?: string;
  country?: string;
  packages?: { name?: string; price?: number }[];
  services?: { name?: string; price?: number }[];
  /**
   * A STAY'S FROM-PRICE, summarised onto the ad from the roomTypes
   * subcollection by summariseRooms in functions/roomSummary.js.
   *
   * IT IS AN OBJECT, NOT A LIST, and leaving it off this type is why sixteen
   * live hotels and apartments showed "Price on request" on a page that was
   * otherwise fully rendered. It exists only when at least one room is priced,
   * and roomCount counts the priced rooms sharing the cheapest room's
   * currency, so minPrice and currency are already one currency. Read it
   * through priceParts in listing-price.ts rather than reaching in.
   */
  roomTypesData?: {
    minPrice?: number;
    maxPrice?: number;
    currency?: string;
    roomCount?: number;
    maxGuests?: number;
  } | null;
}

// Founder-only dev listings should never surface on the public
// marketing site. Add ad ids or owner uids here to filter them
// out at query time.
// The rule itself lives in listing-public.ts, so the server render can ask
// the same question without loading Firebase. Re-exported here because every
// existing caller imports it from this file.
export { isPublicListing };

// The currency symbols and the native-currency rule moved to listing-price.ts
// so a test can load them without Firebase. Re-exported here so every caller
// keeps one import site, the same arrangement as listing-place and categories.
export { nativeCurrencyOf, symbolForCurrency } from "./listing-price";
export type { MoneyContext, Rates } from "./listing-price";

/** The human label for the listing type. Firestore stores subCategory as a
    string key with the label beside it; the object form is older data. */
export function getListingType(listing: Listing): string {
  if (listing.subCategoryLabel) return listing.subCategoryLabel;
  const sub = listing.subCategory;
  if (!sub) return "";
  if (typeof sub === "string") {
    // "adventure_outdoor" reads as a database key. Make it a phrase.
    return sub.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return sub.name || "";
}

/** The city as a key, so the website and admin build the same slug from the
 *  same word. Safe to feed makeSlug either way, since words() strips the
 *  hyphens anyway, but one definition beats two. */
export function getListingCity(listing: Listing): string {
  return listingPlace(listing).citySlug;
}

/**
 * The slug this listing should be linked by.
 *
 * Falls back to computing one when the document has no `slug` field. Every
 * listing predates slugs, and a link that only works after a backfill has run
 * is a link that does not work. The computed value is the plain-name candidate,
 * which is what the backfill will write for anything without a name collision.
 */
export function listingSlug(listing: Listing): string {
  return slugForListing(listing);
}

export function getListingImage(listing: Listing): string | null {
  if (listing.imageUrls?.length) {
    const first = listing.imageUrls[0];
    return typeof first === "string" ? first : first?.url || null;
  }
  return listing.coverImage || null;
}

/**
 * What a listing costs, in the VISITOR'S money when we know it.
 *
 * The rules live in listing-price.ts, which imports nothing so plain node can
 * load it for currency.test.mjs; this file imports Firebase and cannot be.
 *
 * `money` is optional. A caller without it (a server component, a first
 * render, a failed rate fetch) gets the operator's own price in the operator's
 * own currency, which is always true.
 */
export function getListingPriceParts(
  listing: Listing,
  money?: MoneyCtx,
): { amount: string | null; unit: string; from: boolean } {
  return priceParts(listing, money);
}

/** The one-line version, for callers that want a string. */
export function getListingPrice(listing: Listing, money?: MoneyCtx): string {
  return priceLine(listing, money);
}

/** The one line a card shows. Kept as its own name because that is what every
 *  view calls it, but it is now just the label off listingPlace(). */
// Re-exported so callers have one import site for listing helpers. The
// implementation is a leaf in verified.ts, which imports nothing, so plain
// node can load it for its test; this file imports Firebase and cannot be.
export { visitedBySabie } from "./verified";

export function getListingLocation(listing: Listing): string {
  return listingPlace(listing).label;
}


/**
 * The words on a card. This used to be its own table, and it read
 * HospitalityManager as "Hotels & Restaurants", a category no filter on the
 * site has, so a card said one thing and every filter said another. It now
 * answers from categories.ts like everything else, and falls back to the raw
 * role rather than inventing a label for something unrecognised.
 */
export function getCategoryLabel(role: string): string {
  return categoryLabelOf(role) || role;
}

/**
 * THE WHOLE PUBLIC CATALOGUE, for a page that FILTERS.
 *
 * getFeaturedListings samples: it reads at most
 * ceil(count / 6) * 2 documents PER ROLE, shuffles, and slices to `count`.
 * At count 40 that is 14 per role against 30 food listings, then a random
 * 40 of whatever survived.
 *
 * That is right for a featured strip and WRONG for anything that then
 * narrows by city, because the narrowing runs on a sample. Nita Cocktails
 * is the only listing in Nottingham: it appeared if the sample happened to
 * include it and the city read as empty if it did not. Same for Bamako,
 * Nouakchott and London's two, which is every thin city on the platform.
 *
 * Filtering a sample and calling the result a city is the bug this family
 * keeps repeating: a users list of 200 against a cap of 100 did it, and so
 * did a search that read 100 rows and reported "no results".
 *
 * 63 documents is a trivial read. WHEN THE CATALOGUE OUTGROWS ONE FETCH,
 * this becomes a per-city query rather than a bigger sample, because a
 * bigger sample has exactly the same bug further out.
 */
export async function getPublicCatalogue(): Promise<Listing[]> {
  const all = await getAllListings();
  return all
    .filter((l) => (l as { imageUrls?: unknown[] }).imageUrls?.length || (l as { coverImage?: string }).coverImage)
    .filter(isPublicListing);
}

// Fetch featured listings from all collections
export async function getFeaturedListings(count: number = 12): Promise<Listing[]> {
  const all: Listing[] = [];

  await Promise.all(
    ROLE_COLLECTIONS.map(async (role) => {
      try {
        const ref = collection(db, "ads", role, "documents");
        // Over-fetch per role so the isPublicListing filter can
        // reject test/founder docs without leaving a sparse grid.
        const q = query(ref, limit(Math.ceil(count / ROLE_COLLECTIONS.length) * 2));
        const snap = await getDocs(q);
        snap.forEach((d) => {
          const data = d.data();
          if (data.imageUrls?.length > 0 || data.coverImage) {
            all.push({ id: d.id, ...data, role } as Listing);
          }
        });
      } catch {}
    })
  );

  // Shuffle, filter out founder/test/hidden listings, then trim.
  return all.filter(isPublicListing).sort(() => Math.random() - 0.5).slice(0, count);
}

// Fetch single listing by ID (searches all collections)
export async function getListingById(id: string): Promise<Listing | null> {
  for (const role of ROLE_COLLECTIONS) {
    try {
      const ref = doc(db, "ads", role, "documents", id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        return { id: snap.id, ...snap.data(), role } as Listing;
      }
    } catch {}
  }
  return null;
}

/**
 * A business id from `businesses_index`, which is NOT an ad document id.
 *
 * A BUSINESS IS STORED TWICE AND THE TWO IDS NEVER MATCH. Measured
 * 23 Dec 2026: 128 index documents, 116 carrying an `adId`, and **zero**
 * whose own id equals it. The index id is a composite built from the
 * owner, the role and the name, like
 * `0bty…fgj2_food_beverage_manager_the_ice_cream_factory`, while the ad
 * lives at `ads/<Role>/documents/miZd2EZQVNMw1jm6Czbd`.
 *
 * So `/b/<index id>` answered 404 while `/b/<ad id>` redirected perfectly,
 * on the same business, on the same day. The app shared the index id
 * before 29 Oct 2026, which means every business link shared in that
 * period is still dead in somebody's WhatsApp. This is what brings them
 * back.
 *
 * TRIED AFTER the direct id lookup and BEFORE the prefix guess. The direct
 * hit is cheaper, and an exact match in the index should always beat a
 * fuzzy match on the front of an id.
 *
 * An index entry with no `adId` resolves to nothing, which is correct:
 * twelve of them have no listing behind them at all, and a 404 is the
 * honest answer for a business that is not there.
 */
export async function getListingByBusinessId(id: string): Promise<Listing | null> {
  try {
    const snap = await getDoc(doc(db, "businesses_index", id));
    if (!snap.exists()) return null;
    const adId = String((snap.data() as { adId?: unknown })?.adId ?? "").trim();
    if (!adId) return null;
    return await getListingById(adId);
  } catch {
    return null;
  }
}

/** Every ad document, across all six role collections. Small enough to do
    (thirty-odd listings) and only reached on the fallback paths below. */
export async function getAllListings(): Promise<Listing[]> {
  const all: Listing[] = [];
  await Promise.all(
    ROLE_COLLECTIONS.map(async (role) => {
      try {
        const snap = await getDocs(collection(db, "ads", role, "documents"));
        snap.forEach((d) => all.push({ id: d.id, ...d.data(), role } as Listing));
      } catch {}
    })
  );
  return all;
}

/** Find a listing by its stored `slug` field. */
export async function getListingBySlug(slug: string): Promise<Listing | null> {
  for (const role of ROLE_COLLECTIONS) {
    try {
      const ref = collection(db, "ads", role, "documents");
      const snap = await getDocs(query(ref, where("slug", "==", slug), limit(1)));
      if (!snap.empty) {
        const d = snap.docs[0];
        return { id: d.id, ...d.data(), role } as Listing;
      }
    } catch {}
  }
  return null;
}

/**
 * Find a listing whose document id STARTS WITH this.
 *
 * This is what /listing/ARH actually is. There has never been a short-code
 * field anywhere in the platform; Arrows Den's document id is
 * ARHiIBWZVpKyhuzO8dqk, and "ARH" is the front of it, from a link that got
 * truncated somewhere between the address bar and the person reading it.
 * Rather than tell the founder his link was never real, resolve the prefix.
 *
 * Ambiguity returns nothing rather than guessing: sending someone to the wrong
 * business is worse than sending them to a page that says it cannot find it.
 */
export async function getListingByIdPrefix(prefix: string): Promise<Listing | null> {
  const hits: Listing[] = [];
  await Promise.all(
    ROLE_COLLECTIONS.map(async (role) => {
      try {
        const ref = collection(db, "ads", role, "documents");
        // \uf8ff is the last character Firestore will sort, so startAt/endAt
        // over the document id is a prefix scan.
        const snap = await getDocs(
          query(ref, orderBy(documentId()), startAt(prefix), endAt(prefix + "\uf8ff"), limit(2))
        );
        snap.forEach((d) => hits.push({ id: d.id, ...d.data(), role } as Listing));
      } catch {}
    })
  );
  return hits.length === 1 ? hits[0] : null;
}

export interface ResolvedListing {
  listing: Listing;
  /** The slug this listing should live at. */
  slug: string;
  /** Was the URL already the canonical one, or should we redirect? */
  canonical: boolean;
}

/**
 * Turn whatever is in /listing/[id] into a listing and the URL it belongs at.
 *
 * Four things can arrive here and all four have to work, because all four are
 * already in the wild: a slug, a Firebase document id, a truncated document id,
 * and a slug shaped like an older guess at one ("central-park-abuja" when the
 * listing settled on "central-park"). Only the first is canonical; the rest
 * resolve and then redirect, so a link an operator printed keeps working while
 * the address bar quietly corrects itself.
 */
export async function resolveListing(param: string): Promise<ResolvedListing | null> {
  const value = decodeURIComponent(String(param || "")).trim();
  if (!value) return null;

  const found = async (listing: Listing | null, wasCanonical = false) =>
    listing ? { listing, slug: listingSlug(listing), canonical: wasCanonical } : null;

  // A ONE WORD NAME IS STILL A NAME.
  //
  // looksLikeSlug requires a hyphen: /^[a-z0-9]+(?:-[a-z0-9]+)+$/, with a `+`
  // on the group. So "naileditbyd" and "teedeluxelash" were not treated as
  // slugs at all. They fell through to the document id lookups, which of
  // course did not match either, and the page rendered "Listing not found"
  // while generateMetadata returned {} and the share card showed the Sabię
  // homepage. Seven live listings were unreachable this way: Naileditbyd,
  // Teedeluxelash, Simmer, Orllycooks, Kruiseyard, Varlaine and Kapadoccia.
  //
  // Tested here rather than by changing looksLikeSlug, because slug.ts is a
  // verbatim copy in four repos and that function is also what the WRITERS
  // use to validate; loosening it there is a bigger decision than fixing a
  // lookup. Here `*` instead of `+` simply means a single word may be a slug.
  const slugShaped = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

  if (slugShaped) {
    const stored = await getListingBySlug(value);
    if (stored) return found(stored, true);

    // Nothing has this slug stored. Either the backfill has not run yet, or
    // this is a candidate the listing did not end up keeping. Recompute every
    // listing's candidates and see whose it is. This path disappears on its own
    // once slugs are written: the indexed query above answers first.
    const all = await getAllListings();
    const match = all.find((l) =>
      slugCandidates(l.businessName || l.listingName || l.title || "", getListingCity(l)).includes(value)
    );
    if (match) return found(match, listingSlug(match) === value);
    // AND FALL THROUGH rather than giving up. Accepting a single word as
    // slug shaped means an all lowercase document id now takes this branch
    // too, and it must still resolve as an id.
  }

  const byId = await getListingById(value);
  if (byId) return found(byId);

  // The id the app shared before 29 Oct 2026. See getListingByBusinessId.
  const byBusiness = await getListingByBusinessId(value);
  if (byBusiness) return found(byBusiness);

  return found(await getListingByIdPrefix(value));
}

// Fetch listings by category
export async function getListingsByCategory(category: string, count: number = 20): Promise<Listing[]> {
  // The collections a category can be found in, which is not the same as what
  // it is made of: a Host listing marked event_rental is an Event. So the
  // query reads the roles that COULD hold it and categoryOf() decides each
  // listing, rather than the collection deciding for it.
  const roles = CATEGORY_ROLES[category] || ROLE_COLLECTIONS;
  const wanted = CATEGORY_ROLES[category] ? category : "";
  const all: Listing[] = [];

  await Promise.all(
    roles.map(async (role) => {
      try {
        const ref = collection(db, "ads", role, "documents");
        // Over-fetch so the isPublicListing filter has room to reject
        // founder-test/hidden docs before we trim to count.
        const q = query(ref, limit(count * 2));
        const snap = await getDocs(q);
        snap.forEach((d) => {
          const data = d.data();
          if (data.imageUrls?.length > 0 || data.coverImage) {
            all.push({ id: d.id, ...data, role } as Listing);
          }
        });
      } catch {}
    })
  );

  return all
    .filter(isPublicListing)
    .filter((l) => !wanted || categoryOf(l.role, l.subCategory) === wanted)
    .slice(0, count);
}

/**
 * The shared `cities` collection, the same source Scout's area picker and
 * admin read. The website had never read it, which is why an area recorded in
 * a city field had nothing to be checked against and showed up as its own city.
 *
 * Failure is not an error here. With no list the filter behaves exactly as it
 * did before: it offers whatever the listings say, unfolded. Worth having, not
 * worth blocking a page for.
 */
export async function getKnownCities(): Promise<KnownCity[]> {
  try {
    const snap = await getDocs(collection(db, "cities"));
    return snap.docs.map((d) => {
      const data = d.data() as {
        name?: string; areas?: unknown; country?: string;
        categories?: unknown; order?: number; status?: string;
      };
      return {
        id: d.id,
        name: data.name || d.id,
        areas: Array.isArray(data.areas) ? (data.areas as string[]) : [],
        country: data.country || null,
        // What is live there. The office keeps this in sync from the
        // listings, so it is read and never derived here.
        categories: Array.isArray(data.categories) ? (data.categories as string[]) : [],
        order: typeof data.order === "number" ? data.order : 99,
        status: data.status || null,
      };
    })
      // The office's own order, Lagos first. Falling back to name keeps it
      // stable when two share a number, which they do: Bamako and Jos are
      // both 4.
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}
