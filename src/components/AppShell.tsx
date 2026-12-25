"use client";

// The shell, so browsing and talking are not two different websites.
//
// WHAT WAS WRONG. This site was pages that replace each other: a Navbar, a
// page, a Footer. To answer a message you left what you were looking at, and
// to go back to it you lost your place. The app has a bar that never goes
// away, so a trip chat is always one tap from the feed.
//
// TikTok and Snapchat solve the same problem on the web with a persistent
// left rail: the feed scrolls beside it and Messages sits there the whole
// time, carrying its unread count. That is what this is. On a phone it is the
// bottom bar the app already has, because a rail on a 390px screen is a
// scroll-killer and a thumb cannot reach the top of the window.
//
// It is deliberately NOT on the marketing and legal pages. Those are a
// website and should read as one; the app shell belongs to the surfaces a
// signed-in person lives in.

import { useEffect, useState } from "react";
import { COUNT_BADGE } from "@/lib/ui-recipes";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Home, MessageSquare, ShoppingBag, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { watchMyTrips } from "@/lib/trips";
import { showsShell, showsBottomBar, showsFooter, showsNavbar } from "@/lib/app-shell";

// FIVE, like the app's bar. A sixth would put six 65px targets on a 390px
// screen, and Bookings is already one tap away inside Account
// (account/page.tsx:59), where a record of what you have already paid for
// belongs more than it does beside a basket you have not.
// NO SEARCH TAB. The search box is ON the home feed, in the bar that also
// carries the city and the categories, so a Search tab would be a second
// door into a room you are already standing in. TikTok has one because its
// home is a video you cannot search; ours is a list of places with a box
// over it.
/** One entry in the bottom bar or the rail. Named, so the rail can merge
 *  its own extra into the list without the union losing `badge`. */
interface Tab {
  href: string;
  label: string;
  icon: typeof Home;
  exact?: boolean;
  needsAuth?: boolean;
  badge?: boolean;
}

const TABS: Tab[] = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/trips", label: "Chat", icon: MessageSquare, needsAuth: true, badge: true },
  // CART, WHICH IS WHAT THE APP CALLS IT.
  //
  // This said "Trip", one tab along from "Chat", which points at /trips. So
  // the tab named Trip was the basket and the tab named Chat was the trips,
  // and the founder read the bar and tapped the wrong one: "trips, for some
  // people, even when you confuse me, I thought it was our chat".
  //
  // The app's bottom bar is Home, Wander, Search, Inbox, Cart
  // (MinimalCustomTabBar.js:835). It ends on the bag and calls it Cart, so
  // this does too.
  { href: "/cart", label: "Cart", icon: ShoppingBag, needsAuth: true },
  { href: "/account", label: "Account", icon: User, needsAuth: true },
];

/**
 * The rail's own extra.
 *
 * Bookings existed in the header and in the phone's drawer and NOWHERE in
 * the rail, so the one place a desktop visitor looks for navigation was the
 * one place that could not take them to what they had booked. It is not in
 * TABS because the phone's bottom bar is five thumbs wide already and the
 * app's own bar does not carry it either; the rail has 628 spare pixels.
 */
const RAIL_ONLY: Tab[] = [
  { href: "/bookings", label: "Bookings", icon: CalendarCheck, needsAuth: true, exact: false },
];

/**
 * The quiet half of the rail.
 *
 * THESE PAGES ARE UNREACHABLE FROM THE FEED ON A DESKTOP. showsFooter is
 * isMarketingRoute, so the footer that carries them is deliberately absent
 * from every app surface, and the header offers one of them. On a phone that
 * is fine, the drawer is a tap away. On a desktop the rail is the whole of
 * the navigation and it was four links and 628 pixels of nothing, 75% of its
 * height.
 *
 * Not a sitemap, and not the footer moved. Five links a visitor actually
 * asks for, at the bottom, in the quietest weight the scale has. The feed
 * still does not end in one, which is what that rule was about.
 */
