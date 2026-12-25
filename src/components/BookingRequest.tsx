"use client";

/**
 * Asking to book, in a phone browser, with no app installed.
 *
 * THE MODEL IS UNCHANGED. The guest REQUESTS. The operator has 12 hours to
 * accept. Payment comes after that, elsewhere. Nothing here takes money, and
 * nothing here confirms a booking, because neither is this screen's to give.
 *
 * WHAT IT REFUSES TO DO. It never tells a guest their request was sent unless
 * the write came back with a document id. A cheerful confirmation over a
 * failed write is the worst outcome available here: the guest waits twelve
 * hours, the operator never heard, and the first anybody knows is somebody
 * turning up.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { X, Check, Loader2, AlertTriangle, ChevronDown, MapPin, Minus, Plus } from "lucide-react";
import { sendBookingRequest, BookingError } from "@/lib/book";
import { offersOf, slotsFor, policyLines, addressOf, type Offer } from "@/lib/shop-window";
import { offerTotal } from "@/lib/offer-total";
import { breakdownOf, feeLabel, TRAVELLER_FEE_PERCENT } from "@/lib/traveller-fee";
import { nightsBetween } from "@/lib/stay";
import { slotChoices, hasSlots, clockSlots } from "@/lib/slots";
import { useAuth } from "@/contexts/AuthContext";
import { addToTrip } from "@/lib/cart";
import { fetchBookingDecision, ASK, type BookingDecision } from "@/lib/booking-decision";
import { buildDisplayPrice, formatPriceWithCurrency, billDecimals } from "@/lib/display-price";
import { watchBookingCode, type CodeState } from "@/lib/booking-code";
import PayStep, { canPay } from "./PayStep";
import KeepThisBooking from "./KeepThisBooking";
import { oneLine as cancellationLine, OPERATOR_CANCELS } from "@/lib/cancellation";
import Button from "./ui/Button";
import { ROW_ACTION, ROW, fieldClass, cardClass } from "@/lib/ui-recipes";
import { startPayment, PayError, type PayIntent } from "@/lib/pay";
import { useMoney } from "@/lib/useRates";
import { nativeCurrencyOf } from "@/lib/listing-price";
import { APP_STORE_URL } from "@/lib/app-links";
import type { Listing } from "@/lib/listings";

/** Today, in the yyyy-mm-dd a date input wants, in the GUEST's timezone.
 *  Built from local parts rather than toISOString(), which is UTC and puts
 *  anyone west of Greenwich a day behind for part of every day. */
function todayLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Our own formatting, never the browser's locale: a date shown as 09/15/2026
 *  to a guest in Lagos is a different day to half the people reading it. */
