// Which city somebody chose, in one place, because two places disagreed.
//
// WHAT WENT WRONG, and it was mine, on the same day. The front page learned
// to open on Lagos and remember the choice, and it stored "everywhere" as the
// sentinel `__all__` rather than by clearing the key, deliberately: a missing
// key cannot tell "never chose" apart from "chose everything", and on the
// front page a missing key means Lagos.
//
// The account page had been writing the same key for longer and did the
// opposite, `removeItem` for Everywhere. So somebody choosing Everywhere in
// their account went back to the home page and was put in Lagos, with the
// account page still showing Everywhere selected. Two surfaces, one key, two
// meanings, and nothing to notice it: both halves read correct on their own.
//
// So the key, the sentinel and both operations live here and neither surface
// spells them again. city-choice.test.mjs holds the two to this file.
//
// Imports nothing, like listing-price.ts and categories.ts, so a test can
// load it with plain node.

/** Where the choice is kept. The app's feed uses the same key. */
export const CITY_KEY = "sabie.city";

/**
 * A deliberate "all of them", stored rather than absent.
 *
 * Absent means nobody has chosen yet, which is what lets the front page open
 * on Lagos for a first visit without overriding somebody who asked to see
 * everything. Those are different states and a cleared key cannot hold both.
 */
export const EVERYWHERE = "__all__";

/**
 * The stored choice: a city id, null for everywhere, or undefined for
 * "has not chosen", which the caller is free to turn into its own default.
 *
 * Reads are wrapped because localStorage throws in a private window rather
 * than returning null, and a settings read must never take a page down.
 */
export function readCity(): string | null | undefined {
  try {
    const raw = window.localStorage.getItem(CITY_KEY);
    if (raw === EVERYWHERE) return null;
    return raw || undefined;
  } catch {
    return undefined;
  }
}

/** Keep a choice. null is everywhere, and is stored, not cleared. */
export function writeCity(id: string | null): void {
  try {
    window.localStorage.setItem(CITY_KEY, id ?? EVERYWHERE);
  } catch {
    // Not being able to remember is not a reason to not change the feed.
  }
}
