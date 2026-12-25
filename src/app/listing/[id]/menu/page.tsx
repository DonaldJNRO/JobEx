/**
 * The menu, on sabieapp.com.
 *
 * "When showing scene menu, is it possible not to show file-based storage,
 * but instead sabie something?"
 *
 * It was a bare anchor straight at the bucket, so tapping "See the menu"
 * took a visitor to a page titled firebasestorage.googleapis.com with no way
 * back, nothing of ours around it, and no sign they were still looking at
 * something Sabię had checked. This is that page, at
 * sabieapp.com/listing/<slug>/menu, with the file served through
 * ./file/route.ts so the address never changes.
 *
 * THIRTEEN LISTINGS GET A MENU THEY NEVER HAD. The old link rendered only
 * when `menuPdfUrl` was set. Thirteen live listings carry menu PHOTOGRAPHS
 * and no file, their cards all said "See the menu" because hasMenu counts
 * photographs, and the page those cards led to had no menu on it at all.
 *
 * AND FOUR KEEP LEAVING. Four operators put their own website in that field
 * rather than a file. menuOf separates ours from theirs; this page is only
 * ever built for ours, and the listing page links straight out for theirs
 * with the host named on the link. Dressing sainte.cafe up as a Sabię page
 * would be worse than the bug.
 */

import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { resolveListing, listingPlace, type Listing } from "@/lib/listings";
import { menuOf } from "@/lib/listing-menu";

export const revalidate = 3600;

const SITE = "https://www.sabieapp.com";

async function load(id: string): Promise<{ listing: Listing; slug: string } | null> {
  try {
    return await resolveListing(id);
  } catch {
    // An outage is not a missing menu. Returning null here renders the
    // "nothing to show" path rather than a 500, and the listing page
    // underneath still works.
    return null;
  }
}

export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> },
): Promise<Metadata> {
  const { id } = await params;
  const resolved = await load(id);
  if (!resolved) return {};
  const name = resolved.listing.businessName || resolved.listing.title || "This place";
  const place = listingPlace(resolved.listing);
  return {
    title: `${name} menu`,
    description: place.city
      ? `What ${name} in ${place.city} serves, on Sabię.`
      : `What ${name} serves, on Sabię.`,
    alternates: { canonical: `${SITE}/listing/${resolved.slug || id}/menu` },
    // A menu is a photograph of somebody else's printed page. It is for the
    // visitor who asked for it, not for a search index.
    robots: { index: false, follow: true },
  };
}

export default async function MenuPage(
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const resolved = await load(id);
  if (!resolved) notFound();

  const { listing, slug } = resolved;
  const menu = menuOf(listing as Parameters<typeof menuOf>[0]);
  // Only ours is ever shown here. An operator's own website is a link on the
  // listing page and never a page of ours wrapped around their content.
  if (menu.kind !== "ours") notFound();

  const name = listing.businessName || listing.title || "This place";
  const place = listingPlace(listing);
  const back = `/listing/${slug || id}`;

  return (
    <div className="mx-auto max-w-4xl px-gutter py-10 sm:px-6 lg:px-8">
      <Link
        href={back}
        className="inline-flex items-center gap-2 text-body text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to {name}
      </Link>

      <h1 className="t-title mt-5 text-ink">Menu</h1>
      <p className="mt-1.5 text-body text-ink-muted">
        {name}
        {place.city ? `, ${place.city}` : ""}
      </p>
      {/* WHAT A MENU ON SABIĘ IS AND IS NOT. The operator sets these prices
          and takes this money at the counter. Sabię does not sell a plate of
          food and never has, which is why every café on the site has no
          price on its card, and somebody reading a menu inside our chrome
          could reasonably assume otherwise. */}
      <p className="mt-4 max-w-xl text-caption text-ink-faint">
        Prices here are the operator&apos;s own and you pay them at the counter.
        Sabię does not take payment for food and drink.
      </p>

      {menu.file && (
        <div className="mt-8">
          {/* SERVED FROM OUR OWN ADDRESS. ./file streams the bytes out of the
              bucket under this domain, so neither the frame nor the link
              below it puts firebasestorage in front of anybody.

              An <object> rather than an <iframe>: its children are the
              fallback, rendered by any browser that will not display the
              document inline, which on a phone is a real possibility rather
              than a theoretical one. */}
          <object
            data={`${back}/menu/file`}
            type="application/pdf"
            aria-label={`${name} menu`}
            className="h-[75dvh] min-h-[420px] w-full rounded-tile border border-line bg-surface-sunken"
          >
            <div className="p-8 text-center">
              <p className="text-body text-ink">
                This menu will not display here on your browser.
              </p>
              <a
                href={`${back}/menu/file`}
                className="mt-3 inline-block text-body font-medium text-primary underline underline-offset-4"
              >
                Open it in a new tab
              </a>
            </div>
          </object>
          <a
            href={`${back}/menu/file`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-caption text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Open the menu on its own
          </a>
        </div>
      )}

      {menu.site && (
        <p className="mt-6 text-body text-ink-muted">
          {/* THEIRS AS WELL AS OURS. An operator who gave us photographs and
              their own address gets both shown; the photographs are quicker
              and the site is theirs and may be fuller. */}
          <a
            href={menu.site}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-4"
          >
            See the menu on {menu.siteHost}
          </a>
        </p>
      )}

      {menu.photos.length > 0 && (
        <div className="mt-8 space-y-5">
          {menu.file && (
            <h2 className="t-head text-ink">Photographs of the menu</h2>
          )}
          {/* UNOPTIMISED, DELIBERATELY. next/image re-encodes and resizes,
              and the one thing a photograph of a menu has to survive is
              being read: small type at the bottom of a board is exactly
              what a quality pass throws away. They are also behind a link
              somebody chose to follow rather than on a feed, so the weight
              is theirs to spend. */}
          {menu.photos.map((src, i) => (
            <div key={src} className="overflow-hidden rounded-tile border border-line bg-surface-sunken">
              <Image
                src={src}
                alt={`${name} menu, page ${i + 1}`}
                width={1200}
                height={1600}
                unoptimized
                sizes="(max-width: 768px) 100vw, 768px"
                className="h-auto w-full object-contain"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