function readableDate(value: string): string {
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return value;
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

export default function BookingRequest({
  listing,
  open,
  onClose,
  initialOffer,
  initialStay,
  initialSlot,
  initialDay,
}: {
  listing: Listing;
  open: boolean;
  onClose: () => void;
  /** The row they tapped on the page, if they came in that way. */
  initialOffer?: string;
  /** Nights already chosen on the room screen, so this does not ask again. */
  initialStay?: { checkIn: string; checkOut: string } | null;
  /** And the hour chosen on an offer screen, for the same reason. */
  initialSlot?: string | null;
  /** And the day, which that screen now asks for before the hour. */
  initialDay?: string | null;
}) {
  // So a payment made while signed in puts that person's name on the trip
  // rather than "Guest". A guest booking still works with neither.
  const { user, userProfile } = useAuth();
  // MEMOISED, AND THAT IS NOT A PERFORMANCE NOTE. offersOf returns a NEW
  // ARRAY every render, and this value is a dependency of the effect that
  // resets the sheet when it opens. So the effect ran after every single
  // render. That was harmless while it only called setOffer with the value
  // already set, and became a trap the moment I put setStep("when") in it:
  // press Next, the step changes, the component re-renders, the effect
  // fires, the step is reset. Nothing happens, for ever.
  const offers = useMemo(() => offersOf(listing), [listing]);
  const [offer, setOffer] = useState<string>(initialOffer || offers[0]?.name || "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  // A STAY'S SECOND DATE. Empty for everything that is not a stay, which
  // is most of this catalogue: a haircut has a date and a time.
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  // THREE SHORT SCREENS INSTEAD OF ONE LONG ONE. Seven fields at once put
  // the total below the fold of the phone keyboard, so the figure somebody
  // is agreeing to was the one thing they could not see while agreeing.
  const [step, setStep] = useState<"when" | "you" | "review">("when");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sentId, setSentId] = useState<string | null>(null);
  // Declared HERE, with the rest, not beside the handler that uses it. A
  // useState after `if (!open) return null` is a hook that runs on some
  // renders and not others, which is the rule-of-hooks break the guard in
  // hooksAfterReturn caught before this shipped.
  const [adding, setAdding] = useState(false);
  // The card step. intent holds the server's client secret once it has said
  // yes; paid is only ever set by Stripe confirming the charge succeeded.
  const [intent, setIntent] = useState<PayIntent | null>(null);
  const [paid, setPaid] = useState(false);
  const firstField = useRef<HTMLSelectElement | HTMLInputElement | null>(null);

  // One key per opening of this form, so a guest who taps Send twice on a slow
  // connection does not put two requests in the operator's inbox.
  const idempotencyKey = useRef<string>("");
  // TAPPING A DIFFERENT ROW CHANGES THE CHOICE. useState only reads its
  // initial value once, so without this a guest who closed the sheet, tapped
  // Pedicure and reopened it would still be looking at Acrylic.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!open) { wasOpen.current = false; return; }
    // ONLY ON THE OPENING EDGE. Even with offers memoised, a reset that
    // runs whenever this effect happens to re-run is a step counter any
    // unrelated change can rewind. It resets when the sheet OPENS and at
    // no other time.
    const justOpened = !wasOpen.current;
    wasOpen.current = true;
    if (!justOpened) return;
    if (initialOffer && offers.some((o) => o.name === initialOffer)) setOffer(initialOffer);
    // THE NIGHTS THEY ALREADY CHOSE. Arriving here from a room screen with
    // check in and check out already picked, and being asked for a date,
    // is what makes a flow feel like separate pages stapled together.
    if (initialDay) setDate(initialDay);
    if (initialSlot) setTime(initialSlot);
    if (initialStay?.checkIn) {
      setDate(initialStay.checkIn);
      setCheckOut(initialStay.checkOut);
    }
    // AND BACK TO THE FIRST STEP. Closing on the review and reopening would
    // otherwise land somebody on a summary of a booking they had abandoned.
    setStep("when");
  }, [open, initialOffer, initialStay, initialSlot, initialDay, offers]);

  useEffect(() => {
    if (!open) return;
    idempotencyKey.current =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setError(null);
    firstField.current?.focus();
  }, [open]);

  // The page behind must not scroll while this is over it.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const chosen: Offer | undefined = offers.find((o) => o.name === offer);
  // The operator's own hours for the thing being booked, or a plain clock
  // where they have set none.
  //
  // ONE CONTROL, NOT TWO. 32 of 49 listings carry no timeSlots, and this
  // field used to fall back to a bare native clock field. Safari
  // draws an empty one of those as a blank rounded box: no placeholder, no
  // hh:mm, nothing. The founder opened the sheet on an apartment and said
  // "I cannot pick the time, the picker sucks", which is a fair description
  // of a control that looks like nothing.
  //
  // Falling back HERE rather than in the markup means availability,
  // the greyed-out past times, the days a service does not run, the effect
  // that clears a time that has stopped being takeable, all of it already
  // works for both cases, and the second branch of the field goes away
  // rather than being fixed.
  const operatorSlots = slotsFor(listing, offer);
  const slots = operatorSlots.length ? operatorSlots : clockSlots();
  // WHICH OF THOSE TIMES CAN STILL BE TAKEN. shop-window's slotsFor lists
  // the operator's times and stays the only place that does; this decides
  // availability, which is the part nothing did. The service's own days and
  // notice period come from the chosen row.
  const slotRules = (() => {
    const rows = (listing as unknown as { services?: Record<string, unknown>[] })?.services ?? [];
    const wanted = (offer || "").trim().toLowerCase();
    const row = rows.find((r) => String(r?.name ?? "").trim().toLowerCase() === wanted);
    return {
      slots,
      availableDays: Array.isArray(row?.availableDays) ? (row!.availableDays as string[]) : undefined,
      leadTimeHours: typeof row?.leadTime === "number" ? (row.leadTime as number) : undefined,
    };
  })();
  const takeable = date ? slotChoices(date, slotRules) : slots.map((slot) => ({ slot, available: true, reason: null }));

  // A CHOSEN TIME THAT STOPS BEING TAKEABLE MUST GO. Pick 10am for
  // tomorrow, move the date to today after 10, and the request would carry
  // a time the operator cannot honour, with the field still showing it.
  useEffect(() => {
    if (!time || !hasSlots({ slots })) return;
    if (!takeable.some((c) => c.slot === time && c.available)) setTime("");
  }, [date, time, takeable, slots]);
  const policy = policyLines(listing);
  const address = addressOf(listing);
  // THE SERVER DECIDES, and this asks it. booking-mode.ts used to work it
  // out here, which made it the 118th place re-deriving the same rule.
  //
  // Re-asked when the offer changes, because a deposit is per SERVICE: a
  // studio may take one on a full set and the whole price on a toe gel.
  const [decision, setDecision] = useState<BookingDecision>(ASK);
  useEffect(() => {
    if (!open) return;
    let live = true;
    fetchBookingDecision(listing?.id ?? "", offer).then((d) => { if (live) setDecision(d); });
    return () => { live = false; };
  }, [open, listing?.id, offer]);
  const { mode, why } = decision;
  const instant = mode === "instant" || mode === "deposit";
  const unit = chosen?.price;
  // What the unit actually means: per head, per night, or flat. This was
  // `unit * Math.max(1, guests)` for every offer, so a per-night listing
  // quoted three guests three nights — and since `totalPrice: dueNow ?? total`
  // is what gets sent, that figure could reach the card. The rule and its
  // reasoning are in src/lib/offer-total.ts, where they are tested.
  // THE STAY, where there is one. nights is what makes a nightly rate
  // totalable at all: offer-total.ts refuses without it, and correctly, so
  // every room before today produced a request with no night count.
  const stayNights = checkOut ? nightsBetween(date, checkOut) : 0;
  const stayBits = stayNights > 0 ? { checkOut, nights: stayNights } : {};

  const { amount: rawTotal, isRate, unit: priceCovers } = offerTotal(
    chosen?.name, unit, guests, chosen?.pricingUnit,
  );
  // A NIGHTLY RATE TIMES THE NIGHTS, now that there are nights.
  //
  // offerTotal returns undefined for a per-night price, and it was right to:
  // its comment says the form "has a date and no checkout, so there is no
  // stay length to total". There is one now, so the rate becomes a bill.
  // Only when the stay is real: with no checkout this is still undefined and
  // the sheet shows the rate with its unit beside it, exactly as before.
  const total = isRate && stayNights > 0 && typeof unit === "number"
    ? Math.round(unit * stayNights * 100) / 100
    : rawTotal;
  // What the SERVER says is taken at booking. Null until it has answered,
  // so nothing is promised before it has.
  const dueNow = decision.payNow > 0 ? decision.payNow : null;
  // Every figure in this sheet goes through here, so the dropdown, the
  // total and the amount on the Pay button can never disagree.
  const priceFor = (n: number) => buildDisplayPrice({
    amount: n,
    nativeCurrency: listing.currency,
    selectedCurrency: to,
    exchangeRates: rates,
    ratesReady: ready,
  }).display || formatPriceWithCurrency(n, listing.currency || "NGN");
  // Will pressing the button take a card? Everything has to agree: the server
  // called it payable, the site has a key, and there is a price to charge.
  const willCharge = instant && canPay() && typeof total === "number" && total > 0;
  // RATES ARE IN NOW. This was ratesReady:false with a note saying it would
  // convert the day rates arrived; useRates fetches them from the same CDN and
  // the same GBP base the app uses, so the two cannot disagree about what
  // ₦8,000 is worth.
  //
  // THE ONE PLACE THAT KEEPS SHOWING BOTH. Everywhere else on the site shows
  // the visitor's own money alone, which is what was asked for. Here the guest
  // is committing to a number, and the number the operator will actually
  // charge is the native one. buildDisplayPrice puts the converted figure
  // large and "≈ ₦8,000 NGN" small beneath it, so nothing is hidden at the
  // moment it matters most.
  const { rates, ready, to } = useMoney();
  const native = nativeCurrencyOf(listing);

  // THE FEE IS COMPUTED IN THE LISTING'S OWN MONEY, because that is where
  // the server computes it: travellerFeeCents(operatorAmountCents,
  // nativeCurrency). Working it out on the converted figure would apply a
  // GBP floor to a naira booking and disagree with the charge.
  const fee = breakdownOf(typeof total === "number" ? total : 0, native);

  const convertedFor = (amount: number) => {
    const f = rates?.[native];
    const t = rates?.[to];
    return ready && f && t && native !== to ? (amount / f) * t : amount;
  };

  const show = (amount: number, decimals?: number) => buildDisplayPrice({
    amount,
    nativeCurrency: native,
    selectedCurrency: to,
    exchangeRates: rates,
    ratesReady: ready,
    decimals,
  });

  // The headline figure is what leaves the card: subtotal PLUS fee.
  // THE FEE IS ONLY IN THE TOTAL WHERE THE FEE IS CHARGED.
  //
  // This added it whenever breakdownOf returned one, which for NGN, GBP, USD
  // and EUR is always. But the itemised fee rows render only when willCharge,
  // and the figure sent is the bare subtotal. So on a request-only listing
  // the sheet showed a number 5 percent (or the floor) above every price on
  // the page, under the sentence "No payment now. Nothing is charged until
  // they accept.", with nothing explaining the difference, and showed the
  // same inflated figure back on the Request sent panel.
  // THE UNIT A RATE IS QUOTED IN, taken from the offer's own name, which is
  // where offerTotal reads it from too. "Per night" becomes "per night";
  // anything that is not a recognised rate becomes nothing at all, which is
  // the honest answer for an offer called "Skate Nights".
  const priceUnitShort = (() => {
    const n = (chosen?.name || "").toLowerCase();
    const m = n.match(/\bper\s+(night|person|hour|day|head|session)\b/);
    return m ? `per ${m[1]}` : "";
  })();
  const priceUnit = priceUnitShort;

  // THE CODE IS MINTED BY THE STRIPE WEBHOOK, not by this form, so it does
  // not exist when this screen first draws. Watch for it rather than invent
  // one. See src/lib/booking-code.ts for the whole story.
  const [codeState, setCodeState] = useState<CodeState>({ status: "waiting" });
  useEffect(() => {
    const id = intent?.bookingRequestId;
    if (!paid || !id) return;
    setCodeState({ status: "waiting" });
    return watchBookingCode(id, setCodeState);
  }, [paid, intent?.bookingRequestId]);

  const chargeable = willCharge && fee.fee > 0;

  // ONE PRECISION ACROSS THE WHOLE BILL, chosen by whichever line needs the
  // most. Rounded on their own, £11.40 and £0.57 print as "£11" and "£1"
  // over a total of "£12", which asks the reader to believe 11 + 1 = 12 and
  // makes a fee LABELLED 5 percent look like nine. The charge was exactly
  // 5.00 percent; this is the rendering catching up with it.
  const billDp = billDecimals(
    [fee.subtotal, fee.fee, fee.total].map((a) => convertedFor(a)),
    to,
  );
  const money = show(chargeable ? fee.total : (typeof total === "number" ? total : 0), billDp);
  const feeMoney = { sub: show(fee.subtotal, billDp).display, fee: show(fee.fee, billDp).display };

  // A DATE IS THE ONE THING THE NEXT STEP CANNOT INVENT. Everything else
  // on the first screen has a sensible default; without a date the request
  // reaching the operator says nothing about when, which is the question
  // they have to answer.
  const canLeaveWhen = Boolean(date);

  // EVERY HOOK IS ABOVE THIS LINE, and that is the whole point of where it
  // sits. `if (!open) return null` used to be ~16 lines higher, above
  // useMoney(). So a closed sheet ran fewer hooks than an open one, and the
  // render where a guest tapped Book went from one hook count to another.
  // React treats that as unrecoverable, and on Chrome for Android it does not
  // surface as a red error, it takes the tab down: "This page couldn't load".
  //
  // It was not noticed for twelve days because the form was gated to two
  // listings and nobody pressed Book on either, which is its own finding. The
  // moment the gate came off, the first guest to try it hit this.
  if (!open) return null;

  // ADD TO TRIP, rather than book this one thing and start again.
  //
  // Writes the same bookingRequest the Send button writes, with a tripId on
  // it, which is the only difference between a booking and a basket item:
  // /cart reads a trip's unpaid requests. The server groups them per operator
  // and charges once when you pay.
  const addToBasket = async () => {
    if (adding || !user) return;
    setAdding(true);
    try {
      const tripId = await addToTrip(
        user.uid,
        userProfile,
        user.displayName,
        listing,
        { offer, date, time, guests, name, contact, note, totalPrice: total, ...stayBits },
      );
      // Straight to the basket, because the point of adding is to add more
      // and then see what it comes to.
      window.location.href = `/cart?trip=${tripId}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add that to your trip.");
      setAdding(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      // PAY WHERE THE SERVER SAID PAY. `instant` and `deposit` are its
      // words, reached through bookingDecision, which has already applied
      // the café rule, the external-booking rule and the operator's own
      // terms. This does not second-guess any of that; it asks for a
      // payment intent and lets the server refuse if it disagrees.
      if (instant && canPay() && typeof total === "number" && total > 0) {
        const got = await startPayment({
          listing: listing as unknown as Record<string, unknown>,
          offer, date, time, guests, name, contact, note,
          totalPrice: dueNow ?? total,
          ...stayBits,
          // The currency they were SHOWN. Charging a different one than the
          // page quoted is how a guest ends up disputing a correct charge.
          currency: to || listing.currency || "GBP",
          profile: userProfile,
          displayName: user?.displayName ?? null,
        });
        setIntent(got);
        setSending(false);
        return;
      }

      const id = await sendBookingRequest(
        listing,
        { offer, date, time, guests, name, contact, note, totalPrice: total, ...stayBits },
        idempotencyKey.current,
      );
      setSentId(id);
    } catch (err) {
      const msg = err instanceof BookingError || err instanceof PayError
        ? err.message
        : "That did not send. Nothing has been booked.";
      setError(msg);
    } finally {
      setSending(false);
    }
  };

  const business = listing.businessName || listing.title || "them";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={sentId ? "Request sent" : `Ask ${business} to book`}
        className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-card sm: border border-line p-5 sm:p-6"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 w-11 h-11 inline-flex items-center justify-center text-ink-faint hover:text-ink"
        >
          <X size={18} />
        </button>

        {paid ? (
          /* PAID, AND ONLY BECAUSE STRIPE SAID SO. PayStep sets this when the
             intent comes back succeeded, never when the form submits. */
          <div className="pt-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary inline-flex items-center justify-center mb-3">
              <Check size={22} />
            </div>
            <h2 className="t-head text-ink mb-2">You are booked</h2>
            <p className="text-body text-ink-muted mb-1">
              {business} has your booking for {date ? readableDate(date) : ""}{time ? ` at ${time}` : ""}.
            </p>
            {/* THE REAL CODE, OR AN HONEST WAIT.
                This printed eight characters of the Firestore document id
                and called it a booking reference. The operator's till and
                the app's My Bookings both read publicCode, so a traveller
                arrived with 1U2BO0BF while the operator looked for
                SAB-R-DEMO1. The two strings had nothing to do with
                each other. */}
            {codeState.status === "ready" ? (
              <div className="mb-4 border border-line bg-surface-sunken px-4 py-3">
                <p className="text-caption text-ink-muted">Booking code</p>
                <p className="t-figure tracking-wide text-ink">{codeState.code}</p>
                <p className="mt-1 text-caption text-ink-muted">
                  Show this when you arrive.{contact.includes("@") ? " We have emailed it to you." : ""}
                </p>
              </div>
            ) : codeState.status === "waiting" ? (
              <p className="text-body text-ink-muted mb-4" aria-live="polite">
                Your booking code is being issued. It will appear here in a moment, and we are emailing it to you.
              </p>
            ) : (
              /* The booking is real, paid and with the operator. Only this
                 screen could not show the code in time, so it says that
                 rather than filling the gap with a string that matches
                 nothing. */
              <p className="text-body text-ink-muted mb-4">
                {/* WE PROMISED AN EMAIL TO SOMEBODY WHO GAVE A PHONE NUMBER.
                    The first real web booking left userEmail empty because
                    the guest typed 07838286994, and the screen still said
                    we had emailed them. The only copy of that code was in
                    our database. */}
                {contact.includes("@")
                  ? <>Your booking code is on its way to {contact}. {business} already has your booking.</>
                  : <>{business} already has your booking, and we will send your code to {contact || "you"}.</>}
              </p>
            )}
            <p className="text-caption text-ink-muted">
              Sabię holds your money until after your visit.
            </p>

            {/* AFTER THE MONEY, NEVER BEFORE. A sign-in wall in front of a
                checkout costs more bookings than it saves. Here the booking
                exists, the code is on the screen, and the only offer is to
                keep it reachable from a second device. Renders nothing at
                all for somebody who already has an account. */}
            <KeepThisBooking email={contact.includes("@") ? contact : null} />
          </div>
        ) : intent ? (
          <div className="pt-4">
            <h2 className="t-head text-ink mb-1">Pay {business}</h2>
            <p className="text-body text-ink-muted mb-4">
              {/* READABLE HERE TOO. I fixed this on the review step an hour
                  ago and left the screen AFTER it, which is the last thing
                  somebody reads before a card. Sixth sibling missed today. */}
              {offer ? `${offer}, ` : ""}{date ? readableDate(date) : ""}{time ? ` at ${time}` : ""}
            </p>
            <PayStep
              clientSecret={intent.clientSecret}
              amountLabel={money.display || formatPriceWithCurrency(dueNow ?? total ?? 0, listing.currency || "NGN")}
              onPaid={() => setPaid(true)}
              onCancel={() => setIntent(null)}
            />
          </div>
        ) : sentId ? (
          <div className="pt-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Check size={22} className="text-primary" />
            </div>
            <h2 className="t-head text-ink mb-2">Request sent</h2>
            {/* The exact promise, and nothing beyond it. No "confirmed", no
                "booked": the operator has not answered yet. */}
            <p className="text-body text-ink-muted leading-relaxed">
              They have 12 hours. We&rsquo;ll tell you when to pay.
            </p>
            <dl className="mt-5 bg-surface-sunken border border-line p-4 text-body">
              <div className="flex justify-between gap-4 py-1">
                <dt className="text-ink-muted">What</dt><dd className="text-ink font-medium text-right">{offer}</dd>
              </div>
              <div className="flex justify-between gap-4 py-1">
                <dt className="text-ink-muted">When</dt><dd className="text-ink font-medium text-right">{readableDate(date)}</dd>
              </div>
              <div className="flex justify-between gap-4 py-1">
                <dt className="text-ink-muted">How many</dt><dd className="text-ink font-medium text-right">{guests}</dd>
              </div>
              {money.display && (
                <div className="flex justify-between gap-4 py-1">
                  <dt className="text-ink-muted">{isRate ? chosen?.name : "Price"}</dt><dd className="text-ink font-medium text-right">{money.display}</dd>
                </div>
              )}
            </dl>
            {/* ONLY NOW. The App Store is offered after a request exists, and
                as a second option, never as the way to make one. */}
            <p className="mt-5 text-caption text-ink-faint leading-relaxed">
              Want it on your phone? The Sabię app keeps this booking, and the
              rest of the trip, in one place.{" "}
              <a href={APP_STORE_URL} className="font-medium text-primary underline underline-offset-4" target="_blank" rel="noopener noreferrer">
                Get the app
              </a>
            </p>
            <button type="button" onClick={onClose} className="mt-5 w-full h-12 bg-primary text-white font-medium">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="pt-4">
            <h2 className="t-head text-ink mb-1">
              {step === "when" ? (instant ? "Book now" : "Ask to book")
                : step === "you" ? "Who is coming"
                : "Check and confirm"}
            </h2>
            {/* WHERE YOU ARE IN IT. Three screens with no sense of how many
                there are is just a form that keeps changing, and somebody
                two fields in cannot tell whether they are nearly done. */}
            <div className="mb-3 flex items-center gap-1.5" aria-hidden="true">
              {(["when", "you", "review"] as const).map((s2) => (
                <span
                  key={s2}
                  className={`h-1 flex-1 transition-colors ${ s2 === step ?"bg-action" : "bg-line"
                  }`}
                />
              ))}
            </div>
            <p className="sr-only">
              Step {step === "when" ? 1 : step === "you" ? 2 : 3} of 3
            </p>
            <p className="text-body text-ink-muted mb-1.5">
              {instant
                // `why` ONLY WHEN IT ADDS SOMETHING. For an instant listing
                // bookingTerms returns "Confirmed on the spot.", which this
                // sentence has already said; appending it gave the listing
                // page "Confirmed on the spot. Confirmed on the spot." A
                // deposit's reason is the useful half, so that one stays.
                ? (willCharge
                  ? `Your slot at ${business} is confirmed as soon as you pay.${mode === "deposit" ? ` ${why}` : ""}`
                  : `${business} holds your slot and confirms it. You pay them at the studio.`)
                : `${business} has 12 hours to accept. You pay after they do, not now.`}
            </p>
            {/* WHERE TO GO. The listing has carried an address all along and
                the one screen where somebody commits to turning up never
                showed it. */}
            {address && (
              <p className="flex items-start gap-1.5 text-body text-ink-muted mb-4">
                <MapPin size={15} className="mt-0.5 shrink-0 text-ink-faint" />
                <span>{address}</span>
              </p>
            )}
            {/* The same gap whether or not there is an address to show, or
                the first field moves depending on the listing. */}
            {!address && <div className="mb-4" />}

            {/* ── step 1 of 3: what, and when ──────────────────────
                SEVEN FIELDS AT ONCE was the whole form, and on a phone the
                total sat below the fold of the keyboard. Airbnb asks for
                dates, then guests, then shows you what you chose with a
                Change beside each line. Same idea: three short screens
                instead of one long one, and the last is a REVIEW rather
                than more typing. */}
            {step === "when" && (<>
            {offers.length > 1 ? (
              <label className="block mb-4">
                <span className="block text-body font-medium text-ink mb-1.5">What are you booking?</span>
                {/* OUR CHEVRON, not the browser's. A native select draws its
                    own arrow in a different place, at a different size and in a
                    different grey on every OS, hard against the right edge and
                    ignoring the radius. It is the one control on a form that
                    refuses to match the others. appearance-none removes it, the
                    padding makes room, and pointer-events-none keeps the whole
                    field tappable rather than leaving a dead 16px where the
                    icon sits. Same treatment as the explore filter, the admin
                    filter bar, and Scout. */}
                <div className="relative">
                  <select
                    ref={firstField as React.RefObject<HTMLSelectElement>}
                    value={offer}
                    onChange={(e) => setOffer(e.target.value)}
                    className={`${fieldClass({ trailing: true })} appearance-none`}
                  >
                    {offers.map((o) => (
                      <option key={o.name} value={o.name}>
                        {/* THE GUEST'S CURRENCY, like the total below it. This
                            formatted in the operator's, so the sheet read
                            "Lymphatic drainage massage · ₦35,000" above a
                            total of "£20" with nothing to connect them. Two
                            currencies in one form is how a guest decides they
                            do not understand what they are paying. */}
                        {o.name}{typeof o.price === "number" ? ` · ${priceFor(o.price)}` : ""}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={18}
                    aria-hidden="true"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none"
                  />
                </div>
              </label>
            ) : offers.length === 1 ? (
              <div className={`mb-4 ${cardClass({ tone:"sunken", pad: "sm" })}`}>
                <p className="text-body font-medium text-ink">{offers[0].name}</p>
                {/* THROUGH THE CONVERTER. This branch, the one with a single
                    offer, called formatPriceWithCurrency directly and
                    printed the operator's own money: a guest in London was
                    asked to agree to N326,900 with nothing on the screen
                    saying what that is. The branch beside it, for several
                    offers, had always converted. */}
                {typeof offers[0].price === "number" && (
                  <p className="text-body text-ink-muted">{priceFor(offers[0].price as number)}</p>
                )}
              </div>
            ) : null}

            {/* Date and time share a row; how many gets its own, because a
                third child in a two-column grid was being stranded at half
                width beside nothing. */}
            {/* [&>*]:min-w-0 ON THE CELLS. The inputs inside already carry
                min-w-0, and it did nothing: the grid items are the <label>
                wrappers, and a grid item will not shrink below its content
                whatever its child says. Safari gives a date and a time
                input an intrinsic width of their own, so the two boxes grew
                past their columns, met in the middle and ran off the right
                edge. Chrome lets them shrink. Same bug as the room screen,
                one component over, which I fixed there and not here. */}
            <div className="grid grid-cols-2 gap-3 mb-4 [&>*]:min-w-0">
              <label className="block min-w-0">
                <span className="block text-body font-medium text-ink mb-1.5">Date</span>
                {/* AN EMPTY DATE INPUT SHOWS NOTHING ON IOS. Desktop Chrome
                    draws dd/mm/yyyy; mobile Safari draws a blank box, so the
                    field read as broken next to the "Pick a time" beside it.
                    A date input ignores `placeholder`, so the hint is drawn
                    over it and taken out of the hit area, leaving the native
                    picker to do its job. */}
                {/* w-full min-w-0 on the wrapper too, or the input's
                    intrinsic width pushes straight through it and the cell
                    grows past its grid track — which is why the two boxes
                    were still touching after the label got min-w-0. */}
                <span className="relative block w-full min-w-0">
                  <input
                    type="date"
                    required
                    min={todayLocal()}
                    value={date}
                    data-empty={date ? undefined : "true"}
                    onChange={(e) => setDate(e.target.value)}
                    className={fieldClass()}
                  />
                  {!date && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
                    >
                      Pick a date
                    </span>
                  )}
                </span>
              </label>
              {/* THE HOUR IS THE BOOKING for a studio or a spa, and this form
                  never asked for it. The server counts an allocation per
                  listing per day AND TIME, so a request with no time could not
                  be placed against a slot, and the operator was left to agree
                  an hour by message. */}
              <label className="block min-w-0">
                <span className="block text-body font-medium text-ink mb-1.5">Time</span>
                {/* THE DAY DECIDES THE HOURS, so it cannot be asked for
                    second. Which slots are open depends on the date: a
                    Saturday-only experience runs none on a Tuesday, and
                    today's 10am has gone while tomorrow's has not. The
                    control offered a list before it could know any of
                    that, and let somebody pick 10pm for no day at all.

                    THE SAME LIST WHETHER OR NOT THE OPERATOR SET ONE. This
                    was two controls: a select for the 17 listings with
                    timeSlots, and a bare native clock field for the other
                    32, which Safari draws as an empty box with nothing in
                    it at all. slots falls back to clockSlots() above, so
                    there is one control here and it is the one that
                    works. booking-sheet-ui.test.mjs fails on a native
                    clock field appearing in this file again, which is why
                    this comment does not spell one out. */}
                {/* OUR CHEVRON, the same as the offer dropdown above. A
                    select with the browser's own arrow is the one control
                    on a form that refuses to match the others, and without
                    any arrow at all this field reads as a text box you are
                    meant to type into, which is the thing being fixed. */}
                <div className="relative">
                <select
                  required
                  disabled={!date}
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={`${fieldClass({ trailing: true })} appearance-none disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-faint`}
                >
                  <option value="">{date ? "Pick a time" : "Pick a date first"}</option>
                  {/* EVERY SLOT, WITH THE GONE ONES DISABLED. A list that
                      silently shortens as the day goes on reads as a
                      service losing its times; a greyed row reads as a
                      time that has gone. 27 services also carry the days
                      they run, which nothing had ever read, so a
                      Saturday-only experience accepted a Tuesday. */}
                  {takeable.map((c) => (
                    <option key={c.slot} value={c.slot} disabled={!c.available}>
                      {c.slot}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none"
                />
                </div>
              </label>
            </div>

            {/* WHAT YOU PICKED, UNDER WHAT YOU PICKED IT WITH. This sat
                BELOW the How many field, pulled up by a -mt-2 written for a
                position it no longer had, so a date confirmation hung off
                the bottom of a number box. Mine, from moving the guest
                count onto the form above it. */}
            {date && (
              <p className="-mt-2.5 mb-4 text-caption text-ink-faint">
                {readableDate(date)}
                {/* WHY A SLOT IS GREY, said once underneath rather than
                    appended to every option. A native select cannot style
                    an option, so "10:00 AM · Already gone" was both the
                    only way to explain it and the thing that made the
                    dropdown wider than its column. */}
                {takeable.some((c) => !c.available) && (
                  <span className="text-ink-faint">
                    {" · "}
                    {takeable.find((c) => !c.available)?.reason === "Not on this day"
                      ? "Not running this day"
                      : "Greyed times have gone"}
                  </span>
                )}
              </p>
            )}

            {/* HOW MANY, BACK ON THE FORM. This field was inside the `paid`
                branch, so it rendered on the SUCCESS screen, after the money
                had gone, and never on the form at all. guests was therefore
                permanently 1: every per-person offer was quoted and charged
                for one person, and a party of four had no way to say so.
                Mine, from wrapping the steps. */}
            {/* A STEPPER, NOT A SPINNER.
                
                This was `<input type="number">`, whose increment arrows
                Safari draws about eight pixels tall and stacks inside the
                right-hand edge of the box. Adding a second guest meant
                hitting a four-pixel half of a control that is itself under
                the Apple minimum, or selecting the text and typing over
                it. Nobody counts a party by keyboard.

                The field stays a real number input, centred between the
                two buttons with its own arrows suppressed, so a party of
                fourteen is still one thing you type rather than thirteen
                taps. The buttons are 44px, which is the iOS target, and
                they are what almost everybody will use.

                A group rather than a label, because a <label> wrapping
                three controls has no one thing to label; the heading above
                names the group instead. */}
            <div className="mb-4" role="group" aria-labelledby="guest-count-label">
              <span id="guest-count-label" className="block text-body font-medium text-ink mb-1.5">
                How many
              </span>
              <div className={`${fieldClass()} flex items-center justify-between !px-1.5`}>
                <button
                  type="button"
                  aria-label="One fewer"
                  disabled={guests <= 1}
                  onClick={() => setGuests((n) => Math.max(1, n - 1))}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-ink transition-colors hover:bg-surface-sunken disabled:cursor-not-allowed disabled:text-ink-faint disabled:hover:bg-transparent"
                >
                  <Minus className="h-[18px] w-[18px]" strokeWidth={1.5} />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label="How many"
                  min={1}
                  max={99}
                  required
                  value={guests}
                  onChange={(e) => setGuests(Math.max(1, Math.min(99, Number(e.target.value) || 1)))}
                  // The native arrows off on both engines: Firefox reads
                  // appearance, WebKit and Blink need the pseudo-element.
                  className="w-full min-w-0 border-0 bg-transparent p-0 text-center text-body font-medium tabular-nums text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  aria-label="One more"
                  disabled={guests >= 99}
                  onClick={() => setGuests((n) => Math.min(99, n + 1))}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-ink transition-colors hover:bg-surface-sunken disabled:cursor-not-allowed disabled:text-ink-faint disabled:hover:bg-transparent"
                >
                  <Plus className="h-[18px] w-[18px]" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            </>)}

            {/* ── step 2 of 3: who you are ─────────────────────────── */}
            {step === "you" && (<>
            <label className="block mb-4">
              <span className="block text-body font-medium text-ink mb-1.5">Your name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={fieldClass()}
              />
            </label>

            <label className="block mb-4">
              <span className="block text-body font-medium text-ink mb-1.5">Email or phone</span>
              <input
                type="text"
                required
                inputMode="email"
                placeholder="So they can reply"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className={fieldClass()}
              />
            </label>

            <label className="block mb-5">
              <span className="block text-body font-medium text-ink mb-1.5">Anything they should know? <span className="font-normal text-ink-faint">Optional</span></span>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={fieldClass({ area: true })}
              />
            </label>

            {/* WHAT THEY PAY NOW, when that is not the whole thing. An
                operator on a deposit says the balance is due at the venue,
                and a guest reading one number beside that sentence cannot
                tell which number it is. */}
            </>)}

            {/* ── step 3 of 3: what you chose, then what it costs ───
                AIRBNB'S "Review and continue": the choices already made,
                each with a Change beside it, rather than a form to fill
                again. The point of a review step is that nothing on it is
                typing. */}
            {step === "review" && (<>
              <div className="mb-5 overflow-hidden border border-line">
                {[
                  { label: "What", value: chosen?.name || offers[0]?.name || listing.businessName, to: "when" as const },
                  // READABLE, like everywhere else on this sheet. This printed the raw
                  // stored value, so the one screen somebody checks before
                  // paying said "2026-10-20 at 8:00 PM". readableDate has been
                  // sitting two hundred lines up since the beginning.
                  { label: "When", value: [date && readableDate(date), time].filter(Boolean).join(" at ") || "Not set", to: "when" as const },
                  // TRIMMED, or a name typed with a trailing space reads "Donald Jnr , 5
                  // people", with the comma floating off on its own.
                  { label: "Who", value: name.trim() ? `${name.trim()}${guests > 1 ? `, ${guests} people` : ""}` : "Not set", to: "you" as const },
                  { label: "Reply to", value: contact || "Not set", to: "you" as const },
                ].map((row) => (
                  <div key={row.label} className={`${ROW.base} items-center border-b border-line last:border-0`}>
                    <div className="min-w-0 flex-1">
                      <p className="text-caption text-ink-muted">{row.label}</p>
                      <p className="truncate text-body font-medium text-ink">{row.value}</p>
                    </div>
                    {/* type="button", or it submits the form it sits in. */}
                    <button
                      type="button"
                      onClick={() => setStep(row.to)}
                      className={`${ROW_ACTION} shrink-0`}
                    >
                      Change
                    </button>
                  </div>
                ))}
              </div>

            {money.display && dueNow !== null && dueNow !== total && (
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-body text-ink">Pay now</span>
                {/* THROUGH THE CONVERTER. This was the only money in the
                    sheet that bypassed it: a raw operator-currency number
                    with Nigerian digit grouping and no symbol at all, sat
                    directly above a "Full price" line that HAD been
                    converted. A London guest read "Pay now 326,900" over
                    "Full price £240". */}
                <span className="text-body font-medium text-ink">{show(dueNow).display || money.display}</span>
              </div>
            )}
            {/* THE FEE, SAID OUT LOUD. The server adds it on every booking
                this sheet creates, and the sheet used to show the subtotal
                as "Total", so a £3 booking took £3.30 off the card with
                nothing on the page admitting it. Only shown where money is
                actually about to move: a request that is not paid for here
                has no fee to disclose yet. */}
            {chargeable && (dueNow === null || dueNow === total) && (
              <div className="mb-2 space-y-1.5">
                <div className="flex items-baseline justify-between text-body">
                  <span className="text-ink-muted">{chosen?.name || "Booking"}</span>
                  <span className="text-ink">{feeMoney.sub}</span>
                </div>
                <div className="flex items-baseline justify-between text-body">
                  <span className="text-ink-muted">
                    {feeLabel()}
                    {/* A fixed floor is not 5 percent, and saying "5%" over a
                        figure that is 10 percent of a small booking is how a
                        fee stops being believed. */}
                    {!fee.atFloor && <span className="text-ink-faint"> ({TRAVELLER_FEE_PERCENT}%)</span>}
                  </span>
                  <span className="text-ink">{feeMoney.fee}</span>
                </div>
              </div>
            )}

            {money.display && (
              <div className="mb-5 flex items-baseline justify-between border-t border-line pt-2.5">
                <span className="text-body text-ink-muted">
                  {dueNow !== null && dueNow !== total ? "Full price" : "Total"}
                </span>
                <span className="text-right">
                  {/* A RATE SAYS SO. When the offer is priced per night or per
                      hour this figure is the rate, not the bill: the form has
                      a date and no checkout, so there is no stay length to
                      total. Showing it bare reads as the price of the whole
                      booking. */}
                  <span className="t-figure block text-ink">
                    {money.display}
                    {/* THE UNIT, NOT THE NAME. This appended the offer's
                        own name to the figure, so a total read "£12 skate
                        nights", which is not a unit and not a sentence. A
                        rate only needs saying while it IS a rate: once
                        there are nights the figure is a bill, and the
                        breakdown above already shows the arithmetic. */}
                    {isRate && stayNights === 0 && priceUnit && (
                      <span className="text-body font-normal text-ink-muted"> {priceUnitShort}</span>
                    )}
                  </span>
                  {/* WHAT THE TOTAL COVERS, when nothing says.

                      159 services on this platform carry a price and NOT
                      ONE says what that price is for: no unit field, and
                      not one name saying "per person". So a screen reading
                      "5 people" above "Total 12" is a figure whose meaning
                      nobody can look up, the traveller included.

                      Guessing either way is worse than saying so. Multiply
                      and a flat session fee overcharges somebody real;
                      stay silent and a per head price turns up short at
                      the door. The headcount reaches the operator with the
                      booking either way, so the honest line is the one
                      that says that. Operators need a unit on the price,
                      which is a Studio and Scout change, not a web one. */}
                  {/* WHAT HAPPENS IF YOU CANCEL, before the money moves.
                      Sabię has a ladder and the website never mentioned it,
                      so somebody paid with no idea whether any of it came
                      back and the operator had no agreed terms to point at.
                      The numbers are the server's, held by a test. */}
                  <p className="mt-2 text-caption leading-relaxed text-ink-muted">
                    {cancellationLine()} {OPERATOR_CANCELS}
                  </p>

                  {/* WHAT THE PRICE COVERS, now that an operator can say.
                      159 services carried a price and not one said what it
                      was for, so "5 people" over "Total 12" was a figure
                      nobody could look up. Where the operator HAS said, this
                      says it back. Where they have not, it still says only
                      the thing that is certain. */}
                  {priceCovers === "person" ? (
                    <p className="mt-1.5 text-caption text-ink-muted">
                      Priced per person, so this covers {guests === 1 ? "one guest" : `all ${guests}`}.
                    </p>
                  ) : priceCovers === "booking" ? (
                    <p className="mt-1.5 text-caption text-ink-muted">
                      Priced per booking, so this covers the whole party.
                    </p>
                  ) : guests > 1 ? (
                    <p className="mt-1.5 text-caption text-ink-muted">
                      Your party of {guests} goes to the operator with the booking.
                    </p>
                  ) : null}
                  {/* The "about N5,000" line under the total is gone. The
                      figure a visitor is committing to is the one in their
                      own money, and a second currency beside it read as two
                      prices rather than as one price explained. */}
                </span>
              </div>
            )}

            {/* THEIR TERMS, AT THE MOMENT OF COMMITMENT. Naileditbyd's first
                line is "All appointments require advance booking, which is
                non refundable", and a guest was agreeing to that without ever
                being shown it. The founder asked for policies on captures to
                protect the operator as much as the traveller; this is where
                that protection is either real or decorative. */}
            {policy.length > 0 && (
              <div className="mb-5 bg-surface-sunken px-3.5 py-3">
                <p className="text-caption font-medium text-ink mb-1.5">
                  {business}&apos;s booking terms
                </p>
                <ul className="space-y-1">
                  {policy.map((line) => (
                    <li key={line} className="text-caption text-ink-muted leading-relaxed">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {error && (
              <p className="mb-4 flex items-start gap-2 text-body text-alarm-ink bg-alarm-bg border border-alarm-line px-3 py-2.5">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              className="w-full h-13 min-h-[52px] bg-primary text-white font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {sending && <Loader2 size={16} className="animate-spin" />}
              {/* THE BUTTON SAYS WHAT HAPPENS NEXT. "Send request" above a
                  form that is about to ask for a card is a small lie, and it
                  is the one that makes a guest feel tricked at the exact
                  moment they are deciding to trust us with money. */}
              {sending
                ? (willCharge ? "Starting payment" : "Sending")
                : (willCharge ? "Continue to payment" : "Send request")}
            </button>

            {/* ADD TO TRIP, for somebody buying more than one thing.
                Only when they are signed in: a basket belongs to a trip, and
                a trip belongs to a person. A signed-out visitor still books
                the single thing above, which is what they could do before. */}
            {/* A SECONDARY BUTTON, not a card's clothes on a control. This
                wore the card's radius and border, which is the shape of a
                container, beside a primary that is a button. */}
            {user && (
              <Button
                variant="secondary"
                size="lg"
                block
                className="mt-2.5"
                onClick={addToBasket}
                disabled={sending}
                loading={adding}
              >
                {adding ? "Adding" : "Add to my trip"}
              </Button>
            )}
            <p className="mt-3 text-caption text-ink-faint text-center">
              {/* THREE STATES, NOT TWO. `instant` says the server would
                  take money for this; willCharge says this site actually
                  can. While the publishable key is unset those differ, and
                  the sheet was promising "confirmed straight away" under a
                  button that only sends a request. Say what the button in
                  front of them does. */}
              {willCharge
                ? "Confirmed as soon as you pay. Sabię holds your money until after your visit."
                : instant
                  ? "They hold your slot and confirm it. You pay them at the studio."
                  : "No payment now. Nothing is charged until they accept."}
            </p>
            </>)}

            {/* NEXT AND BACK, on the two steps that are not the last.
                A step you cannot leave is a trap, and Back must not submit
                the form, which is what a bare <button> inside one does. */}
            {step !== "review" && (
              <div className="flex items-center gap-2.5">
                {step === "you" && (
                  <Button type="button" variant="secondary" size="lg" onClick={() => setStep("when")}>
                    Back
                  </Button>
                )}
                <Button
                  type="button"
                  size="lg"
                  block
                  onClick={() => setStep(step === "when" ? "you" : "review")}
                  disabled={step === "when" && !canLeaveWhen}
                >
                  Next
                </Button>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
