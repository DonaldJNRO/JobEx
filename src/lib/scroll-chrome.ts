/**
 * Whether the filter bar should be out of the way right now.
 *
 * THE PHONE FOLD, MEASURED. At 390x844 the home screen holds the fixed nav
 * (64px), the sticky filter bar (116px) and the bottom tab bar (~64px). That
 * is 244 pixels, 29% of the screen, and the nav and the filter bar keep
 * theirs for the whole scroll because both are pinned. A reader going down a
 * feed of photographs is paying 116px a screen for two controls they are not
 * touching.
 *
 * The bar still has to be within reach: the home page's own note says
 * steering a feed should not mean scrolling back up to find the controls, and
 * that is right. So it goes away when you scroll DOWN, which is when you are
 * reading, and comes back the moment you scroll UP, which is the same gesture
 * as reaching for it. Nothing is removed and nothing is behind a tap.
 *
 * Kept as a pure function because the interesting part is the hysteresis, and
 * a scroll handler is the worst possible place to debug it.
 */

export interface ChromeInput {
  /** Where the page is now. */
  y: number;
  /** Where it was at the last sample. */
  lastY: number;
  /** Whether the bar is hidden at the moment. */
  hidden: boolean;
}

/**
 * Above this, the bar is always shown.
 *
 * It is the height of the nav plus the bar, so the rule only begins once the
 * reader has scrolled past as much as hiding it could give back. Hiding it
 * before that is a flicker on a page that has barely moved.
 */
export const SHOW_ABOVE = 180;

/**
 * How far you have to move before the answer changes.
 *
 * WITHOUT IT THE BAR FLICKERS. Momentum scrolling on iOS reports tiny
 * movements in both directions as it settles, and an unguarded
 * `y > lastY` flips the bar several times a second while a thumb is barely
 * moving. 12px is about a line of text: deliberate, and far below anything a
 * reader would call a scroll.
 */
export const THRESHOLD = 12;

export function chromeHidden({ y, lastY, hidden }: ChromeInput): boolean {
  // THE TOP OF THE PAGE ALWAYS SHOWS IT. Somebody who has scrolled back to
  // the start is choosing a city or a category nine times out of ten, and a
  // bar that stays hidden there is the one case where this would cost a tap.
  if (y <= SHOW_ABOVE) return false;

  // A rubber-band bounce past the end reports a y beyond the document and
  // then springs back, which reads as a large scroll up and would pop the bar
  // open at the bottom of the feed. Only a real move counts.
  const moved = y - lastY;
  if (Math.abs(moved) < THRESHOLD) return hidden;

  // Down is reading, up is reaching for the controls.
  return moved > 0;
}
