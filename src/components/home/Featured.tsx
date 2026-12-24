/**
 * Three places, shown large, straight under the hero.
 *
 * WHY THREE AND NOT FORTY-THREE. The wall is still further down and still
 * has everything in it. What the front page was missing is the step between
 * one enormous photograph and a grid of thumbnails: every reference measured
 * has one. Airbnb runs named rows, Aman runs full-bleed sections one place
 * at a time, Revolut runs one product per band.
 *
 * It also uses the constraint rather than fighting it. Laid out as a contact
 * sheet, nine of the forty-three photographs in this catalogue are a LOGO
 * and several more are unusable at any size. Showing a chosen few large and
 * the rest small is the honest way to have a front page that looks like the
 * good half of what we have, without hiding the other half: it is two
 * screens down, in full.
 *
 * The names are in lib/hero-listing.ts, picked by a person looking at them.
 */

import Image from "next/image";
import Link from "next/link";
import Reveal, { stagger } from "@/components/Reveal";
import {
  getListingImage,
  getListingLocation,
  getCategoryLabel,
  listingSlug,
  type Listing,
} from "@/lib/listings";

export default function Featured({ listings }: { listings: Listing[] }) {
  if (listings.length === 0) return null;

  return (
    <section className="px-gutter py-section sm:px-8">
      <h2 className="t-head max-w-[20ch] text-ink">Worth the trip</h2>

      {/* A ROW ON A DESKTOP, A STACK ON A PHONE, and no carousel. A
          horizontal scroller hides two of three behind a gesture, and the
          whole reason these are here is that they are the ones worth seeing
          without being asked for. */}
      <div className="mt-8 grid gap-8 sm:mt-10 sm:grid-cols-3 sm:gap-6">
        {listings.map((l, i) => {
          const img = getListingImage(l);
          const name = l.businessName || l.title || "";
          const place = getListingLocation(l);
          const kind = getCategoryLabel(l.role);
          return (
            <Reveal key={l.id} delay={stagger(i)}>
              <Link href={`/listing/${listingSlug(l)}`} className="group block">
                {/* 4:5, TALLER THAN IT IS WIDE. The wall below is a masonry
                    of whatever ratio each photograph happens to be; three
                    tiles side by side need to agree, and a portrait crop
                    gives a phone snapshot more of its subject than a
                    letterbox does. */}
                <div className="relative aspect-[4/5] overflow-hidden bg-surface-sunken">
                  {img && (
                    <Image
                      src={img}
                      alt={name}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                    />
                  )}
                </div>
                <h3 className="mt-4 text-body font-medium text-ink">{name}</h3>
                <p className="mt-0.5 text-caption text-ink-muted">
                  {[place, kind].filter(Boolean).join(" · ")}
                </p>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
