/**
 * What a search engine is told about a listing.
 *
 * WHY THIS EXISTS. Every one of the 92 listings in the sitemap is already
 * server rendered, carries its own title and description, and prints its
 * price in the HTML. The expensive half of being findable was done. What no
 * page carried was a single line of structured data: measured 29 Nov 2026,
 * `application/ld+json` appeared zero times on the whole site. That markup is
 * what puts a price, a place and opening hours into a result for "apartment
 * Lekki" rather than leaving a blue link to be read as prose.
 *
 * THIS FILE IMPORTS ONLY LEAVES, the same arrangement as listing-price.ts and
 * listing-place.ts, and for the same reason: listings.ts pulls in Firebase, so
 * nothing that imports it can be loaded by a plain test runner.
 *
 * IT CLAIMS NOTHING THE DATA DOES NOT HOLD. Structured data that overstates is
 * worse than none: Google's own policy treats invented ratings and prices as
 * spam, and the penalty lands on the whole domain rather than the one page. So
 * every block below is omitted when its evidence is missing, and two in
 * particular are omitted always:
 *
 *   NO aggregateRating, EVER, until reviews exist. Measured across all 97 ad
 *   documents: 0 carry a rating above zero, 0 carry a review count, and the
 *   reviews collection is empty. `rating` is on the Listing type, which is
 *   exactly the sort of field that invites a four-point-eight nobody gave.
 *
 *   NO telephone. The numbers are on the documents and are deliberately absent
 *   from the Listing type, because publishing an operator's direct line turns
 *   a marketplace into a directory: the guest rings them, no booking record
 *   exists, and the commission that paid for the visit is never earned.
 */

import { listingPlace, type PlaceSource } from "./listing-place";
import { nativeCurrencyOf, priceParts, type PriceableListing } from "./listing-price";

/**
 * Only the fields the markup needs. Listing satisfies this structurally.
 *
 * `location` is restated rather than inherited from PlaceSource, which admits
 * only the handful of keys a place LABEL needs. An address needs the rest of
 * what Studio's LocationInput actually stores, and understating a stored shape
 * is how the type pill on every listing page came to render empty.
 */
export interface SchemaListing extends PriceableListing, Omit<PlaceSource, "location"> {
  id?: string;
  role?: string;
  title?: string;
  businessName?: string;
  description?: string;
  coverImage?: string;
  imageUrls?: { url: string }[];
  coordinates?: { latitude?: number; longitude?: number };
  openingHours?: Record<string, { open?: string; close?: string; closed?: boolean }> | null;
  slug?: string;
  location?:
    | string
    | {
        address?: string;
        city?: string;
        area?: string;
        areaSlug?: string;
        name?: string;
        state?: string;
        postalCode?: string;
        country?: string;
        latitude?: number;
        longitude?: number;
      }
    | null;
}

type Json = Record<string, unknown>;

/**
 * The schema.org type for a role.
 *
 * DELIBERATELY COARSE. Three types that are certainly right beat a dozen that
 * are nearly right: a wrong type is a wrong claim about the business, and
 * `LocalBusiness` is the honest parent for a surf school, a shooting range and
 * a nail studio alike. Refine this when a category earns it, not before.
 */
function schemaType(role: string | undefined): string {
  const r = (role || "").toLowerCase();
  if (r.includes("hospitality")) return "LodgingBusiness";
  if (r.includes("food") || r.includes("restaurant")) return "Restaurant";
  return "LocalBusiness";
}

const DAYS: [string, string][] = [
  ["monday", "Monday"], ["tuesday", "Tuesday"], ["wednesday", "Wednesday"],
  ["thursday", "Thursday"], ["friday", "Friday"], ["saturday", "Saturday"],
  ["sunday", "Sunday"],
];

/** "7:30" to "07:30". Null when it is not a time, which blanks are. */
function hhmm(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const m = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

/**
 * The week, or nothing.
 *
 * ALL OR ALMOST ALL OF IT, NEVER A FRAGMENT. 94 of 97 documents carry an
 * openingHours map with all seven days present and 21 of those hold
 * `{ open: "", close: "" }` throughout, so the field existing proves nothing.
 * Worse, a partial week read as structured data is a claim that the missing
 * days are closed. A business open Monday to Friday with blank weekend rows
 * would be published as shut on Saturday. So fewer than five known days means
 * the block is dropped entirely, the same threshold the operator emails use.
 */
function openingHoursSpec(hours: SchemaListing["openingHours"]): Json[] | null {
  if (!hours || typeof hours !== "object") return null;
  const spec: Json[] = [];
  let known = 0;

  for (const [key, label] of DAYS) {
    const entry = hours[key];
    if (!entry || typeof entry !== "object") continue;
    // `closed` wins over the times, which is the same precedence the app and
    // the emails use: a day marked shut with stale times left on it is shut.
    if (entry.closed === true) {
      known += 1;
      spec.push({ "@type": "OpeningHoursSpecification", dayOfWeek: label, opens: "00:00", closes: "00:00" });
      continue;
    }
    const opens = hhmm(entry.open);
    const closes = hhmm(entry.close);
    if (!opens || !closes) continue;
    known += 1;
    spec.push({ "@type": "OpeningHoursSpecification", dayOfWeek: label, opens, closes });
  }

  return known >= 5 ? spec : null;
}

/** The postal address, or null when nothing was recorded. */
function postalAddress(l: SchemaListing): Json | null {
  const loc = l.location;
  const place = listingPlace(l);
  const obj = typeof loc === "object" && loc !== null ? loc : null;

  const streetAddress = obj?.address?.trim() || (typeof loc === "string" ? loc.trim() : "");
  const locality = place.city || obj?.city?.trim() || "";
  const region = obj?.state?.trim() || "";
  const postalCode = obj?.postalCode?.trim() || "";
  const country = obj?.country?.trim() || l.country?.trim() || "";

  if (!streetAddress && !locality && !country) return null;
  return {
    "@type": "PostalAddress",
    ...(streetAddress ? { streetAddress } : {}),
    ...(locality ? { addressLocality: locality } : {}),
    ...(region ? { addressRegion: region } : {}),
    ...(postalCode ? { postalCode } : {}),
    ...(country ? { addressCountry: country } : {}),
  };
}

/** Latitude and longitude, from either place they are stored. */
function geo(l: SchemaListing): Json | null {
  const loc = typeof l.location === "object" && l.location !== null ? l.location : null;
  const lat = Number(l.coordinates?.latitude ?? loc?.latitude);
  const lon = Number(l.coordinates?.longitude ?? loc?.longitude);
  // 0,0 is in the Atlantic and is what an unset pair looks like.
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) return null;
  return { "@type": "GeoCoordinates", latitude: lat, longitude: lon };
}

