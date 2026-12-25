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
    /* MIN HEIGHT, NOT HEIGHT, and the content is in flow rather than pinned.
    
       This was `h-[86dvh]` with the text absolutely positioned at bottom-0.
       On a tall phone that is the same thing. On an iPhone SE, 320x568, it
       is not: 86dvh is 488px and the headline, the line under it, the
       button, the place count and the photo credit need more than that. An
       absolutely positioned block does not push its parent, so it grew
       upwards instead, and "We book the" ran straight through the wordmark
       and the Log in link. Both unreadable, on the first screen of the site,
       on the smallest phone still sold.
    
       So the section sets a minimum and grows past it when the content needs
       the room, and the content sits in normal flow at the end of a flex
       column. pt-20 keeps it clear of the 64px masthead on the one screen
       where they would otherwise meet. */
    <section className="relative flex min-h-[86dvh] w-full flex-col justify-end overflow-hidden bg-ink pt-20">
      {/* priority: this IS the largest contentful paint. Without it Next
          lazy-loads the one image the first screen is made of. dvh and never
          vh, because a phone's vh is the viewport with the URL bar hidden. */}
      {/* THE MASTHEAD READS THIS ELEMENT. It floats with cream-coloured links
          and a white wordmark, which is only legible while this photograph is
          the thing behind it. Masthead.tsx measures this rect rather than
          guessing from the scroll position. Do not remove the attribute. */}
      <Image
        src={image}
        alt={name}
        fill
        priority
        sizes="100vw"
        data-hero-photo=""
        className="object-cover"
      />

      {/* THE STOPS WERE MEASURED, NOT EYEBALLED, and they are measured per
          layout because the two layouts are not the same picture.

          A bright object can sit anywhere in a photograph, so a scrim has to
          beat the WORST pixel behind each run of text, not the average. The
          first version of this was three Tailwind stops that looked right
          and measured 2.45:1 behind the statement, where large text needs
          3.0.

          Four stops fixed the desktop. They did not fix a phone, and the
          sweep on 25 Dec found why: side by side, the words occupy the
          bottom half of the frame and the scrim is dense there. Stacked on
          a 320px screen they fill it almost top to bottom, so the headline
          sits where the gradient has already faded out. Measured behind the
          headline: 2.24:1 on desktop, 1.71 on an iPhone 15, 1.21 on an
          iPhone SE. The smallest phone was the worst of the three and it is
          the one the picture is mostly text on.

          So: the stacked layout gets a scrim that still has weight at the
          top of the frame, and the side-by-side layout keeps the one that
          was measured for it, where the sky is doing real work and the
          words are nowhere near it. */}
      <div
        aria-hidden
        className="absolute inset-0 sm:hidden"
        style={{
          backgroundImage:
            "linear-gradient(to top, rgba(44,44,42,0.95) 0%, rgba(44,44,42,0.88) 30%, rgba(44,44,42,0.78) 55%, rgba(44,44,42,0.68) 78%, rgba(44,44,42,0.60) 100%)",
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 hidden sm:block"
        style={{
          backgroundImage:
            "linear-gradient(to top, rgba(44,44,42,0.94) 0%, rgba(44,44,42,0.82) 30%, rgba(44,44,42,0.58) 55%, rgba(44,44,42,0.22) 80%, rgba(44,44,42,0) 100%)",
        }}
      />
      <div aria-hidden className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/45 to-transparent" />

      {/* THERE WAS A PHONE HERE AND IT MEANT NOTHING.
          Revolut composites one into its hero and it was copied straight
          across. Their reason does not transfer: Revolut IS the phone app,
          so showing the app is showing the product. Sabię's product on this
          screen is a place you can book, and you book it on the site you are
          already looking at. A phone floating in the picture said "download
          our app" over a photograph whose whole job is "this is a real place
          and you can have it", and it covered a third of the photograph to
          say it.
          The app band further down is about the app, so it keeps its phone.
          That one is the product. */}

      <div className="relative flex w-full flex-col gap-6 px-gutter pb-10 sm:flex-row sm:items-end sm:justify-between sm:gap-10 sm:px-8 sm:pb-14">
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
            {/* AN ANCHOR, NOT A SIGN-UP. This pointed at /auth/signup, and
                clicking it put a "Create your account" form in front of
                somebody who had not yet seen one place. The whole page above
                it says "here are real places and somebody went and checked
                them"; the one button said "email and password first".

                You can browse this entire catalogue without an account. The
                wall belongs at the booking, which is where it already is,
                not at the front door. Sign up is in the masthead for anyone
                who actually wants it.

                So the button does what it says: a trip starts by finding
                somewhere, and that is two hundred pixels down this page. */}
            <a
              href="#find"
              className="rounded-control bg-action px-7 py-3 text-body font-medium text-action-ink transition-colors hover:bg-action-hover"
            >
              Start a trip
            </a>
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
