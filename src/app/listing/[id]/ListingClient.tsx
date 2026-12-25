"use client";

import { useEffect, useState, useRef } from "react";
import { cardClass } from "@/lib/ui-recipes";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { MapPin, ChevronLeft, ChevronRight, ChevronDown, Wifi, Car, Coffee, Waves, Shield, ArrowRight, BookOpen, Globe, Clock, Users, Check } from "lucide-react";
import Button from "@/components/ui/Button";
import { mapFor } from "@/lib/listing-map";
import { resolveListing, getListingPrice, getListingPriceParts, getListingLocation, getListingType, getCategoryLabel, visitedBySabie, Listing } from "@/lib/listings";
import { useMoney } from "@/lib/useRates";
import { buildDisplayPrice } from "@/lib/display-price";
import { openingRows, openNow, serviceStyle, verificationLine, amenityLabel } from "@/lib/operator-info";
import { useReveal } from "@/lib/useReveal";
import { fetchBookingDecision, ASK, type BookingDecision } from "@/lib/booking-decision";
import ProfileServices, { hasPickableList } from "@/components/ProfileServices";
import RoomList from "@/components/RoomList";
import { offersOf } from "@/lib/shop-window";
import { menuOf } from "@/lib/listing-menu";
import { resolveProfileSections, CTA_LABEL } from "@/lib/profile-sections";
import type { ListingSnapshot } from "@/lib/listing-snapshot";
import BookingRequest from "@/components/BookingRequest";
import LoadError from "@/components/ui/LoadError";

const AMENITY_ICONS: Record<string, typeof Wifi> = {
  wifi: Wifi, parking: Car, pool: Waves, coffee: Coffee, security: Shield,
  kitchen: Coffee, gym: Users, spa: Waves, restaurant: Coffee,
};

