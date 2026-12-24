/**
 * One photograph, the whole screen, and a sentence on it.
 *
 * Four reference sites were loaded in a browser and measured. Every one
 * opens on an image: Revolut sets 87.6px over a full-bleed photograph,
 * SpaceX 70.4px over one, Aman is one, and Airbnb has no headline at all
 * because rows of listing photographs start immediately. This page opened on
 * cream with 606px of empty ground beside a sentence.
 *
 * AND THE PHOTOGRAPH IS A LISTING. Every travel site opens on stock or a
 * commissioned shoot: a beach nobody can book. This is a real business with
 * a real price, credited by name, and the credit links to its page. It is
 * the one thing here that is true of Sabię and of nothing else.
 */

import Image from "next/image";
import Link from "next/link";
import { getListingImage, getListingLocation, listingSlug, type Listing } from "@/lib/listings";

export default function Opening({ listing, count, where }: { listing: Listing; count: number; where: string }) {
  const image = getListingImage(listing);
  const name = listing.businessName || listing.title || "";
  const place = getListingLocation(listing);
  if (!image) return null;

  return (
    <section className="relative h-[86dvh] min-h-[460px] w-full overflow-hidden bg-ink">
      {/* priority: this IS the largest contentful paint. Without it Next
          lazy-loads the one image the first screen is made of. dvh and never
          vh, because a phone's vh is the viewport with the URL bar hidden. */}
      <Image src={image} alt={name} fill priority sizes="100vw" className="object-cover" />

      {/* THE STOPS WERE MEASURED, NOT EYEBALLED. A three-stop Tailwind
          gradient looked right and sampling the worst pixel behind each run
          of text said otherwise: 2.45:1 for the statement where large text
          needs 3.0, and 4.11 and 3.28 for the small lines where they need
          4.5. A bright object can sit anywhere in a photograph, so the scrim
          has to beat the worst pixel rather than the average one. Four stops:
          dense where the words are, gone by halfway, so the sky survives. */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to top, rgba(44,44,42,0.94) 0%, rgba(44,44,42,0.80) 22%, rgba(44,44,42,0.34) 46%, rgba(44,44,42,0) 70%)",
        }}
      />
      <div aria-hidden className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/45 to-transparent" />

      {/* THE PRODUCT, IN THE PICTURE. Revolut composites a phone showing a
          real balance into the lower half of its hero photograph, and that
          is the difference between a mood and a claim. This is the real app,
          not a rendering: the screenshots are in public/images and the frame
          is drawn here. Hidden below lg, where it would cover the sentence
          rather than sit beside it. */}
      <div className="pointer-events-none absolute bottom-0 right-[6%] hidden w-[250px] translate-y-10 lg:block">
        <div className="overflow-hidden rounded-device border border-surface/25 shadow-2xl shadow-ink/60">
          <Image
            src="/images/app-mockup-2.png"
            alt="The Sabię app, searching stays, events and food"
            width={1290}
            height={2796}
            sizes="250px"
            className="h-auto w-full"
          />
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-6 px-gutter pb-10 sm:flex-row sm:items-end sm:justify-between sm:gap-10 sm:px-8 sm:pb-14 lg:pr-[22rem]">
        <div className="min-w-0">
          {/* Cream, not white. The brand has a white and this is not it. */}
          <h1 className="t-statement max-w-[17ch] text-surface">
            We book the places the booking platforms overlooked.
          </h1>
          {/* REVOLUT'S HERO HAS THREE THINGS UNDER THE LINE, not one: a
              sub-paragraph, a pill button, and the count of nothing at all.
              Ours keeps the count because it is a checkable fact and they
              have none, and gains the other two. */}
          <p className="mt-5 max-w-[42ch] text-body text-surface/85">
            Every one of them visited by somebody from Sabię before it went on here.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <Link
              href="/auth/signup"
              className="rounded-control bg-action px-7 py-3 text-body font-medium text-action-ink transition-colors hover:bg-action-hover"
            >
              Start a trip
            </Link>
            <span className="text-caption uppercase tracking-[0.08em] text-surface/85">
              {count} {count === 1 ? "place" : "places"} in {where}
            </span>
          </div>
        </div>

        <Link
          href={`/listing/${listingSlug(listing)}`}
          className="group shrink-0 border-t border-surface/25 pt-3 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0"
        >
          <span className="block text-caption uppercase tracking-[0.08em] text-surface/85">
            This photograph is a place you can book
          </span>
          <span className="mt-1 block text-body text-surface group-hover:underline">
            {name}
            {place ? <span className="text-surface/75">, {place}</span> : null}
            <span aria-hidden className="ml-1.5 inline-block transition-transform group-hover:translate-x-0.5">→</span>
          </span>
        </Link>
      </div>
    </section>
  );
}