const RAIL_PAGES = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export default function AppShell({
  children,
  // Passed as a slot rather than imported, so Footer stays a server component
  // and this client component still decides where it belongs. It is wrong on
  // a full-height chat: you would scroll past the conversation to find it.
  footer,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const pathname = usePathname() || "/";
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  // The count that makes "scroll and chat" real: without it somebody has to
  // open the thread to find out whether to open the thread.
  useEffect(() => {
    if (!user) { setUnread(0); return; }
    return watchMyTrips(user.uid, (trips) => {
      setUnread(trips.reduce((n, t) => n + (t.unreadCounts?.[user.uid] || 0), 0));
    });
  }, [user]);

  // The rule lives in src/lib/app-shell.ts so it can be tested. The first
  // version of it was inline and matched prefixes with startsWith, so
  // "/aboutface" counted as "/about" and would have lost its bar; the test
  // caught that before this shipped.
  // Three questions, not one. See src/lib/app-shell.ts: conflating them is
  // what put a footer under the chat and scrolled the page instead of the
  // thread.
  const show = showsShell(pathname);
  const bar = showsBottomBar(pathname);
  const withFooter = showsFooter(pathname);

  // EVERY TAB, SIGNED IN OR NOT.
  //
  // These used to be filtered out until somebody signed in, so a signed-out
  // visitor saw a two-item rail and no evidence that Sabię has chat, a trip
  // or an account at all. That is not what the apps this borrows from do:
  // TikTok's signed-out sidebar still lists Following, Upload and Profile,
  // and Snapchat Web still shows Chat. They show the door and ask for a key
  // when you reach for it.
  //
  // A tab that needs an account sends you to sign in and comes back to where
  // you were pointed, so the trip is not lost in the detour.
  const tabs = TABS;

  return (
    <>
      {show && (
        <nav
          aria-label="Sabię"
          // md, NOT lg. An iPad in portrait is 768px wide and was getting the
          // phone's bottom bar: 768 pixels of screen laid out for a thumb,
          // with no rail and no sense that there is room for anything. The
          // rail is 224px, which leaves 544 on the narrowest tablet, more
          // than a phone has in total.
          // CREAM, NOT WHITE, and this was most of what was wrong with it.
          // bg-card is #ffffff and the page, the navbar above it and the feed
          // beside it are all #FAF6ED. So a pure white panel ran the full
          // height of the window down the left of a cream page, under a cream
          // navbar, with a hairline between them doing nothing: the panel was
          // announcing itself by colour. Every reference measured puts its
          // navigation on the same ground as the page and lets one rule do
          // the separating. One hairline, one ground.
          className="fixed left-0 top-16 bottom-0 z-30 hidden w-56 flex-col gap-0.5 overflow-y-auto border-r border-line bg-surface px-3 py-6 md:flex"
        >
          {[...tabs, ...RAIL_ONLY].map((t) => {
            const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
            const Icon = t.icon;
            const href = t.needsAuth && !user
              ? `/auth/login?next=${encodeURIComponent(t.href)}`
              : t.href;
            return (
              <Link
                key={t.href}
                href={href}
                aria-current={active ? "page" : undefined}
                // NO BOX, AND NOTHING BOLD. The current page was a filled
                // rounded-xl panel with its label at weight 700, which made
                // the navigation both the only rounded container left on the
                // site and the heaviest type on the screen, beside card names
                // that are now 16px at 500. Hover painted another fill.
                //
                // A 2px rule on the rail's own edge says "here" instead. It
                // is how an editorial nav marks a section, it costs no
                // container, and it reads at a glance in a way a colour shift
                // alone would not. The label carries the rest: ink at weight
                // 500 against faint ink at 400, which is exactly the two-step
                // a card uses for its name against its place.
                //
                // 14px, not 16. Chrome should sit BELOW content, and the rail
                // was setting its labels at the same size as the name of a
                // business.
                className={`relative flex items-center gap-3 py-2 pl-4 pr-3 text-body transition-colors ${ active ?"font-medium text-ink" : "font-normal text-ink-faint hover:text-ink"
                }`}
              >
                {active && (
                  <span aria-hidden className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-ink" />
                )}
                <span className="relative">
                  {/* 18px at stroke 1.5, down from 22 at the lucide default
                      of 2. The icons were the largest and heaviest marks in
                      the window, louder than the photographs they sit beside. */}
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                  {t.badge && unread > 0 && (
                    <span className={`absolute -right-1.5 -top-1.5 min-w-[16px] text-center leading-4 ${COUNT_BADGE}`}>
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </span>
                {t.label}
              </Link>
            );
          })}

          {/* mt-auto, so it sits on the bottom edge however tall the rail
              is, and the 628px of nothing becomes the gap between the two
              groups rather than a stretch of panel after the last link. */}
          <div className="mt-auto flex flex-col gap-0.5 border-t border-line pt-4">
            {RAIL_PAGES.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={pathname === l.href ? "page" : undefined}
                className={`flex items-center gap-3 py-1.5 pl-4 pr-3 text-caption transition-colors ${ pathname === l.href ?"font-medium text-ink"
                    : "text-ink-faint hover:text-ink"
                }`}
              >
                {/* THE SAME GAP THE ICONS LEAVE, as an empty box rather than
                    a hand-measured indent. These links have no icon, so at a
                    plain pl-4 they started 30px to the left of every label
                    above them: two left edges in one 224px column, which is
                    the kind of thing that reads as "off" without anybody
                    being able to say why. Sized from the icon, so changing
                    the icon moves both. */}
                <span aria-hidden className="h-[18px] w-[18px] shrink-0" />
                {l.label}
              </Link>
            ))}
          </div>
        </nav>
      )}

      {/* The rail is fixed, so the page is inset rather than pushed. The
          bottom padding is the phone bar plus the home indicator under it;
          the footer sits inside this, or the bar covers its last rows. */}
      {/* THE SHARED TOP BAR IS FIXED AND 64px TALL, so every page it covers
          has to start below it. The front page is the one page it does not
          cover: its own masthead floats over a full-bleed photograph, and
          64px of padding there put a cream strip above the picture with the
          masthead's cream-coloured links sitting on it, invisible. */}
      {/* WHAT THE LAYOUT THINKS THE ROUTE IS, written where a fetch can read
          it. On 25 Dec the shared chrome rendered on top of the front page's
          own on the live site and nowhere else, which means usePathname()
          returns something there that it never returns locally. Normalising
          falsy values did not fix it, so the value is a path and is not "/",
          and there is no way to learn which from here without asking the
          page. It costs one attribute and it would have saved an hour. */}
      <div
        data-path={pathname === undefined ? "undefined" : pathname === null ? "null" : String(pathname)}
        className={`${showsNavbar(pathname) ? "pt-16" : ""} ${show ? "md:pl-56" : ""}`.trim() || undefined}
      >
        <div data-chrome={bar ? "body" : undefined} className={bar ? "pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0" : undefined}>
          {children}
          {/* NO FOOTER ON AN APP SURFACE. A feed you scroll for ever does not
              end in a sitemap, and TikTok, Snapchat and Amazon's own product
              pages do not carry one. It stays on the marketing and legal
              pages, which is where somebody looks for it. */}
          {withFooter && footer}
        </div>
      </div>

      {bar && (
        <nav
          aria-label="Sabię"
          // data-chrome, so globals.css can shrink this on a short screen.
          // A phone in landscape has about 380px of height and this bar
          // plus the navbar were taking a third of it.
          data-chrome="bar"
          // Cream, for the reason the rail is: this was the one white
          // surface on a phone screen that is otherwise entirely cream and
          // photographs, so the tab bar read as a strip bolted to the bottom
          // rather than the foot of the page.
          className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom,0px)] md:hidden"
        >
          {tabs.map((t) => {
            const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
            const Icon = t.icon;
            const href = t.needsAuth && !user
              ? `/auth/login?next=${encodeURIComponent(t.href)}`
              : t.href;
            return (
              <Link
                key={t.href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-caption font-medium ${ active ?"text-primary" : "text-ink-muted"
                }`}
              >
                <span className="relative">
                  <Icon className="h-[22px] w-[22px]" />
                  {t.badge && unread > 0 && (
                    <span className={`absolute -right-2 -top-1.5 min-w-[16px] text-center leading-4 ${COUNT_BADGE}`}>
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </span>
                {t.label}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
