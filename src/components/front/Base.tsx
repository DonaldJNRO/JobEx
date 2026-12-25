/**
 * The front page's own foot. Not the app's Footer.
 *
 * The shared one is four columns, a paragraph, an address, three social
 * marks and two partner logos. That is right under a legal page, where
 * somebody has arrived looking for a link. Under a door it is a wall of
 * small print, and the measurement that started all of this found its
 * social marks set at 12px in weight 700, the smallest type on the site in
 * its heaviest weight.
 *
 * This is the same links, set as one line of type at the size the rest of
 * the page uses for facts.
 */

import Link from "next/link";

const LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
  { href: "/why", label: "Why" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export default function Base() {
  return (
    <footer className="border-t border-line px-gutter py-section sm:px-8">
      <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <p className="max-w-[34ch] text-body text-ink-muted">
          Stays, experiences and places to eat, visited by us and bookable in one
          place. Lagos, Abuja, Jos and London.
        </p>

        {/* -my-2 py-2 GROWS THE TARGET WITHOUT MOVING THE TYPE. Measured on
            a phone these were 24px tall against Apple's 44px minimum, which
            on a wrapped two-line row of five links means five chances to hit
            the wrong one. The negative margin cancels the padding, so the
            row sits exactly where it did and only the hit area changes. */}
        <nav className="flex flex-wrap gap-x-6 gap-y-2">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="-my-2.5 py-2.5 text-body text-ink-muted hover:text-ink">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mt-10 flex flex-wrap items-baseline justify-between gap-4 border-t border-line pt-6">
        <p className="text-caption text-ink-muted">© {new Date().getFullYear()} Sabię</p>
        <a href="mailto:hello@sabieapp.com" className="-my-3 py-3 text-caption text-ink-muted hover:text-ink">
          hello@sabieapp.com
        </a>
      </div>
    </footer>
  );
}
