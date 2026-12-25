/**
 * The menu file, served from sabieapp.com instead of the storage bucket.
 *
 * "Is it possible not to show file-based storage, but instead sabie
 * something?" This is the half that makes the address bar say Sabię: the
 * page embeds THIS url, and the viewer's "open in a new tab" lands here too,
 * so a visitor never sees firebasestorage.googleapis.com at all.
 *
 * WHY A PROXY AND NOT A REDIRECT. A redirect puts the bucket back in the
 * address bar the moment it is followed, which is the entire bug. The bytes
 * come through us or the name does not change.
 *
 * WHAT IT COSTS, measured over the 33 live menu files: median 89 KB, largest
 * 3.6 MB, and a menu is opened rarely. The cache header below means the CDN
 * answers almost all of it.
 *
 * THE ALLOWLIST IS THE POINT. `menuPdfUrl` is written by an operator through
 * Studio and by a rep through Scout, so it is user input, and a handler that
 * fetches user input is a server-side request forgery unless something stops
 * it. isOurFile parses the URL and demands https, one of our two storage
 * hosts and our own bucket. Four live listings already hold somebody else's
 * website in that field, so this is not hypothetical: it is the normal case
 * for a field that is allowed to be anything.
 */

import { NextResponse } from "next/server";
import { resolveListing } from "@/lib/listings";
import { isOurFile } from "@/lib/listing-menu";

/** An hour at the edge, the same as the listing page it belongs to. */
export const revalidate = 3600;

/** Nothing we serve is close to this. A cap means a wrong URL cannot stream
 *  for ever through a function that bills by the second. */
const MAX_BYTES = 25 * 1024 * 1024;

/** What we are prepared to put our own name on. A bucket can hold anything;
 *  this route exists to show a menu. */
const SERVABLE = new Set([
  "application/pdf",
  "image/jpeg", "image/png", "image/webp", "image/heic", "image/gif",
]);

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  let url: string | null = null;
  try {
    const resolved = await resolveListing(id);
    const raw = (resolved?.listing as { menuPdfUrl?: string } | undefined)?.menuPdfUrl;
    if (isOurFile(raw)) url = String(raw);
  } catch {
    // A lookup that threw is an outage, not a missing menu. Either way there
    // is nothing to serve, and 404 is the honest answer to this request.
    url = null;
  }
  if (!url) return new NextResponse("No menu here.", { status: 404 });

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      // NEVER FOLLOW A REDIRECT. The allowlist checked the address we were
      // given; a 302 from the bucket to anywhere else would walk straight
      // past it, which is how an allowlisted proxy stops being one.
      redirect: "manual",
      next: { revalidate },
    });
  } catch {
    return new NextResponse("The menu could not be fetched.", { status: 502 });
  }
  if (!upstream.ok || !upstream.body) {
    return new NextResponse("The menu could not be fetched.", { status: 502 });
  }

  const type = (upstream.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!SERVABLE.has(type)) {
    return new NextResponse("That menu is not a document we can show.", { status: 415 });
  }
  const length = Number(upstream.headers.get("content-length") || 0);
  if (length > MAX_BYTES) {
    return new NextResponse("That menu is too large to show here.", { status: 413 });
  }

  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": type,
      // INLINE, so the browser renders it where it stands rather than
      // dropping a file in Downloads. The name is ours: the stored one is a
      // camera roll filename like 1781936833668_IMG_0914.pdf.
      "Content-Disposition": 'inline; filename="menu.pdf"',
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
      // The bucket's own bytes, unexamined beyond their type. Say so.
      "X-Content-Type-Options": "nosniff",
    },
  });
}
