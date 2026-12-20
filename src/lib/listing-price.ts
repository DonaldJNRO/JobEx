/**
 * What a listing costs, and in whose money.
 *
 * THIS FILE IMPORTS NOTHING, the same arrangement as categories.ts, slug.ts,
 * listing-place.ts and verified.ts, and for the same reason: listings.ts pulls in Firebase, so a test could not
 * load this through it. As a leaf, plain node can.
 *
 * WHY THE CONVERSION LIVES IN ONE PLACE. Four surfaces draw a price (the card,
 * the row, the listing page, the booking form) and they used to format it four
 * ways, with a comment in listings.ts saying locale conversion was "a future
 * add". That is how a visitor in London came to browse Lagos listings priced in
 * naira with no way to tell what anything cost. One function converts, so all
 * four agree, and the app and the web agree too because display-price.ts is a
 * verbatim copy of the app's rule.
 *
 * THE RULE THAT MATTERS, quoted from the app: "Rates not in yet: show native
 * only (don't lie)." Every failure path here falls back to the operator's own
 * price in the operator's own currency, which is always true. A missing rate is
 * never a reason to show a zero, a dash, or a guess.
 */

export type Rates = Record<string, number>;

/** Only the fields a price needs. Listing satisfies this structurally. */
export interface PriceableListing {
  customPrice?: { price?: number; model?: string } | null;
  /** The three menu shapes, so the no-price line can say "See the menu"
   *  rather than send a visitor off to ask. See noPriceLabel below. */
  menuPdfUrl?: string | null;
  menuPhotos?: unknown[] | null;
  menu?: unknown[] | null;
  pricingUnit?: string;
  currency?: string;
  country?: string;
  /**
   * A STAY'S PRICE, and the reason sixteen hotels said "Price on request".
   *
   * This is a SUMMARY OBJECT, not a list, written by summariseRooms in
   * functions/roomSummary.js from the roomTypes subcollection. It exists only
   * when at least one room is priced, and `roomCount` is the number of priced
   * rooms sharing the cheapest room's currency, so minPrice and currency are
   * already one currency and safe to print.
   *
   * Measured 29 Nov 2026: sixteen live listings carry real room rates from
   * ₦60,000 to ₦180,000 and showed no price at all on this website, because
   * the only price read here was customPrice. Casa Gracia at ₦180,000 a
   * night, Jaemul homes with ten rooms, the whole apartment catalogue.
   */
  roomTypesData?: {
    minPrice?: number;
    maxPrice?: number;
    currency?: string;
    roomCount?: number;
  } | null;
  services?: { price?: unknown; tiers?: { price?: unknown }[] }[];
  packages?: { price?: unknown; tiers?: { price?: unknown }[] }[];
}

