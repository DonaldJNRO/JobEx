// Does this listing match what somebody typed?
//
// Lifted out of /explore, which was otherwise the home page with a search box
// on it. One feed, one rule, and a rule that can be tested rather than one
// buried in a useMemo.
//
// EVERY PART OF THE PLACE IS SEARCHABLE, in both stored shapes. `location` is
// a string on older documents and an object on anything Studio created, and
// the previous version read it only when it was a string: a listing created
// in Studio could not be found by typing its own city.
//
// AND WHAT KIND OF PLACE IT IS, which is the part that was missing and the
// reason the founder typed the box's own placeholder into the box and got
// nothing back. The field says "Stays, food, a barber". Measured against the
// live catalogue on 25 Dec 2026, over 108 cards:
//
//     "Stays"   1 result      "food"   1 result      "barber"   1 result
//
// Each of those three was a chance substring inside somebody's description.
// A search box that names three things it cannot find is worse than one with
// no placeholder at all, because it reads as an empty marketplace rather than
// as a search that does not cover categories.
//
// Two things were absent from the haystack: the CATEGORY ("Stays",
// "Food & Drink") and the SUBCATEGORY ("Apartment", "Barbing Salon",
// "Restaurant"), both of which are the words a person actually types. They
// are what the rows on the front page are named after, so a visitor reading
// "Stays" as a heading and typing it into the box above is doing the most
// reasonable thing available to them.

import { listingPlace } from "./listing-place";
import { categoryLabelOf, subCategoryKey } from "./categories";

export interface SearchSource {
  businessName?: string;
  title?: string;
  description?: string;
  location?: unknown;
  city?: string;
  area?: string;
  /** What the card is filed under. categoryLabelOf turns these into the
   *  words on the row headings: Stays, Experiences, Events, Food & Drink. */
  role?: string | null;
  subCategory?: string | { id?: string; name?: string } | null;
  subCategoryLabel?: string | null;
}

/**
 * The handful of words people type that the data spells differently.
 *
 * Kept deliberately tiny and one-directional. This is not a thesaurus and it
 * must not become one: every entry is a word that is ON THE SCREEN somewhere,
 * typed by somebody who then found nothing.
 *
 * "barber" is in the search box's own placeholder and the data says "Barbing
 * Salon", so a substring match cannot bridge the two. Both of the live barbing
 * listings were unreachable by the word the site itself suggests.
 *
 * "stay" and "food" are not here, because adding the category label to the
 * haystack already answers those properly rather than by aliasing.
 */
const SYNONYMS: Record<string, string> = {
  barber: "barbing",
  barbers: "barbing",
  hairdresser: "barbing salon",
  nails: "nail",
  beauty: "salon spa nail lashes brows facials",
  gym: "fitness",
  drinks: "bar cocktail",
};

/**
 * Case-insensitive substring across the name, the place, the kind of place
 * and the description.
 *
 * Substring rather than prefix, deliberately: somebody looking for a place
 * they half remember types the middle of its name, and a catalogue of a
 * hundred is small enough that the looser match costs nothing and finds more.
 */
export function matchesSearch(listing: SearchSource, term: string): boolean {
  const q = (term || "").trim().toLowerCase();
  if (!q) return true;

  const place = listingPlace(listing as Parameters<typeof listingPlace>[0]);

  // THE RAW LOCATION TOO, WHEN IT IS A STRING, and this is not belt and
  // braces. listingPlace on "Victoria Island, Lagos" returns
  // label: "Victoria Island" and an EMPTY city: it takes the first segment and
  // cannot tell which of the rest is the city. So searching the resolved place
  // alone cannot find that listing by typing "Lagos" — which is the bug
  // /explore's own comment claimed to have fixed, and had not. Found by the
  // test below, not by reading.
  const rawLocation = typeof listing.location === "string" ? listing.location : "";

  // BOTH SUBCATEGORY SHAPES, the same lesson location taught. Newer documents
  // carry a string key, older ones a { id, name } map, and Studio writes a
  // separate subCategoryLabel beside either. Reading one of the three finds
  // some of the catalogue.
  const sub = [
    listing.subCategoryLabel,
    subCategoryKey(listing.subCategory),
    typeof listing.subCategory === "object" ? listing.subCategory?.name : "",
  ]
    .filter(Boolean)
    .join(" ")
    // "event_rental" and "vacation_rental" are stored keys, and nobody types
    // an underscore.
    .replace(/_/g, " ");

  const haystack = [
    listing.businessName,
    listing.title,
    place.label,
    place.city,
    place.area,
    rawLocation,
    listing.city,
    listing.area,
    categoryLabelOf(listing.role, listing.subCategory),
    sub,
    listing.description,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (haystack.includes(q)) return true;

  // ANY WORD OF THE EXPANSION, not all of them. "beauty" covers six kinds of
  // place and a listing is only ever one of them, so requiring all six would
  // match nothing at all. The expansions are written knowing that: each word
  // in one has to be a word you would accept on its own for that query.
  const alias = SYNONYMS[q];
  if (alias) return alias.split(" ").some((w) => haystack.includes(w));

  return false;
}
