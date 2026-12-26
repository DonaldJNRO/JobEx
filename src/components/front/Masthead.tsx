"use client";

/**
 * The front page's own bar. Not the app's Navbar.
 *
 * The shared one is a cream strip with a border under it, sized to sit above
 * a rail. A door needs a bar that floats over a photograph and has no border
 * at all at the very top, and takes its own ground the moment you scroll. Bending
 * one component into both shapes is how a Navbar ends up with four booleans,
 * so this is a second, smaller thing that does one job.
 */

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function Masthead() {
/** The bar's own height, h-16 plus its hairline. */
const BAR_H = 65;

  const [solid, setSolid] = useState(false);
  // WHO IS LOOKING AT THIS.
  //
  // This bar was written from scratch for the front page and it never asked.
  // It rendered Log in and Sign up to everybody, so somebody who had just
  // created an account came back to the home page and was invited to create
  // another one. The shared Navbar has read auth since it was written; this
  // one is the second bar on the site and it did not inherit that.
  //
  // `loading` matters as much as `user`: rendering the signed-out pair while
  // Firebase is still answering, then swapping it for a name, is a worse
  // flicker than a beat of nothing. Same rule the Navbar uses.
  const { user, userProfile, loading } = useAuth();

  useEffect(() => {
    // THE FIRST PIXEL, not three quarters of a screen.
    //
    // This bar is fixed and it used to stay transparent until 0.75 of the
    // viewport had gone by. The hero's whole stack is in that distance, so
    // on a phone you watched the sub-paragraph, then the gold button, then
    // the place count, then the photo credit each march up through the bar
    // in turn and collide with the wordmark and the Log in link. Then the
    // wordmark un-inverted while still over the photograph and went grey on
    // grey for the length of the transition.
    //
    // Transparent is only correct where the PHOTOGRAPH is underneath, and
    // that is not the same thing as being at the top of the page. This read
    // scrollY alone and inferred the rest, which was wrong in both
    // directions on a phone, reported 25 Dec with two photographs:
    //
    //   pull the page down past the top and iOS rubber-bands the hero away,
    //   exposing the cream page behind a bar that is still in its floating
    //   state. A white wordmark and a cream Log in on cream: the wordmark
    //   reads as a ghost outline and the link disappears outright. The gold
    //   Sign up pill survives, which is why it looks like the logo alone is
    //   broken. Safari's app banner does the same thing by pushing the hero
    //   down while the bar stays pinned to the viewport.
    //
    // So it measures instead of inferring: float only while the photograph
    // genuinely covers the bar. No photograph on screen, no floating, which
    // is also the right answer if the image fails to load.
    //
    // The 8px rest check stays exactly as it was. The bar still takes its
    // own ground as soon as the page moves, which is what stopped the
    // hero's whole stack marching up through it.
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const atRest = window.scrollY <= 8;
        const photo = document.querySelector("[data-hero-photo]");
        const r = photo?.getBoundingClientRect();
        // BAR_H, not the element's own height: this runs before layout has
        // settled on a first paint and a zero-height read would float it.
        const covered = !!r && r.top <= 0 && r.bottom > BAR_H;
        setSolid(!(atRest && covered));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  // Cream over the photograph, ink once the bar has its own ground.
  const quiet = solid ? "text-ink-muted hover:text-ink" : "text-surface/80 hover:text-surface";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-200 ${
        solid ? "border-b border-line bg-surface" : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="flex h-16 items-center justify-between px-gutter sm:px-8">
        {/* THE WORDMARK ALREADY CONTAINS THE BEE, in the bowl of the b, so
            nothing is ever placed beside it. The PNG is the drawn lockup, the
            same file the app bar uses. Inverted over the photograph and back
            to ink once the bar is solid: one asset and a filter, rather than
            a second file to keep in step with the first.

            alt is empty because the link already carries the name; both and
            a screen reader says Sabię twice. */}
        <Link href="/" aria-label="Sabię, home" className="-ml-1 flex h-11 items-center px-1">
          <Image
            src="/images/sabie-wordmark.png"
            alt=""
            width={157}
            height={84}
            priority
            // The other half of the pair. See the note in Navbar.tsx: the
            // shared name is what stops a navigation painting this cream
            // mark on top of that ink one for 160ms.
            style={{ viewTransitionName: "sabie-mark" }}
            className={`h-10 w-auto transition-[filter] duration-200 ${
              solid ? "" : "brightness-0 invert"
            }`}
          />
        </Link>

        <nav className="flex items-center gap-6">
          {/* One class for every quiet link in this bar, because each one has
              to flip from cream over the photograph to ink over the solid
              bar, and three hand-written copies of that is how one of them
              ends up invisible on the hero. */}
          <Link href="/how-it-works" className={`hidden text-body transition-colors sm:block ${quiet}`}>
            How it works
          </Link>

          {!loading && user ? (
            <>
              {/* THE SAME DESTINATIONS THE SHARED BAR OFFERS, so the two
                  agree about what a signed-in person can reach. Hidden on a
                  phone, where the hero has no room for five controls and
                  the bottom bar carries them anyway. */}
              <Link href="/trips" className={`hidden text-body transition-colors sm:block ${quiet}`}>
                Trips
              </Link>
              <Link href="/bookings" className={`hidden text-body transition-colors sm:block ${quiet}`}>
                Bookings
              </Link>
              <Link
                href="/account"
                className={`flex items-center gap-2.5 text-body font-medium transition-colors ${quiet}`}
              >
                {/* YOUR FACE, IF WE HAVE IT. AuthContext resolves
                    profileImage from the app's own field and from the Google
                    account's photoURL, and the shared Navbar and the account
                    page both render it. This bar did not: it drew a generic
                    person icon whatever was there, so the front page, which
                    is where you land after signing in, was the one surface
                    that never showed you yourself. Reported 26 Dec.
                    The tint is dropped when there is a photograph, because a
                    cream wash over a face is a veil, not a background. */}
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-control transition-colors ${
                    userProfile?.profileImage
                      ? ""
                      : solid
                        ? "bg-surface-sunken text-ink"
                        : "bg-surface/25 text-surface"
                  }`}
                >
                  {userProfile?.profileImage ? (
                    <Image
                      src={userProfile.profileImage}
                      alt=""
                      width={32}
                      height={32}
                      className="h-8 w-8 rounded-control object-cover"
                    />
                  ) : (
                    <User size={16} strokeWidth={1.5} />
                  )}
                </span>
                {userProfile?.fullName?.split(" ")[0] || "Account"}
              </Link>
            </>
          ) : !loading ? (
            <>
              {/* Same 44px reach as the Sign up pill beside it. It measured
                  44x24 on a phone, so the two controls in the same corner
                  had different hit heights. */}
              <Link href="/auth/login" className={`-my-2.5 py-2.5 text-body transition-colors ${quiet}`}>
                Log in
              </Link>
              {/* The one filled thing on the screen, in the action colour, with a
                  charcoal label. Never white on gold: that measures 2.01:1. */}
              <Link
                href="/auth/signup"
                className="rounded-control bg-action px-5 py-2.5 text-body font-medium text-action-ink transition-colors hover:bg-action-hover"
              >
                Sign up
              </Link>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