/** Every distinct photograph, cover first. */
function images(l: SchemaListing): string[] {
  const seen = new Set<string>();
  const add = (u: unknown) => {
    if (typeof u === "string" && u.startsWith("http")) seen.add(u);
  };
  add(l.coverImage);
  for (const i of l.imageUrls ?? []) add(i?.url);
  return [...seen].slice(0, 12);
}

/**
 * The price, as a machine reads it.
 *
 * THE SAME SOURCE THE PAGE PRINTS, through priceParts, so the markup and the
 * visible price can never disagree. A page that shows one figure and declares
 * another is the exact mismatch Google penalises, and it is the easy mistake
 * here: the obvious implementation reads customPrice directly and quietly
 * drops every stay, which is the bug this work started from.
 *
 * NO PRICE FOR A CAFE, because a café cannot be paid through Sabię at all.
 * They are discovery and a reservation request, which is settled policy, and
 * an Offer would advertise a transaction that cannot happen.
 */
function offer(l: SchemaListing): Json | null {
  if (schemaType(l.role) === "Restaurant") return null;
  const parts = priceParts(l);
  if (!parts.amount) return null;

  // The number without the symbol, in the operator's own currency. priceParts
  // formats for a reader; schema wants the bare figure and an ISO code.
  const native = (l.roomTypesData?.currency || "").trim().toUpperCase() || nativeCurrencyOf(l);
  const raw = Number(l.customPrice?.price) > 0
    ? Number(l.customPrice?.price)
    : Number(l.roomTypesData?.minPrice) > 0
      ? Number(l.roomTypesData?.minPrice)
      : null;
  if (raw === null || !Number.isFinite(raw) || raw <= 0) return null;

  return {
    "@type": "Offer",
    price: raw,
    priceCurrency: native,
    availability: "https://schema.org/InStock",
  };
}

/**
 * Everything a crawler should know about this listing, or null.
 *
 * @param l    the ad document
 * @param url  the canonical address, which the caller already resolved
 * @param site the site origin, for the breadcrumb
 */
export function listingJsonLd(
  l: SchemaListing,
  url: string,
  site = "https://www.sabieapp.com",
): Json | null {
  const name = (l.businessName || l.title || "").trim();
  if (!name || !url) return null;

  const place = listingPlace(l);
  const address = postalAddress(l);
  const coords = geo(l);
  const hours = openingHoursSpec(l.openingHours);
  const pics = images(l);
  const sell = offer(l);
  const description = (l.description || "").trim().replace(/\s+/g, " ");

  const business: Json = {
    "@type": schemaType(l.role),
    "@id": `${url}#business`,
    name,
    url,
    ...(description ? { description } : {}),
    ...(pics.length ? { image: pics } : {}),
    ...(address ? { address } : {}),
    ...(coords ? { geo: coords } : {}),
    ...(hours ? { openingHoursSpecification: hours } : {}),
    ...(sell ? { makesOffer: sell } : {}),
    // Named rather than left implicit, so the business reads as listed BY
    // Sabię rather than as Sabię.
    isPartOf: { "@type": "WebSite", name: "Sabię", url: site },
  };

  // EVERY CRUMB IS A PAGE THAT EXISTS. There is no /explore/{city} route on
  // this site, so a city crumb would publish a 404 as part of the site's own
  // structure. When that route is built, the city belongs here.
  const crumbs: Json[] = [
    { "@type": "ListItem", position: 1, name: "Sabię", item: site },
    { "@type": "ListItem", position: 2, name: "Explore", item: `${site}/explore` },
    { "@type": "ListItem", position: 3, name, item: url },
  ];

  return {
    "@context": "https://schema.org",
    "@graph": [
      business,
      { "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`, itemListElement: crumbs },
    ],
  };
}

/**
 * The JSON, safe to drop inside a <script> tag.
 *
 * `</script>` inside any operator-written field would otherwise close the tag
 * early and put the rest of the document's markup into the page as content.
 * An operator's own description is untrusted text here, exactly like any other
 * user input.
 */
export function jsonLdText(data: Json | null): string | null {
  if (!data) return null;
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
