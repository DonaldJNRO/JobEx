"use client";

import Link from "next/link";
import { cx, BUTTON } from "@/lib/ui-recipes";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { showsNavbar, showsShell } from "@/lib/app-shell";
import { Menu, X, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

// ABOUT AND CONTACT MOVED OFF THE TOP BAR.
//
// The rail already carries where you can GO; these are where you read about
// us, and having both one above the other gave the page two navigations
// stacked on top of each other with nothing in common. They are in the
// footer, on every page that has one, which is where a person looks for
// them.
// HOW IT WORKS IS THE EXCEPTION, and the comment above says why it can be.
// About and Contact came off this bar because they are where you READ about
// us and the rail already carries where you can GO. This one is neither: it
// is the page that answers "did anyone actually go there" and "what happens
// to my money", which a first-time visitor needs BEFORE they will put a card
// in. In the footer it is found by people who already trust us, which is the
// wrong half of the audience.
const NAV_LINKS: { href: string; label: string }[] = [
  { href: "/how-it-works", label: "How it works" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, userProfile, loading } = useAuth();
  const pathname = usePathname();

  // THE FRONT PAGE HAS ITS OWN MASTHEAD. This bar is the app's: a cream
  // strip with a border under it, sized to sit above a rail. The door needs
  // one that floats over a photograph with no border at all, so it supplies
  // its own rather than this being bent into two shapes.
  if (!showsNavbar(pathname)) return null;

  return (
    /* SOLID. It was bg-surface/80 with a blur, and over a scrolling row of
       photographs the bar went muddy grey with the card text still legible
       through it: you could read "Rayfield Resort" behind the wordmark. 95%
       was better and still ghosted. A header you can read the page through is
       not glass, it is a mistake, and glass done properly costs a repaint on
       every scroll frame for an effect nobody asked for. The blur goes with
       it, because a blur behind an opaque layer renders nothing and costs
       the same. */
    <nav className="fixed top-0 left-0 right-0 z-50 bg-surface border-b border-line">
      {/* TWO GRIDS, AND THE BAR HAS TO PICK THE RIGHT ONE.
          
          This was always `max-w-6xl mx-auto`, which centres the bar's
          contents in the window. On a marketing page that is correct: the
          page body is centred in the same box, so the wordmark lines up with
          the first line of text under it.
          
          On any page with the rail it is wrong, and visibly so. The rail
          takes the left 224px and the body is inset behind it, so nothing
          below the bar is centred in the window any more. On a 1440 screen
          the wordmark landed at x=176: not the window edge, not the rail's
          icon column at 28, not the content column at 476. It floated in
          dead space over the sidebar, lined up with nothing on the page.
          That is what the founder photographed.
          
          So with a rail the bar runs full width and indents to 28px, which
          is the rail's own icon column (px-3 on the nav, pl-4 on the link),
          putting the wordmark directly above Home. On a phone there is no
          rail, so it falls back to the page gutter the content uses. */}
      <div className={showsShell(pathname)
        ? "px-gutter md:px-7"
        : "max-w-6xl mx-auto px-gutter sm:px-6 lg:px-8"}>
        <div data-chrome="top" className="flex items-center justify-between h-16">
          {/* Logo */}
          {/* THE WORDMARK ALREADY CONTAINS THE BEE, in the bowl of the b. It is
              one or the other, never both, and this used to be both: the bee
              mark and the word side by side, in the header of every page.

              It was then set as TEXT, which was right while there was no asset
              to use, and wrong the moment there was. A wordmark is drawn, not
              typed: the b's bowl carries the bee and no font will ever produce
              it. So this is the artwork.

              Black on TRANSPARENT, not on white. The mark sits straight on the
              bar and takes its colour, so there is no plate with its own edges
              to line up. That is the same mistake the old 69KB JPEG made,
              which could not hold transparency and showed its square corners.

              alt is empty on purpose. The link already carries the accessible
              name, and repeating it makes a screen reader say Sabię twice. */}
          <Link href="/" className="flex items-center h-11 -ml-1 px-1" aria-label="Sabię, home">
            <Image
              src="/images/sabie-wordmark.png"
              alt=""
              width={157}
              height={84}
              priority
              // ONE MARK ACROSS A NAVIGATION, NOT TWO.
              //
              // The root view transition paints the outgoing page and the
              // incoming one together: ::view-transition-old(root) fades out
              // over 160ms while ::view-transition-new(root) fades in AND
              // slides up 18px. So for a sixth of a second there are two
              // complete pages on screen, offset.
              //
              // That was invisible while every page used this one bar, because
              // the two snapshots put the wordmark in the same place. The
              // front page now has its own bar: its mark sits at 32 rather
              // than 28 and is inverted to cream over the photograph. Two
              // marks, four pixels and up to eighteen apart, one white and one
              // ink. The founder's words: "when I scroll it's like in two
              // different positions, the white one is over the black one".
              //
              // A shared name makes the browser pair them and morph one into
              // the other instead of painting both. Safe because exactly one
              // of these two bars renders on any route; showsNavbar guarantees
              // it. The footer's wordmark is deliberately NOT named: a
              // duplicate name in one document breaks the whole transition.
              style={{ viewTransitionName: "sabie-mark" }}
              className="h-10 w-auto"
            />
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-body font-medium px-4 py-2 transition-all ${ isActive ?"text-ink bg-surface-sunken"
                      : "text-ink-muted hover:text-ink hover:bg-surface-sunken"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Auth CTA */}
          <div className="hidden md:flex items-center gap-3">
            {!loading && user ? (
              <>
              {/* SIGNED-IN DESTINATIONS, on desktop too. /bookings lived only
                  in the mobile menu, so a desktop visitor reached their own
                  bookings through Account or not at all; /trips would have
                  had the same problem the day it shipped. */}
              <Link href="/trips" className="text-body font-medium text-ink-muted hover:text-ink px-3 py-2 transition-colors">
                Trips
              </Link>
              <Link href="/bookings" className="text-body font-medium text-ink-muted hover:text-ink px-3 py-2 transition-colors">
                Bookings
              </Link>
              <Link href="/account" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
                {userProfile?.profileImage ? (
                  // ROUND, AND CROPPED. This carried neither, so a photograph that
                  // was not already square came out stretched, in a bordered
                  // SQUARE, directly beside the circular fallback it replaces.
                  // Found 26 Dec while fixing the front bar, which drew no
                  // photograph at all.
                  <Image
                    src={userProfile.profileImage}
                    alt=""
                    width={32}
                    height={32}
                    className="h-8 w-8 rounded-full border border-line object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                    <User size={16} className="text-primary" />
                  </div>
                )}
                <span className="text-body font-medium text-ink-body">
                  {userProfile?.fullName?.split(" ")[0] || "Account"}
                </span>
              </Link>
              </>
            ) : !loading ? (
              <>
                <Link href="/auth/login" className="text-body font-medium text-ink-muted hover:text-ink px-4 py-2 transition-colors">
                  Log in
                </Link>
                {/* GOLD, THROUGH THE RECIPE, and the comment that used to sit
                    here is the reason this needed saying out loud.

                    It read "PURPLE, because purple is the action. This was
                    gold, and the button it leads to on the signup page was
                    purple: the same act, two colours, one tap apart." Every
                    word of that is now false. The site was de-purpled,
                    --color-primary is charcoal, and globals.css states in
                    capitals that the action is gold and that charcoal marks
                    the things that are simply true. The comment survived the
                    colour change and went on justifying a hardcoded fill,
                    which is precisely the drift globals.css warns about.

                    And the bug it described is still here, inverted: the
                    signup page's own submit button goes through
                    BUTTON.variant.primary and is GOLD, so the button leading
                    to it was charcoal and the button it lands on was gold.
                    The same act, two colours, one tap apart.

                    So it takes the recipe rather than spelling a fill, which
                    is what stops this happening a third time. */}
                <Link
                  href="/auth/signup"
                  className={cx(BUTTON.base, BUTTON.variant.primary, "px-5 py-2.5 text-body")}
                >
                  Sign up
                </Link>
              </>
            ) : null}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="md:hidden -mr-2 w-11 h-11 inline-flex items-center justify-center text-ink-body"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-surface border-t border-line px-4 py-4 space-y-1">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`block text-body font-medium py-2.5 px-3 transition-colors ${isActive ?"text-ink bg-surface-sunken" : "text-ink-muted hover:text-ink"}`}
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            );
          })}
          <hr className="border-line my-2" />
          {user ? (
            <>
              <Link href="/account" className="block text-body font-medium py-2.5 px-3 text-ink-muted hover:text-ink" onClick={() => setMobileOpen(false)}>My Account</Link>
              <Link href="/trips" className="block text-body font-medium py-2.5 px-3 text-ink-muted hover:text-ink" onClick={() => setMobileOpen(false)}>Trips</Link>
              <Link href="/bookings" className="block text-body font-medium py-2.5 px-3 text-ink-muted hover:text-ink" onClick={() => setMobileOpen(false)}>My Bookings</Link>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="block text-body font-medium py-2.5 px-3 text-ink-muted" onClick={() => setMobileOpen(false)}>Log in</Link>
              <Link
                href="/auth/signup"
                className={cx(BUTTON.base, BUTTON.variant.primary, "mt-2 w-full py-3 text-body")}
                onClick={() => setMobileOpen(false)}
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
