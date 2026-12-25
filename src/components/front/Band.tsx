/**
 * Revolut's band, which is the shape their whole page is made of.
 *
 * Measured on their front page: 8,709px tall, SIXTEEN sections, and each one
 * is the same object. A full-bleed photograph, a centred headline, a
 * sub-paragraph, sometimes a footnote in small print, one pill button, and a
 * phone showing the product composited into the lower half of the picture.
 * Ours was 3,985px and six sections, and that gap is the honest difference
 * between the two pages: not type, not corners, which we already do more
 * tightly than they do, but how much built thing there is per screen.
 *
 * THE PHONE IS THE PART THAT MATTERS. A photograph alone is a mood; a
 * photograph with the product working inside it is a claim. Revolut puts a
 * balance on a mountain. The screenshots in public/images are the real app,
 * so the frame is drawn here rather than shipped as a mockup asset: a
 * rounded rectangle with a hairline and a shadow, cropped by the bottom of
 * the band exactly as theirs is.
 */

import Image from "next/image";
import Link from "next/link";

export default function Band({
  photo,
  alt,
  title,
  body,
  footnote,
  cta,
  phone,
  phoneAlt,
}: {
  photo: string;
  alt: string;
  title: string;
  body: string;
  footnote?: string;
  cta?: { label: string; href: string };
  /** A real screenshot from public/images, framed here. */
  phone?: string;
  phoneAlt?: string;
}) {
  return (
    // pt-page, NOT pt-section. The masthead is fixed and 64px tall, so a
    // band whose top edge reaches the top of the viewport puts its heading
    // underneath it: 56px of padding was not enough and "with your crew"
    // was sliced in half. 80px clears the bar with room to spare.
    <section className="reveal relative isolate flex min-h-[86dvh] flex-col items-center overflow-hidden bg-ink pt-page">
      <Image src={photo} alt={alt} fill sizes="100vw" className="-z-10 object-cover" />
      {/* Two stops rather than four: the words sit at the TOP of this band,
          not the bottom, so the dense end of the scrim is the other way up
          from the hero's. */}
      <div
        aria-hidden
        className="-z-10 absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(44,44,42,0.86) 0%, rgba(44,44,42,0.52) 38%, rgba(44,44,42,0.30) 70%, rgba(44,44,42,0.45) 100%)",
        }}
      />

      <div className="px-gutter text-center sm:px-8">
        <h2 className="t-title mx-auto max-w-[18ch] text-surface">{title}</h2>
        <p className="mx-auto mt-5 max-w-[46ch] text-body text-surface/85">{body}</p>
        {footnote && (
          <p className="mx-auto mt-3 max-w-[52ch] text-caption text-surface/60">{footnote}</p>
        )}
        {cta && (
          <Link
            href={cta.href}
            className="mt-8 inline-block rounded-control bg-surface px-7 py-3 text-body font-medium text-ink transition-colors hover:bg-surface/90"
          >
            {cta.label}
          </Link>
        )}
      </div>

      {phone && (
        // CROPPED BY THE BAND, which is what makes it sit IN the photograph
        // rather than on it. Revolut's phone runs off the bottom edge the
        // same way. The frame is a rounded rectangle with a hairline, drawn
        // rather than shipped, because the asset is a bare screenshot.
        <div className="relative mt-12 w-[232px] shrink-0 sm:mt-14 sm:w-[264px]">
          <div className="overflow-hidden rounded-device border border-surface/25 shadow-2xl shadow-ink/60">
            <Image
              src={phone}
              alt={phoneAlt ?? ""}
              width={1290}
              height={2796}
              sizes="264px"
              className="h-auto w-full"
            />
          </div>
        </div>
      )}
    </section>
  );
}
