/**
 * The row Revolut puts under its hero: three award badges with captions.
 *
 * Theirs are industry awards. Ours are the two programmes Sabię is actually
 * in, whose marks are already in public/images and already shown, much
 * smaller, at the bottom of the shared footer. Under the hero they do the
 * job the awards do on Revolut: somebody other than us has looked at this.
 *
 * Nothing is claimed that is not already claimed elsewhere on the site.
 */

import Image from "next/image";

const MARKS = [
  { src: "/images/barclays-eagle-labs-logo.svg", alt: "Barclays Eagle Labs", caption: "Barclays Eagle Labs" },
  { src: "/images/fv-partner-new24.svg", alt: "Foundervine", caption: "Foundervine partner" },
];

export default function Credentials() {
  return (
    <section className="reveal border-b border-line px-gutter py-section sm:px-8">
      <div className="flex flex-wrap items-center justify-center gap-x-16 gap-y-8">
        {MARKS.map((m) => (
          <div key={m.src} className="flex flex-col items-center gap-3">
            {/* Height-capped and width-auto: two marks drawn at different
                aspect ratios line up on their baseline rather than on a box. */}
            <Image src={m.src} alt={m.alt} width={160} height={40} className="h-8 w-auto opacity-70" />
            <span className="text-caption uppercase tracking-[0.08em] text-ink-muted">{m.caption}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
