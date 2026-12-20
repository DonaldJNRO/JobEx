/**
 * Which listings a stranger is allowed to see.
 *
 * Pulled out of listings.ts so that something can ask this question WITHOUT
 * loading Firebase. listings.ts imports ./firebase, which calls initializeApp
 * at module load and builds an auth, a storage and a functions handle as a
 * side effect. That is right for the browser, where the page needs all of it
 * anyway, and wrong for a server render that only wants to know whether a
 * document belongs on the front page.
 *
 * Same arrangement as listing-place.ts, listing-price.ts and categories.ts:
 * the rule lives in a leaf module and listings.ts re-exports it, so every
 * existing import site keeps working and there is still only one copy of the
 * rule.
 */

/** The founder's own test listing, by id. */
const FOUNDER_TEST_IDS = new Set(["founder_test_hospitality"]);

/** Donald's uid. The founder dev account: everything it posts is test data. */
const FOUNDER_UIDS = new Set(["dYJAiyJCVQWzW13IWfGEpM1JQJE2"]);

/** The fields this rule reads, and nothing else. Deliberately not `Listing`:
 *  the server reads a trimmed document and must be able to ask the same
 *  question of it. */
export interface PublicCheckable {
  id: string;
  userId?: string;
  status?: string;
}

export function isPublicListing(l: PublicCheckable): boolean {
  if (FOUNDER_TEST_IDS.has(l.id)) return false;
  // Hide anything Donald owns from the marketing site — his account
  // is the founder dev account and everything he posts is test data.
  // If we ever add real listings under his uid, promote them out of
  // this filter with an explicit exception on the ad doc.
  if (l.userId && FOUNDER_UIDS.has(l.userId)) return false;
  // Guard against soft-deleted / hidden listings.
  if (l.status === "hidden" || l.status === "deleted") return false;
  return true;
}
