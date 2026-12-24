/**
 * The one thing only this site can say, said on charcoal.
 *
 * Every front page measured has a band that is not product: Revolut's dark
 * sections, Aman's inverted panels. This one carries the claim the whole
 * business rests on, and it is NOT new copy. Both sentences are already
 * live on /why, which is where the band links, because a front page is not
 * the place to invent a promise nobody has signed off.
 *
 * Charcoal, full bleed, and the only inverted surface on the page. The
 * system has two grounds and this is the second one; using it once is what
 * makes it mean something.
 */

import Link from "next/link";
import Reveal from "@/components/Reveal";

export default function Visited() {
  return (
    <section className="bg-ink px-gutter py-page sm:px-8">
      <Reveal className="mx-auto max-w-[46ch]">
        <p className="t-head text-surface">Nobody goes and looks.</p>
        <p className="t-head mt-2 text-surface/60">We decide by going there.</p>
        <Link
          href="/why"
          className="group mt-8 inline-flex items-center gap-2 text-body text-surface underline-offset-4 hover:underline"
        >
          How we choose what goes on here
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
      </Reveal>
    </section>
  );
}
