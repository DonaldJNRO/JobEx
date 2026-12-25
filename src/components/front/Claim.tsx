/**
 * The claim the business rests on, on the only inverted surface here.
 *
 * Both sentences are already live on /why. A front page is not where you
 * invent a promise nobody has signed off, so this quotes the site's own
 * words and links to the page that evidences them.
 */

import Link from "next/link";

export default function Claim() {
  return (
    <section className="reveal bg-ink px-gutter py-page sm:px-8">
      <div className="max-w-[44ch]">
        <p className="t-head text-surface">Nobody goes and looks.</p>
        <p className="t-head mt-2 text-surface/55">We decide by going there.</p>
        <Link
          href="/why"
          className="group mt-8 inline-flex items-center gap-2 py-2.5 text-body text-surface underline-offset-4 hover:underline"
        >
          How we choose what goes on here
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
      </div>
    </section>
  );
}
