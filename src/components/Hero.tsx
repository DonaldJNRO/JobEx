/**
 * The first screen, and it is a photograph.
 *
 * WHY THIS REPLACED A TYPE-ONLY OPENING. Four reference sites were loaded in
 * a real browser and measured. Every single one opens on an image: Revolut
 * sets 87.6px over a full-bleed photograph, SpaceX sets 70.4px over a
 * full-bleed one, Aman is a full-bleed one, and Airbnb has no headline at all
 * because rows of listing photographs start immediately. Sabie opened on
 * cream, with 606px of empty ground to the right of the sentence, which is
 * 42% of the window doing nothing in the most valuable part of the page.
 *
 * The previous version of this argued that our photographs are field reps'
 * phone captures and could not carry a hero. Having actually laid all
 * forty-three out and looked at them, that is true of most of them and false
 * of about six. Nine are a logo rather than a photograph of anywhere. The
 * eligible set is therefore named by hand in lib/hero-listing.ts, by
 * somebody who looked, because no ranking rule tells a surf beach from a
 * logo and a logo stretched across 1440px is the worst thing this site could
 * put at the top.
 *
 * AND THE PHOTOGRAPH IS A LISTING, which is the part no other travel site
 * can do. Every one of them opens on stock or on a commissioned shoot:
 * a beach nobody can book, a room that is not for sale. Ours is a real
 * business with a real price, credited by name, and the credit is a link
 * to its page. That is the one thing here that is true of Sabie and of
 * nothing else, so it is said out loud rather than left as a coincidence.
 */

import Image from "next/image";
import Link from "next/link";
import { getListingImage, getListingLocation, listingSlug, type Listing } from "@/lib/listings";

export default function Hero({
  listing,
  count,
  where,
}: {
  listing: Listing;
  count: number;
  where: string;
}) {
  const image = getListingImage(listing);
  const name = listing.businessName || listing.title || "";
  const place = getListingLocation(listing);
  if (!image) return null;

  return (
    // dvh, NEVER vh. A phone's vh is the viewport with the URL bar hidden,
    // so a 72vh hero is taller than the screen until you scroll, and the
    // credit under the sentence sits below the fold on arrival. dvh tracks
    // the bar as it moves. ios-viewport.test.mjs fails the build on any vh
    // in a tsx or css file, and it caught this one.
    //
    // min-h holds it up on a laptop in landscape, where 72% of 600px would
    // leave a hero too short to be a hero.
    <section className="relative h-[72dvh] min-h-[420px] w-full overflow-hidden bg-ink sm:h-[78dvh]">
      {/* priority, because this IS the largest contentful paint now. Without
          it Next lazy-loads the one image the whole first screen is made of
          and the page opens on a black rectangle. sizes is 100vw rather than
          a breakpoint list because it is edge to edge at every width. */}
      <Image
        src={image}
        alt={name}
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />

      {/* TWO SCRIMS, NOT ONE. A single top-to-bottom wash either leaves the
          text unreadable or drowns the photograph. The bottom one carries
          the words; the top one is faint and exists only so the fixed nav,
          which is cream, has something to sit against.

          THE STOPS WERE MEASURED, NOT EYEBALLED. The first version used
          Tailwind's from/via/to and looked fine to me. Sampling the worst
          pixel behind each run of text and computing the real ratio said
          otherwise: the statement came out at 2.45:1 against a sunlit
          surfboard where large text needs 3.0, and the two 12px lines at
          4.11 and 3.28 where small text needs 4.5. A bright object can sit
          anywhere in a photograph, so the scrim has to beat the worst pixel
          rather than the average one.

          Four stops instead of three, so it is dense where the words are and
          already gone by halfway up: the photograph keeps its sky. */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to top, rgba(44,44,42,0.94) 0%, rgba(44,44,42,0.80) 22%, rgba(44,44,42,0.34) 46%, rgba(44,44,42,0) 70%)",
        }}
      />
      <div aria-hidden className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/45 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-6 px-gutter pb-9 sm:flex-row sm:items-end sm:justify-between sm:gap-10 sm:px-8 sm:pb-12">
        <div className="min-w-0">
          {/* Cream, not white. The brand has a white and this is not it, and
              #FAF6ED over a photograph reads warmer than #ffffff does. */}
          <h1 className="t-statement max-w-[17ch] text-surface">
            We book the places the booking platforms overlooked.
          </h1>
          <p className="mt-4 text-caption uppercase tracking-[0.08em] text-surface/85">
            {count} {count === 1 ? "place" : "places"} in {where}
          </p>
        </div>

        {/* THE CREDIT, AND IT IS THE POINT. Bottom right on a desktop, under
            the sentence on a phone, set the way a photograph is credited in
            print: small, quiet, and naming the thing. The difference is that
            this credit is a link to a page where you can book it. */}
        <Link
          href={`/listing/${listingSlug(listing)}`}
          className="group shrink-0 border-t border-surface/25 pt-3 sm:border-t-0 sm:border-l sm:pl-6 sm:pt-0"
        >
          <span className="block text-caption uppercase tracking-[0.08em] text-surface/85">
            This photograph is a place you can book
          </span>
          <span className="mt-1 block text-body text-surface group-hover:underline">
            {name}
            {place ? <span className="text-surface/70">, {place}</span> : null}
            <span aria-hidden className="ml-1.5 inline-block transition-transform group-hover:translate-x-0.5">→</span>
          </span>
        </Link>
      </div>
    </section>
  );
}