export default function ListingClient({ snapshot }: { snapshot?: ListingSnapshot | null }) {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  // SEEDED FROM THE SERVER, so the first paint has a name, a photo and a
  // price list instead of a skeleton. The effect below still resolves the
  // listing and overwrites this; the snapshot only has to be right for the
  // moment before that lands.
  const [listing, setListing] = useState<Listing | null>((snapshot as Listing) ?? null);
  const [loading, setLoading] = useState(!snapshot);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadAt, setReloadAt] = useState(0);
  const [currentImage, setCurrentImage] = useState(0);
  // SWIPE, BECAUSE THE ARROWS ARE DESKTOP ONLY. They are hidden below sm to
  // keep a chevron off the business name, which left the dots as the only
  // way through seven photos on the surface where almost everyone is. A
  // gallery you cannot swipe on a phone reads as broken.
  //
  // Tracked in a ref rather than state: a re-render per touchmove to drag a
  // number across the screen is work for nothing, and the gesture only needs
  // to be judged once, at the end.
  const touchX = useRef<number | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [roomNames, setRoomNames] = useState<string[]>([]);
  // THE NIGHTS THEY ALREADY CHOSE. Asking for a date again, in a sheet,
  // after they picked check in and check out on the room screen, is the
  // kind of thing that makes a flow feel like separate pages stapled
  // together rather than one product.
  const [pickedStay, setPickedStay] = useState<{ checkIn: string; checkOut: string } | null>(null);
  // THE HOUR THEY ALREADY CHOSE on the offer screen, so the sheet does not
  // make them pick it again from a dropdown.
  const [pickedSlot, setPickedSlot] = useState<string | null>(null);
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [showAllDescription, setShowAllDescription] = useState(false);
  // THE PRICE NEVER LEAVES THE SCREEN. Airbnb keeps "£466 total" and
  // Reserve pinned the whole way down a listing, because the two questions
  // somebody is holding while they scroll are what does it cost and how do
  // I get it. This page answered both only at the very top, and only after
  // today's fix answered them at all.
  //
  // The bar appears once the card at the top has scrolled away, so there is
  // never a price in two places at once.
  const priceCardRef = useRef<HTMLDivElement | null>(null);
  const [priceGone, setPriceGone] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [slug, setSlug] = useState("");
  const [booking, setBooking] = useState(false);
  // Which row they tapped, so the sheet opens on it rather than on whatever
  // happens to be first. Tapping "Pedicure" and being shown "Acrylic" is the
  // difference between a menu and a form.
  const [pickedOffer, setPickedOffer] = useState("");
  const revealRef = useReveal();
  // ABOVE THE EARLY RETURNS, with the other hooks. Placed beside the price it
  // feeds, it sat after `if (loading)` and `if (!listing)`, so it was called on
  // some renders and not others: a conditional hook, which React throws on.
  const money = useMoney();

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setLoadFailed(false);
    setCurrentImage(0);
    setImageLoaded(false);
    resolveListing(id)
      .then((resolved) => {
        setListing(resolved?.listing ?? null);
        if (!resolved) return;
        setSlug(resolved.slug);
        // The link worked, but it was not the one we want people to keep. Swap
        // the address bar for the readable slug without adding a history entry,
        // so Back still goes where the visitor came from. replace(), never
        // push(), or a truncated link becomes a Back button that does nothing.
        if (!resolved.canonical) router.replace(`/listing/${resolved.slug}`, { scroll: false });
      })
      // A DROPPED CONNECTION IS NOT A DELETED BUSINESS. This caught every
      // failure into null, and null renders "Listing not found. This
      // listing may have been removed." So a Firestore blip, or a Lagos
      // mobile signal dropping for a second, told a traveller that a real
      // operator does not exist. Of the three places this sweep found, it
      // is the only one that makes a false claim about somebody's business.
      .catch(() => { setListing(null); setLoadFailed(true); })
      .finally(() => setLoading(false));
  }, [id, router, reloadAt]);



  // THE SAME SERVER ANSWER as the sheet, so the page cannot promise one
  // thing and the form say another. Asked without an offer, which gives the
  // listing's headline terms, which is what a page-level line should say.
  //
  // ABOVE THE EARLY RETURNS, and that is not a style choice. This sat below
  // `if (loading) return` and `if (!listing) return`, so a closed render ran
  // two fewer hooks than an open one and React tore the page down the moment
  // the listing arrived: "This page couldn't load". Exactly the fault fixed
  // in BookingRequest this morning, reintroduced here hours later.
  const [bookMode, setBookMode] = useState<BookingDecision>(ASK);
  useEffect(() => {
    if (!listing?.id) return;
    let live = true;
    fetchBookingDecision(listing.id, "").then((d) => { if (live) setBookMode(d); });
    return () => { live = false; };
  }, [listing?.id]);

  // ABOVE THE EARLY RETURNS, AND THAT IS THE WHOLE POINT OF WHERE IT SITS.
  //
  // This was below `if (loading) return` and `if (!listing) return`. So the
  // first render, with loading true, ran fifteen hooks and the second ran
  // sixteen. React treats a changing hook count as unrecoverable and throws,
  // which took every listing page down to the error boundary: "That did not
  // load" on a page that had loaded perfectly.
  //
  // BookingRequest carries the same warning for the same reason, four lines
  // above its own early return. Second time in this codebase.
  useEffect(() => {
    const el = priceCardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setPriceGone(!entry.isIntersecting),
      // A sliver still counts as present, so the bar does not flicker in
      // and out while somebody nudges the page.
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [listing?.id, loading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            {/* 4/3 on a phone, matching the hero and loading.tsx. This was
                2.2/1 against a hero of 4/3, so the page reflowed the moment
                the content arrived. */}
            <div className="aspect-[4/3] sm:aspect-[2.5/1] bg-surface-sunken animate-shimmer" />
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-4">
                <div className="h-8 w-2/3 bg-surface-sunken" />
                <div className="h-4 w-1/3 bg-surface-sunken" />
                <div className="h-32 bg-surface-sunken" />
              </div>
              <div className="h-64 bg-surface-sunken" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        {loadFailed ? (
          <LoadError what="this listing" onRetry={() => setReloadAt(Date.now())} />
        ) : (
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <MapPin size={32} className="text-primary/40" />
          </div>
          <h2 className="t-head text-ink">Listing not found</h2>
          <p className="text-ink-muted mt-2">This listing may have been removed.</p>
          <Link href="/" className="inline-flex items-center gap-2 mt-6 bg-primary text-white px-6 py-3 font-medium hover:bg-primary-dark transition-colors">
            Browse Listings
          </Link>
        </div>
        )}
      </div>
    );
  }

  const images = (listing.imageUrls || []).map((img) => typeof img === "string" ? img : img?.url).filter(Boolean) as string[];
  if (listing.coverImage && !images.includes(listing.coverImage)) images.unshift(listing.coverImage);
  const name = listing.businessName || listing.title || "Listing";
  const price = getListingPrice(listing, money);
  // THE PARTS, NOT THE SENTENCE. getListingPrice already returns "from
  // £4.50" when the figure is a floor, so prepending a styled "from" to it
  // rendered "from from £4.50". Reading the flag instead means the word is
  // said once, by whichever surface wants to style it.
  const priceBits = getListingPriceParts(listing, money);
  const location = getListingLocation(listing);
  // Ours to show on a page of our own, or the operator's own website. See
  // src/lib/listing-menu.ts: `menuPdfUrl` holds either, and four live
  // listings hold the second.
  const menu = menuOf(listing as Parameters<typeof menuOf>[0]);
  const placeMap = mapFor(listing as unknown as Record<string, unknown>, location || "");
  const category = getCategoryLabel(listing.role);
  const amenities = listing.selectedAmenities || listing.amenities || [];
  const openingWeek = openingRows(listing);
  const isOpenNow = openNow(listing);
  const style = serviceStyle(listing);
  const visitLine = verificationLine(listing);
  const type = getListingType(listing);
  // getListingPrice already appends the unit for the units it knows, so the
  // page rendered "₦2,250/person" with "per person" directly underneath it.
  // Only say it once, and only when the price line has not said it already.
  const priceUnit =
    listing.pricingUnit && !price.includes("/")
      ? `per ${listing.pricingUnit.replace("per_", "").replace(/_/g, " ")}`
      : "";
  /* THE SHOP WINDOW. On these listings the page belongs to the operator: no
     other businesses, no app poster, and Book finishes here. Everywhere else
     renders exactly as it did before, until the founder has seen these two. */
  const instant = bookMode.mode === "instant" || bookMode.mode === "deposit";
  // THE BUTTON SAYS WHAT IT DOES. A café "Books" nothing, it requests a
  // table; a stay shows rooms. Same resolver as the services section, so the
  // word on the button and the shape of the list below it cannot disagree.
  const ctaWord = CTA_LABEL[resolveProfileSections(listing ?? {}).bookCta];
  // ONE WAY IN, NEVER TWO, and the way to get there is NOT to hide the price.
  //
  // That rule is right: a single Book button above a list of seventeen
  // services cannot say which one it means. The remedy was wrong. This card
  // was suppressed entirely while a list existed, so on arrival at any
  // listing with services there was NO price anywhere on the page and NO
  // filled button anywhere on the page. Both of the listings the founder
  // opened are in that state, and what he reported seeing was "it just says
  // Open now. Solo book now".
  //
  // One action, which DELEGATES instead of competing: with a list and
  // nothing picked yet it carries the menu's own words and takes you to the
  // menu. Pick a row and the same button becomes that row's booking. So
  // there is exactly one control at every moment, and a price at every
  // moment, which is what the rule was trying to achieve.
  // TAKE THEM TO THE LIST, and move focus with the scroll. A scroll alone
  // leaves a keyboard user where they were, so the button would do nothing
  // they could perceive.
  const jumpToMenu = () => {
    const el = menuRef.current;
    if (!el) return setBooking(true);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    const first = el.querySelector<HTMLElement>("button, [href]");
    if (first) window.setTimeout(() => first.focus({ preventScroll: true }), 420);
  };

  const go = (delta: number) => {
    if (images.length < 2) return;
    setCurrentImage((i) => (i + delta + images.length) % images.length);
    setImageLoaded(false);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchX.current;
    touchX.current = null;
    if (start === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? start) - start;
    // 40px, so a tap with a shaky thumb does not change the photo and a
    // deliberate flick always does. Below that it was never a swipe.
    if (Math.abs(dx) < 40) return;
    go(dx < 0 ? 1 : -1);
  };

  const pickable = hasPickableList((listing ?? {}) as unknown as Record<string, unknown>);
  const chooseWord = resolveProfileSections(listing ?? {}).bookCta === "rooms"
    ? "Pick a room"
    : "Pick what you want";
  // AND THE ROOMS COUNT. hasPickableList reads services[], which is where
  // this page's list used to come from. The real rooms arrived from a
  // roomTypes subcollection and nothing told the button they existed, so on
  // a resort with seven rooms and no services the button said "See rooms"
  // and opened a booking sheet instead of going to them. There WAS a list;
  // the button was asking the wrong thing whether there was one.
  const hasList = pickable || roomNames.length > 0;
  const delegating = hasList && !pickedOffer;
  // The price of the row they chose, so the headline figure is no longer the
  // cheapest of everything while they are looking at something else. Null
  // until they choose, which is when the "from" price is the honest answer.
  const pickedPrice = pickedOffer
    ? (() => {
      const hit = offersOf(listing ?? {}).find((o) => o.name === pickedOffer);
      if (typeof hit?.price !== "number") return null;
      // THE GUEST'S CURRENCY, through the same converter as everything else
      // on the page. This hardcoded the naira symbol when it was written,
      // which showed a guest in London a figure in a currency they do not
      // think in, directly above a button asking them to pay it.
      return buildDisplayPrice({
        amount: hit.price,
        nativeCurrency: listing?.currency || "NGN",
        selectedCurrency: money.to,
        exchangeRates: money.rates,
        ratesReady: money.ready,
      }).display || null;
    })()
    : null;

  const bookingBlock = (
    <>
      {/* WHAT THEY PICKED, where they complete it. Two entry points competed
          here: a big "from" price with a Book button at the top, and a list
          of services with their own prices below. Nothing connected them, so
          a visitor could not tell which was the booking. Choosing a row now
          names it up here, and the price stops being the cheapest of
          everything and becomes the price of that thing. */}
      {pickedOffer ? (
        <p className="text-body text-ink-muted mb-1">{pickedOffer}</p>
      ) : null}
      {/* "from" WHEN IT IS A FLOOR. The figure was identical whether it was
          the cheapest of seventeen things or the price of the one thing they
          chose, so the same number meant two different promises. */}
      <div className="flex items-baseline gap-1.5 mb-1">
        {/* The word "from" comes from the price itself, which already knows
            whether this figure is a floor or the whole thing. Saying it
            again here is what produced "from from £4.50". */}
        <span className="t-figure text-ink">
          {pickedPrice ?? (priceBits.amount ? `${priceBits.from ? "from " : ""}${priceBits.amount}` : price)}
        </span>
      </div>
      <p className="text-body text-ink-muted mb-6">{priceUnit || "\u00A0"}</p>
      <>
          {/* BOOK FINISHES HERE. It used to be a link to the App Store, which
              asked a guest who arrived from an Instagram bio to install an app
              before they could ask a question. Now it opens the request form,
              and the store is offered afterwards, once there is a booking for
              the app to hold. */}
          <Button
            size="lg"
            block
            onClick={() => (delegating ? jumpToMenu() : setBooking(true))}
            iconRight={delegating ? <ChevronDown size={18} /> : <ArrowRight size={18} />}
          >
            {delegating ? chooseWord : ctaWord}
          </Button>
          {/* THE SERVER ALREADY DECIDES THIS, and the page did not know.
              canSellInstantly in onBookingRequestCreated confirms a request
              on the spot when the listing takes payment, is not a cafe and
              has an allocation. It has fired 14 times. Every listing's page
              still promised a 12 hour wait. */}
          <p className="text-caption text-ink-muted text-center mt-3">
            {instant
              // THE SERVER'S SENTENCE, WHOLE. This prefixed it with "Confirmed
              // on the spot." and bookingTerms already returns exactly that
              // for an instant listing, so the line read "Confirmed on the
              // spot. Confirmed on the spot." A deposit listing says
              // something different again, which is the reason the sentence
              // is composed there and not here.
              ? bookMode.why
              : bookMode.mode === "external"
                ? "They take bookings on their own system."
                : "Ask first, pay later. They have 12 hours to accept."}
          </p>
        </>
    </>
  );


  return (
    <div ref={revealRef} className="min-h-screen bg-surface">
      {/* Image Gallery */}
      <div className="relative bg-ink">
        <div className="max-w-6xl mx-auto">
          <div
            // w-full IS LOAD BEARING. An element carrying a
            // view-transition-name gets `contain: layout`, and a block with
            // an aspect-ratio and no explicit width then sizes to its
            // CONTENT. The content here is an <Image fill>, which is
            // absolutely positioned and therefore no content at all, so the
            // hero collapsed to a few hundred pixels in the top left corner
            // and the rest of the page ran full width beside it.
            // SQUARE, like every other photograph on this site. This carried
            // sm:rounded-b-3xl, a 24px curve on the bottom two corners of the
            // hero, which is the single largest photograph on the site and
            // the one the feed's tile morphs INTO. The feed's tiles went to a
            // radius of zero; this one did not, so the morph ended by growing
            // corners. Aman's property photography is square, and so is ours.
            className="relative w-full aspect-[4/3] sm:aspect-[2.5/1] overflow-hidden select-none"
            // THE OTHER END OF THE MORPH. The card sets this same name on
            // the photo you tapped, so the browser treats the two as one
            // element and animates between them: the picture travels from
            // the wall to the top of this screen instead of the wall
            // vanishing and a new picture appearing.
            style={{ viewTransitionName: "listing-hero" }}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            {images.length > 0 ? (
              <Image
                src={images[currentImage]}
                alt={name}
                fill
                className={`object-cover transition-all duration-700 ${imageLoaded ?"scale-100 blur-0" : "scale-105 blur-sm"}`}
                priority
                sizes="100vw"
                onLoad={() => setImageLoaded(true)}
              />
            ) : (
              <div className="w-full h-full bg-ink flex items-center justify-center">
                <MapPin size={64} className="text-ink/10" />
              </div>
            )}

            {/* Gradient overlays */}
            {/* ONE SCRIM, AND IT DOES THE WHOLE JOB. The title and the
                location each carried a drop-shadow as well, which is the
                crude version of this and reads as an outline round the
                letters rather than light on a photograph. Slightly stronger
                at the foot now that it is the only thing holding the text
                up. */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

            {/* Nav arrows */}
            {/* Desktop only. At phone width these sat at top-1/2 of a short
                hero, which put a chevron on top of the back button and across
                the first letter of the business name. A gallery on a phone is
                worked with the dots below, which are a real target now. */}
            {images.length > 1 && (
              <>
                <button
                  onClick={() => go(-1)}
                  aria-label="Previous photo"
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full glass hidden sm:flex items-center justify-center text-ink hover:bg-line-strong transition-all"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={() => go(1)}
                  aria-label="Next photo"
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full glass hidden sm:flex items-center justify-center text-ink hover:bg-line-strong transition-all"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}

            {/* Image dots */}
            {images.length > 1 && (
              <div className="absolute bottom-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 flex items-center gap-1 bg-black/40 px-2 py-1.5 backdrop-blur-sm">
                {images.slice(0, 8).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => { setCurrentImage(i); setImageLoaded(false); }}
                    aria-label={`Photo ${i + 1} of ${images.length}`}
                    aria-current={i === currentImage}
                    className="group/dot p-1.5"
                  >
                    <span
                      className={`block h-1.5 transition-all duration-300 ${i === currentImage ?"bg-white w-5" : "bg-white/50 w-1.5 group-hover/dot:bg-white/80"}`}
                    />
                  </button>
                ))}
                {images.length > 8 && <span className="text-white/70 text-caption pr-1">+{images.length - 8}</span>}
              </div>
            )}

            {/* THE HEART AND THE SHARE BUTTON ARE GONE. The heart did write
                a real save to Firestore, but there is no page anywhere that
                lists saved listings, so it filed things where nobody could
                ever look at them. Share duplicated what the browser's own
                share sheet does better, from a button that cost a corner of
                the photo. Back only. */}
            <div className="absolute top-4 left-4">
              <Link href="/" className="w-10 h-10 rounded-full glass flex items-center justify-center text-ink hover:bg-line-strong transition-all">
                <ChevronLeft size={20} />
              </Link>
            </div>

            {/* Title overlay at bottom */}
            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
              <div className="max-w-6xl mx-auto">
                {/* THE CATEGORY PILL IS GONE, for the reason it went from the
                    cards: a dark translucent badge sat on EVERY listing, and
                    a label that appears on everything tells you nothing while
                    costing you the corner of the photograph. The same word is
                    already a chip directly below the fold on this page, and
                    it is on the card you tapped to get here. */}
                <h1 className="t-title text-white">{name}</h1>
                {location && (
                  <p className="text-white/90 text-body mt-1.5 flex items-center gap-1.5">
                    <MapPin size={14} /> {location}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* THE FIRST SCREEN, on a phone. Name, city and the hero are in the
          overlay above; this is the price and the one thing we want a visitor
          to do, put where they land rather than a scroll and a half down the
          page in a sidebar that only exists on a desktop. Hidden at lg, where
          the sticky sidebar card carries it instead, so there is never more
          than one Book button on screen. */}
      <div ref={priceCardRef} className="lg:hidden max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        {/* CREAM AND A HAIRLINE, NOT WHITE AND A SHADOW. bg-card is #ffffff
            and this page is #FAF6ED, so the two panels that carry the whole
            booking decision were white rectangles floating on cream under a
            drop shadow. That is the same mistake the rail had down the left
            of the home page. A hairline is enough to say "this is a panel",
            and the one gold button inside it is what says "press here". */}
        <div className="bg-surface border border-line p-6">
          {bookingBlock}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-gutter sm:px-6 lg:px-8 py-10">
        {/* min-w-0 IS THE WHOLE BUG. A grid item defaults to
            min-width: auto, which means it refuses to shrink below its
            CONTENT. The room carousel inside this column scrolls
            horizontally and reaches past the gutter with -mx-4, so the
            column widened to fit it, the grid widened to fit the column,
            the page widened to fit the grid, and Chrome zoomed the entire
            document out to fit the page.
            
            That is why everything looked shrunk at once: the hero, the
            logo, the body text. It was never a hero bug. */}
        <div className="grid lg:grid-cols-3 gap-10">
          {/* Main */}
          <div className="min-w-0 lg:col-span-2 space-y-10">
            {/* Quick info pills */}
            {(type || location) && (
              <div className="flex flex-wrap gap-2 reveal">
                {type && (
                  <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary text-caption font-medium px-3.5 py-2">
                    <Globe size={12} /> {type}
                  </span>
                )}
              </div>
            )}

            {/* Description */}
            {listing.description && (
              <div className="reveal">
                <h2 className="t-head text-ink mb-4">About this place</h2>
                {/* CLAMPED, WITH A WAY DOWN. 28 of 60 descriptions run past
                    300 characters and one ran the full length of the page,
                    which pushes the menu, the hours and the map below where
                    anybody scrolls. Airbnb clamps to five lines and offers
                    Show more, and the reason is the same: a description is
                    worth reading, and it is not worth losing the rest of
                    the page to. Expanded, it stays expanded. */}
                <p
                  className={`text-ink-body leading-[1.8] whitespace-pre-line ${ showAllDescription ?"" : "line-clamp-6"
                  }`}
                >
                  {listing.description}
                </p>
                {listing.description.length > 300 && !showAllDescription && (
                  <button
                    type="button"
                    onClick={() => setShowAllDescription(true)}
                    className="mt-3 text-body font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                  >
                    Show more
                  </button>
                )}
              </div>
            )}

            {/* Amenities */}
            {amenities.length > 0 && (
              <div className="reveal">
                <h2 className="t-head text-ink mb-5">What this place offers</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {amenities.slice(0, 12).map((a) => {
                    const IconComp = AMENITY_ICONS[a.toLowerCase()] || Check;
                    return (
                      <div key={a} className="flex items-center gap-3 p-3.5 bg-card border border-line group hover:border-secondary/20 transition-colors">
                        <div className="w-9 h-9 bg-primary/12 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <IconComp size={16} className="text-primary" />
                        </div>
                        <span className="text-body font-medium text-ink">{amenityLabel(a)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── WHO RUNS THIS PLACE, AND WHEN IT IS OPEN ──
                The page knew almost nothing about the business: a name, a
                description, a price. The ad documents carry far more that
                nothing read. Measured across the 38 public listings:
                openingHours on 100%, businessModel on 47%, a named rep on 53%.

                NOT SHOWN, deliberately: phone, WhatsApp and Instagram, which
                are on 95%, 84% and 79% of documents. Publishing an operator's
                direct line turns a marketplace into a directory, and the
                booking request is the only thing that creates a record and
                earns the commission that paid for the visit. */}
            {/* WHAT YOU CAN BOOK, DIRECTLY AFTER WHAT THE PLACE HAS.
                It sat below the map and the opening hours, so somebody
                reading down the page met the address and the Tuesday
                hours before they met a single room. Amenities answer
                what is here; this answers what you can have. They
                belong next to each other, and the things that tell you
                where it is and when it opens come after you know what
                you are going for. */}
            {/* WHERE THE BUTTON ABOVE SENDS YOU when there is a list. The
                ref is what lets one action delegate to the list instead of
                the page hiding its own price to avoid competing with it. */}
            <div ref={menuRef} className="scroll-mt-24 space-y-10">
              {/* THE REAL ROOMS, with their photographs. A stay's rooms live
                  in a roomTypes or stayUnits subcollection and this page had
                  never read either: it rendered the room NAMES that Scout
                  also writes into services[], which is why tapping one
                  showed nothing and why some pages listed the rooms twice.
                  All 30 room documents in production carry media. */}
              {listing.role && listing.id && (
                <RoomList
                  role={listing.role}
                  docId={listing.id}
                  fallbackCurrency={listing.currency || "NGN"}
                  onPick={(name, stay) => { setPickedOffer(name); setPickedStay(stay ?? null); setBooking(true); }}
                  onRooms={setRoomNames}
                />
              )}
              <ProfileServices
                listing={listing as unknown as Record<string, unknown>}
                currency={listing.currency || "NGN"}
                hideNames={roomNames}
                roomsShown={roomNames.length > 0}
                onPick={(name, slot, day) => { setPickedOffer(name); setPickedSlot(slot ?? null); setPickedDay(day ?? null); setBooking(true); }}
              />
            </div>

            {/* WHERE YOU'LL BE. 50 of 60 live listings carry real
                coordinates and this page has never drawn one: MapPin is
                imported four times here purely as decoration.

                A PRECISE PIN. Airbnb blurs a home to a radius and says the
                exact address follows booking, because a home is somebody's
                house. These are businesses, and being findable is the whole
                point, so a vague circle would answer "where is it" worse
                than no map at all. */}
            {placeMap && (
              <div className="reveal">
                <h2 className="t-head text-ink mb-1">Where you will be</h2>
                <p className="mb-4 text-body text-ink-muted">{placeMap.label}</p>
                <div className="overflow-hidden border border-line bg-surface-sunken">
                  <iframe
                    src={placeMap.embedSrc}
                    title={`Map of ${listing.businessName || "this place"}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="block h-64 w-full border-0 sm:h-80"
                  />
                </div>
                <a
                  href={placeMap.mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 text-body font-medium text-secondary-ink underline underline-offset-4"
                >
                  <MapPin size={15} /> Open in maps
                </a>
              </div>
            )}

            {(openingWeek.length > 0 || style || visitLine) && (
              <div className="reveal">
                <h2 className="t-head text-ink mb-5">Good to know</h2>

                <div className={`divide-y divide-line ${cardClass({ pad:"none" })}`}>
                  {visitLine && (
                    <div className="flex items-start gap-3 p-4">
                      <Shield size={16} className="text-primary shrink-0 mt-0.5" />
                      <span className="text-body text-ink">{visitLine}</span>
                    </div>
                  )}

                  {style && (
                    <div className="flex items-start gap-3 p-4">
                      <Users size={16} className="text-primary shrink-0 mt-0.5" />
                      <span className="text-body text-ink">{style}</span>
                    </div>
                  )}

                  {openingWeek.length > 0 && (
                    <div className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <Clock size={16} className="text-primary shrink-0" />
                        <span className="text-body font-medium text-ink">Opening hours</span>
                        {/* Only when we can actually tell. `null` means the
                            document says nothing about today, and rendering
                            that as "Closed" would send somebody to a locked
                            door on a day the place was open. */}
                        {isOpenNow === true && (
                          <span className="text-caption font-medium text-primary bg-primary/10 px-2 py-0.5">Open now</span>
                        )}
                        {isOpenNow === false && (
                          <span className="text-caption font-medium text-ink-muted bg-surface-sunken px-2 py-0.5">Closed now</span>
                        )}
                      </div>
                      <dl className="space-y-1.5">
                        {openingWeek.map((row) => (
                          <div key={row.day} className="flex justify-between gap-4 text-body">
                            <dt className="text-ink-muted">{row.label}</dt>
                            <dd className={row.closed ? "text-ink-muted" : "text-ink font-medium"}>{row.hours}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* THE SERVICES, AS THE APP SHOWS THEM. Three shapes, because
                they are three different transactions: a stay sold by the
                night, a café menu read by category, and a service with tiers
                under it. resolveProfileSections picks, using the same rules
                as sectionRouter.js so the two surfaces cannot disagree about
                the same business. */}

            {/* THE MENU, AND WHOSE IT IS.
            
                This was `listing.menuPdfUrl &&` and a bare anchor at that
                string, opened in a new tab. Two things were wrong with it.
            
                First, the address. For most listings the string is a file
                in our own bucket, so a visitor who tapped "See the menu"
                landed on a page whose address bar read
                firebasestorage.googleapis.com, with nothing of ours around
                it and no way back. It now goes to /listing/<slug>/menu,
                which serves the same bytes under our own name.
            
                Second, the condition. hasMenu counts photographs, so
                thirteen listings with menu photographs and no file had
                cards promising "See the menu" and a page with no menu on
                it. menuOf reads both, so those thirteen have one now.
            
                And four operators put their own website in that field
                rather than a file. Those keep leaving the site, with the
                host on the label so nobody is surprised by where they
                land: wrapping sainte.cafe in our chrome would be a worse
                bug than the one being fixed. */}
            {menu.kind === "ours" && (
              <div className="reveal">
                {/* A NEW TAB, THE SAME AS BEFORE. The only thing wrong with
                    the old link was the address it went to: "I didn't say
                    like open it inside the web, like open it on a new
                    browser. It should not just show Firebase."

                    So a menu that is one document opens as one document, in
                    the browser's own viewer, in its own tab. ./menu/file
                    streams the same bytes out of the bucket under this
                    domain, so the address bar reads sabieapp.com and
                    nothing else changes.

                    Photographs cannot be one document, and several images
                    need somewhere to be. Those, and the six listings with a
                    file AND photographs, go to ./menu, which is a page of
                    ours rather than a viewer. */}
                <a
                  href={menu.file && menu.photos.length === 0
                    ? `/listing/${slug || id}/menu/file`
                    : `/listing/${slug || id}/menu`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-body font-medium text-primary hover:underline underline-offset-4"
                >
                  <BookOpen size={16} /> See the menu
                </a>
              </div>
            )}
            {menu.kind === "theirs" && (
              <div className="reveal">
                <a
                  href={menu.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-body font-medium text-primary hover:underline underline-offset-4"
                >
                  <Globe size={16} /> See the menu on {menu.host}
                </a>
              </div>
            )}
          </div>

          {/* Sidebar — Booking Card */}
          <div className="min-w-0 lg:col-span-1">
            <div className="sticky top-24 bg-surface border border-line p-7">
              {/* The sidebar carries it too, always. Where there is a list
                  the button delegates to the list rather than competing
                  with it, so one control is still the whole truth. */}
              <div className="hidden lg:block">
                {bookingBlock}
                <div className="my-6 border-t border-line" />
              </div>

              {/* Quick info */}
              <div className="space-y-4 text-body">
                {type && (
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Type</span>
                    <span className="font-medium text-ink text-right max-w-[60%]">{type}</span>
                  </div>
                )}
              </div>

              <div className="my-6 border-t border-line" />

              {/* WHAT IS ACTUALLY TRUE OF EVERY LISTING, and nothing else.
                  This used to show "Instant confirmation" and "Free
                  cancellation" on every listing outside the shop window. Both
                  are false and the code already knew it: the shop-window
                  branch dropped exactly those two, because the real model is
                  a request the business has 12 hours to accept, and Sabię has
                  no cancellation policy of its own to give away for free. 36
                  of the 38 live listings took the non-shop-window branch, so
                  the false pair was what almost everybody saw.

                  "Verified listing" went too, on both branches. The site never
                  reads isVerifiedBusiness, verifiedMethod, visitedAt or the
                  verification photo, so it cannot tell a verified business
                  from an unverified one and was asserting it on all of them.
                  Wiring the real four-field gate in is the fix worth doing;
                  claiming it in the meantime is not.

                  The visit badge is now READ, not asserted: visitedBySabie()
                  checks the record, and 6 of the 38 public listings do not
                  carry the visit, so they correctly do not get the badge.

                  "THE BUSINESS REPLIES WITHIN 12 HOURS" IS GONE, and it was
                  not a wording problem. A traveller has never been able to
                  message a business on this platform: the model is browse,
                  basket, pay, and an operator hears at settlement and never
                  at intent. So the line promised a channel that does not
                  exist, under an icon implying somebody is waiting on the
                  other end of it.

                  The twelve hours is real, but it is the window an operator
                  has to ACCEPT a request, which bookingTerms already says on
                  the button itself where it applies. It is not a reply time
                  and it belongs nowhere near a trust badge. */}
              <div className="space-y-3">
                {([
                  ...(visitedBySabie(listing) ? [{ icon: Shield, text: "Visited by Sabię" }] : []),
                ]).map((badge) => (
                  <div key={badge.text} className="flex items-center gap-2.5 text-caption text-ink-muted">
                    <badge.icon size={14} className="text-primary shrink-0" />
                    {badge.text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* THE BAR. At the page root, not inside a section, because every
          section here wears .reveal and a transform makes its own containing
          block for anything fixed. That is the bug that put the room gallery
          in the middle of the page. */}
      {listing && (
        <>
        <div
          className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] pt-3 transition-transform duration-200 lg:hidden ${ priceGone ?"translate-y-0" : "translate-y-full"
          }`}
          aria-hidden={!priceGone}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-body truncate font-medium text-ink">
                {pickedPrice ?? (priceBits.amount ? `${priceBits.from ? "from " : ""}${priceBits.amount}` : price)}
              </p>
              {/* WHAT THE FIGURE COVERS, which is the thing "£466 total"
                  gets right: a number with no unit beside it is a guess.
                  But "Total" under a FROM price is a lie, and a worse one
                  than saying nothing: it is the cheapest of several things
                  and the bill will be larger. The word "from" above has
                  already explained it. */}
              <p className="truncate text-caption text-ink-muted">
                {pickedOffer || priceUnit || (priceBits.from ? "Cheapest option" : "Total")}
              </p>
            </div>
            <Button
              size="lg"
              onClick={() => (delegating ? jumpToMenu() : setBooking(true))}
              // Not reachable by tab while it is off screen.
              tabIndex={priceGone ? undefined : -1}
            >
              {delegating ? chooseWord : ctaWord}
            </Button>
          </div>
        </div>

        <BookingRequest listing={listing} open={booking} initialOffer={pickedOffer} initialStay={pickedStay} initialSlot={pickedSlot} initialDay={pickedDay} onClose={() => setBooking(false)} />
        </>
      )}
    </div>
  );
}