/** A positive finite number, or null. Never NaN, never a string. */
function pos(v: unknown): number | null {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Every price on the services and packages, rows and tiers alike.
 *
 * Split out of hasRange so the amount and the "from" flag are read from the
 * same traversal. They were two separate reads of the same data, which is the
 * arrangement where one learns about tiers and the other does not.
 */
function rowPrices(l: PriceableListing): number[] {
  const out: number[] = [];
  for (const r of [...(l.services ?? []), ...(l.packages ?? [])]) {
    const own = pos(r?.price);
    if (own !== null) out.push(own);
    // PRICED ON THE TIER, NOT THE ROW. 25 of the 26 listings that have
    // services leave the row price undefined and put the figure on a tier,
    // which is what anything Scout captured does.
    for (const t of r?.tiers ?? []) {
      const tn = pos(t?.price);
      if (tn !== null) out.push(tn);
    }
  }
  return out;
}

/**
 * The cheapest thing this listing actually sells, and in which money.
 *
 * ORDER MATTERS AND IS NOT ARBITRARY. It is serviceFor's order in
 * functions/bookingDecision.js: the operator's own headline first, then the
 * rooms, then the cheapest item. The headline wins because an operator who
 * typed one meant it to be the number on the card.
 *
 * A ROOM CARRIES ITS OWN CURRENCY, which is why this returns one rather than
 * leaving the caller to read `listing.currency`. Four live listings are not
 * in naira, in Mauritania, Mali and London, and a room summary states the
 * currency its own figures are in.
 */
function sourcePrice(
  l: PriceableListing,
): { amount: number; currency?: string; unit?: string; range: boolean } | null {
  // DISTINCT prices, not how many rows there are. Two services at the same
  // price is one price, and saying "from" about it invents a range the
  // operator does not offer.
  const own = pos(l.customPrice?.price);
  if (own !== null) return { amount: own, range: hasRange(l) };

  const rt = l.roomTypesData;
  if (rt && typeof rt === "object") {
    const min = pos(rt.minPrice);
    if (min !== null) {
      const max = pos(rt.maxPrice);
      return {
        amount: min,
        currency: rt.currency,
        unit: "per night",
        range: (max !== null && max > min) || (pos(rt.roomCount) ?? 1) > 1,
      };
    }
  }

  const rows = rowPrices(l);
  if (rows.length) {
    return { amount: Math.min(...rows), range: new Set(rows).size > 1 };
  }
  return null;
}

/** What the visitor's own money is, when we can be sure of it. */
export interface MoneyContext {
  rates: Rates | null;
  ready: boolean;
  /** ISO code for the visitor's region, or "" when unknown. */
  to?: string;
}

// Keyed by ISO 4217. Falls back to the raw code, which is safer than showing
// a dollar sign for a currency we have no symbol for.
const CURRENCY_SYMBOLS: Record<string, string> = {
  GBP: "£", USD: "$", EUR: "€", NGN: "₦", ZAR: "R",
  GHS: "GH₵", KES: "KSh", UGX: "USh", TZS: "TSh",
  RWF: "RWF", XOF: "CFA", XAF: "FCFA", MAD: "DH",
  EGP: "E£", ETB: "Br", CAD: "C$", AUD: "A$", JPY: "¥",
  INR: "₹", CNY: "¥", MRU: "UM",
};

export function symbolForCurrency(code: string): string {
  return CURRENCY_SYMBOLS[code] || code + " ";
}

/**
 * WHICH CURRENCY THE OPERATOR ACTUALLY PRICED IN.
 *
 * This picks the CODE a conversion divides by, and symbolForCurrency picks the
 * SYMBOL drawn beside it. They are driven off the same value here on purpose:
 * when they were two independent decisions, the failure mode was a naira sign
 * against a number converted out of pounds. Nothing errors, nothing looks
 * broken, and the figure is wrong by a factor of about 1,760.
 *
 * 82% of public listings carry `currency`. The rest fall back to `country`,
 * which is written two ways in the real data ("Nigeria" and "GB") because two
 * different tools wrote it, so both shapes are handled rather than assumed.
 */
export function nativeCurrencyOf(listing: PriceableListing): string {
  const code = listing.currency?.toUpperCase();
  if (code) return code;
  const country = (listing.country || "").toLowerCase().trim();
  if (country.includes("nigeria") || country === "ng") return "NGN";
  if (country.includes("united kingdom") || country === "gb" || country === "uk") return "GBP";
  if (country.includes("mali") || country.includes("senegal")) return "XOF";
  if (country.includes("mauritania")) return "MRU";
  // The platform default, and the base the rates are quoted in.
  return "GBP";
}

/**
 * The price a visitor sees, and the unit beneath it.
 *
 * `money` is optional: a caller with no rates (a server component, a failed
 * fetch, a first render) gets the operator's own price.
 */
/**
 * Does this listing sell more than one thing at more than one price?
 *
 * If it does, the headline is the CHEAPEST of them and saying so is the
 * difference between a price and a lie. Naileditbyd showed "£2", which is her
 * gel on natural toes converted out of 4,000 naira: true, and read by anybody
 * glancing at the card as what a set of nails costs, when her acrylics start
 * at 17,000. Airbnb never prints a bare number for the same reason.
 */
/**
 * Whether this listing sells more than one thing, so the price says "from".
 *
 * Now reads the SAME traversal the amount does, via rowPrices. A gate fee of
 * ₦300 read as the price of the whole place when the row price alone was
 * read, which the app fixed in GridCard.js:407 and the note there says it
 * reached three separate surfaces.
 */
function hasRange(l: PriceableListing): boolean {
  return new Set(rowPrices(l)).size > 1;
}

export function priceParts(
  listing: PriceableListing,
  money?: MoneyContext,
): { amount: string | null; unit: string; from: boolean } {
  // NOT A PRICE, and it must not be typeset as one. One real listing carries
  // {price: 0}, which would otherwise render "£0" and read as free.
  const source = sourcePrice(listing);
  if (!source) return { amount: null, unit: "", from: false };
  const price = source.amount;

  // The room summary's own currency wins over the listing's when the price
  // came from a room, because that is the currency those figures are in.
  const native = (source.currency || "").trim().toUpperCase()
    || nativeCurrencyOf(listing);
  const target = money?.to || "";
  let amount = `${symbolForCurrency(native)}${price.toLocaleString("en-US")}`;

  // CONVERT ONLY WHEN EVERY PART IS KNOWN, and invent nothing when it is not.
  //
  // The arithmetic is the same as buildDisplayPrice in display-price.ts, which
  // is itself a verbatim copy of the app's rule: divide out of the source
  // currency into the GBP base, multiply into the target. It is repeated here
  // rather than imported so this file stays a leaf that imports NOTHING, which
  // is what lets plain node load it for its test. display-price.ts remains the
  // canonical statement of the rule and the currency.test.mjs cases pin this
  // copy to the same answers.
  if (money?.ready && money.rates && target && target !== native) {
    const fromRate = native === "GBP" ? 1 : money.rates[native];
    const toRate = target === "GBP" ? 1 : money.rates[target];
    // A MISSING RATE IS NOT A ZERO. Without this guard the division yields
    // NaN or Infinity and the page prints "£NaN" or a wildly wrong figure,
    // both of which look like real prices.
    if (fromRate && toRate && Number.isFinite(fromRate) && Number.isFinite(toRate)) {
      const converted = (price / fromRate) * toRate;
      // PENCE MATTER WHEN THE NUMBER IS SMALL. Rounding to whole units turned
      // Rayfield Resort's ₦300 gate fee into "from £0", which reads as free
      // and is the worst thing a price can say. Under 100 of the target
      // currency it keeps two decimals; above that they are noise beside a
      // thousands separator. Same rule as the app's formatConvertedAmount.
      const decimals = Math.abs(converted) < 100 ? 2 : 0;
      amount = `${symbolForCurrency(target)}${converted.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}`;
    }
  }

  // A room is a night, and it says so without needing pricingUnit, which a
  // Scout published stay does not carry.
  const from = source.range;
  if (source.unit) return { amount, unit: source.unit, from };

  const raw = `${listing.pricingUnit || ""} ${listing.customPrice?.model || ""}`.toLowerCase();
  if (raw.includes("night")) return { amount, unit: "per night", from };
  if (raw.includes("person") || raw.includes("guest")) return { amount, unit: "per person", from };
  if (raw.includes("ticket")) return { amount, unit: "per ticket", from };
  if (raw.includes("hour")) return { amount, unit: "per hour", from };
  if (raw.includes("day")) return { amount, unit: "per day", from };
  return { amount, unit: "", from };
}

/** The one-line version, for callers that want a string. */
export function priceLine(listing: PriceableListing, money?: MoneyContext): string {
  const { amount, unit, from } = priceParts(listing, money);
  // "Contact host" was wrong twice over: host is Airbnb's word and Sabię's is
  // operator, and it sat in the price slot at price weight, so it read as a
  // price. This says what it is — and for a place with a menu, what it says
  // is look at the menu, because there is no price to request. noPriceLabel
  // carries the reasoning.
  if (!amount) return noPriceLabel(listing);
  // "FROM" HERE TOO, OR THE TWO SURFACES ARGUE. The grid card already says
  // "from £3" and the listing page said a bare "₦4,000" at triple the size,
  // directly above a list of services with their own prices. A visitor could
  // not tell whether the big number was the price of something or the
  // cheapest of everything.
  const head = from ? `from ${amount}` : amount;
  return unit ? `${head} ${unit}` : head;
}

/**
 * Whether this place has a menu a visitor can actually look at.
 *
 * Three shapes, all of them real in the data on 20 December: a PDF the rep
 * photographed and uploaded (33 of the 51 live cafés), photographs of the
 * pages (20), and the structured sections publish builds for a venue with
 * named parts (1).
 */
export function hasMenu(l: {
  menuPdfUrl?: string | null;
  menuPhotos?: unknown[] | null;
  menu?: unknown[] | null;
}): boolean {
  if (String(l?.menuPdfUrl ?? "").trim()) return true;
  if (Array.isArray(l?.menuPhotos) && l.menuPhotos.length > 0) return true;
  if (Array.isArray(l?.menu) && l.menu.length > 0) return true;
  return false;
}

/**
 * What goes where the price goes, when there is no price.
 *
 * EVERY CAFÉ ON THE SITE SAID "PRICE ON REQUEST", and it was telling people
 * to go and ask for something that is already on the listing.
 *
 * Checked against the live data: all 51 publicly visible Food & Drink
 * listings carry no price at all. Not in customPrice, not in a service
 * tier, not in a menu item. That is not a bug in the card and it is not
 * going to be fixed by reading a different field, because the figure is
 * genuinely not there: Sabię does not take payment for a plate of food, so
 * publish never writes a headline price for one (scoutListingDraft.js says
 * it plainly, "F&B is never payable on Sabię").
 *
 * But 46 of those 51 DO carry a menu, and the listing page already renders
 * it. So the card was the only thing in the chain that did not know, and
 * "Price on request" was both the least useful thing it could say and an
 * instruction to do something unnecessary.
 *
 * The five with no menu keep the old words, because for them it is still
 * true.
 *
 * Deliberately not keyed on the category. A thing with a menu is a thing
 * whose prices you read off the menu, whatever collection it came out of,
 * and an experience with neither a price nor a menu should still say so.
 */
export function noPriceLabel(l: {
  menuPdfUrl?: string | null;
  menuPhotos?: unknown[] | null;
  menu?: unknown[] | null;
}): string {
  return hasMenu(l) ? "See the menu" : "Price on request";
}
