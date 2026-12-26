"use client";

// Your account, as something you can actually change.
//
// This was a name, an email, one link and a log out button: signing in gave
// you a read-only card about yourself. Everything a person might reasonably
// want to adjust about how this site behaves lived either in a guess
// (currency, from the browser's language) or nowhere at all.
//
// REBUILT 25 Dec, and the content was not the problem. Every control here
// does something real. What was wrong was that the page was built outside
// the system the rest of the site uses, and read as a settings dump:
//
//   the title        t-head, which is the SECTION size. Every other page
//                    titles itself with t-title. The name of the page was
//                    set smaller than a heading inside it. Now t-title, but
//                    pinned to 32 at every width rather than stepping up to
//                    56 above 640: see the note at the h1.
//   its headings     left alone. I tried t-head on them and it was worse:
//                    the role renders 32px above 640, so two settings
//                    labels ended up shouting over the three destinations
//                    under them, and over a 672px column they competed
//                    with the 56px title. A group label in a form is not a
//                    section heading. They set no size of their own, which
//                    is what the type gate actually asks for.
//   the panels       bg-card, #ffffff, on a #FAF6ED page. The same panel
//                    announcing itself by colour that was wrong on the rail
//                    and on the auth pages.
//   the order        seventeen preference pills above the three links
//                    somebody signed in to reach. Bookings was below the
//                    fold on a laptop.
//   the flags        a country flag per city, so three Nigerian cities got
//                    the same flag and two British ones another. Repeating
//                    a mark five times carries no information, and there is
//                    no other emoji anywhere on this site.
//
// So: the system's title, the system's heading role, one ground with
// hairlines, destinations first and preferences under them, and the cities
// named rather than flagged.
//
// WHAT IT DOES NOT DO, and why. No password change, because every account
// here can reset by email and a second path to the same thing is a second
// thing to get wrong. No delete account: that is a real promise about data
// in five collections across two apps, and a button that half does it is
// worse than no button.

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { cardClass, fieldClass, pillClass, ROW } from "@/lib/ui-recipes";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Calendar, MessageSquare, ShoppingBag, LogOut, Check, Loader2, Pencil, Camera,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { saveProfile } from "@/lib/account";
import { savedCurrency, setSavedCurrency } from "@/lib/useRates";
import { readCity, writeCity } from "@/lib/city-choice";
import { ACCEPT, photoProblem, uploadProfilePhoto } from "@/lib/profile-photo";
import { getKnownCities, type KnownCity } from "@/lib/listings";
import { symbolForCurrency } from "@/lib/listing-price";

// The ones Sabię actually trades in, plus the big three a visitor is likely
// to think in. Not a list of 255: a picker nobody can get to the bottom of
// is worse than a short one that covers everybody who has ever paid.
const CURRENCIES = ["NGN", "GBP", "USD", "EUR", "GHS", "KES", "ZAR", "CAD"];

export default function AccountPage() {
  const { user, userProfile, loading, logout, refreshProfile } = useAuth();
  const router = useRouter();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [currency, setCurrency] = useState("");
  const [cities, setCities] = useState<KnownCity[]>([]);
  const [city, setCity] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push("/auth/login");
  }, [user, loading, router]);

  useEffect(() => {
    setName(userProfile?.fullName || "");
    setHandle((userProfile?.handle || "").replace(/^@+/, ""));
  }, [userProfile]);

  useEffect(() => {
    setCurrency(savedCurrency());
    getKnownCities().then(setCities).catch(() => {});
    // readCity gives undefined for "has not chosen", which on this page
    // means no pill is lit rather than a default being implied.
    setCity(readCity() ?? null);
  }, []);

  if (loading || !user) return null;

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await saveProfile(user.uid, { fullName: name, handle });
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 2000);
    } catch { /* the inputs keep what was typed */ }
    finally { setSaving(false); }
  };

  const pickCurrency = (code: string) => {
    setCurrency(code);
    setSavedCurrency(code);
    // Prices are read through useMoney all over the site and it reads this
    // once on mount, so a reload is the honest way to apply it everywhere at
    // the same moment rather than leaving half the page in the old money.
    router.refresh();
  };

  // THROUGH lib/city-choice.ts, AND THIS WAS A REAL BUG. This used to
  // removeItem for Everywhere while the front page stored the sentinel
  // `__all__`, and a missing key on the front page means Lagos. So choosing
  // Everywhere here put you back in Lagos there, with this page still showing
  // Everywhere selected. One module writes it now and neither page spells the
  // key again.
  const pickCity = (id: string | null) => {
    setCity(id);
    writeCity(id);
  };

  /* SET YOUR OWN PICTURE.
     The file is checked before anything is sent, because a 12MB HEIC from an
     iPhone would otherwise upload in full and then fail, or worse succeed and
     render nowhere but Safari. The error goes on the page rather than into an
     alert: it is about the thing you just pressed and it belongs beside it.
     The input is cleared afterwards so choosing the SAME file twice, which is
     what you do after a failure, fires change again. */
  const onPickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!file) return;
    const problem = photoProblem(file);
    if (problem) {
      setPhotoError(problem);
      return;
    }
    setPhotoError(null);
    setUploading(true);
    try {
      await uploadProfilePhoto(user.uid, file);
      await refreshProfile();
    } catch {
      // The reason is almost always the network or a permission, and neither
      // is something a person can act on differently.
      setPhotoError("That did not save. Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  };

  const initial = (userProfile?.fullName || user.email || "?").charAt(0).toUpperCase();

  return (
    <main className="min-h-screen bg-surface">
      <div className="column-centred max-w-2xl px-gutter py-section sm:px-8">
        {/* THE TITLE ROLE, HELD AT THE 32 STEP RATHER THAN LET UP TO 56.
            A page of settings is one you came to adjust, not one you arrive
            at, so the title does not announce itself. The modifier is
            t-title-held and it is defined in globals.css beside the role;
            writing the size here as a utility would re-open a decision the
            system has already taken, which is what design-system.test.mjs
            forbids, and it caught exactly that on the first attempt. */}
        <h1 className="t-title t-title-held text-ink">Account</h1>

        {/* WHO YOU ARE, and the first thing on the page you can change. */}
        <section className={`mt-stack ${cardClass({ tone: "outline" })}`}>
          <div className="flex items-center gap-4">
            {/* THE PICTURE IS A CONTROL, because until now it was only ever
                a readout. The site could show a photograph and never let you
                set one, so a Google account had a face by accident and an
                email account had a letter and nowhere to go.
                A label wrapping a hidden input, not a button that pokes at a
                ref: it is focusable, it reads as "Change your picture" to a
                screen reader, and the 64px circle is its own 64px target. */}
            <label
              className="group relative h-16 w-16 shrink-0 cursor-pointer rounded-full"
              aria-label="Change your picture"
            >
              <input
                type="file"
                accept={ACCEPT}
                className="sr-only"
                disabled={uploading}
                onChange={onPickPhoto}
              />
              {userProfile?.profileImage ? (
                <Image
                  src={userProfile.profileImage}
                  alt=""
                  width={64}
                  height={64}
                  className="h-16 w-16 rounded-full object-cover"
                />
              ) : (
                <span className="t-head flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                  {initial}
                </span>
              )}
              {/* THE DARKENING IS FOR A MOUSE. It only appears on hover or
                  focus, and a phone has neither, so on the device this was
                  reported from the circle would have gone on looking like a
                  readout. */}
              <span
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/55 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
              >
                {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
              </span>
              {/* SO THE BADGE IS ALWAYS THERE. It is the one mark on this page
                  that says the picture is something you can change, and it is
                  the same pattern every app that lets you set one uses. */}
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-card text-ink-muted shadow-sm"
              >
                {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Camera className="h-3 w-3" />}
              </span>
            </label>

            {editing ? (
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  aria-label="Your name"
                  className={fieldClass()}
                />
                <div className="flex items-center gap-1.5">
                  <span className="text-ink-muted">@</span>
                  <input
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="handle"
                    aria-label="Your handle"
                    className={`${fieldClass()} font-mono`}
                  />
                </div>
              </div>
            ) : (
              <div className="min-w-0 flex-1">
                <p className="text-body truncate font-medium text-ink">{userProfile?.fullName || "Add your name"}</p>
                {userProfile?.handle && (
                  <p className="truncate font-mono text-body text-ink-muted">{userProfile.handle}</p>
                )}
                <p className="truncate text-body text-ink-muted">{user.email}</p>
              </div>
            )}

            {editing ? (
              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="shrink-0 bg-primary px-4 py-2.5 font-medium text-white disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setEditing(true)}
                aria-label="Edit your profile"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-ink-muted hover:bg-surface-sunken"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* WHY THE PICTURE DID NOT SAVE, beside the picture. role="alert" so
              it is announced: the control that failed is a 64px circle whose
              only other feedback is a spinner that has stopped. */}
          {photoError && (
            <p role="alert" className="mt-3 text-body text-alarm-ink">
              {photoError}
            </p>
          )}

          {saved && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-body text-settled-ink">
              <Check className="h-4 w-4" /> Saved
            </p>
          )}
          {/* A handle is how somebody adds you to a trip, which is the only
              reason it is on this page at all. */}
          {editing && (
            <p className="mt-3 text-caption leading-relaxed text-ink-muted">
              Your handle is how people find you to add you to a trip.
            </p>
          )}
        </section>

        {/* WHAT YOU CAME HERE FOR, ABOVE WHAT YOU MIGHT ADJUST.
        
            These three sat under seventeen preference pills, so on a laptop
            "Your bookings" was below the fold on the page somebody opens to
            find a booking. Preferences are a thing you set once; a booking is
            a thing you come back for. The order now says which is which. */}
        <nav className={`mt-stack overflow-hidden ${cardClass({ tone: "outline", pad: "none" })}`}>
          {[
            { icon: Calendar, label: "Your bookings", href: "/bookings", hint: "Codes, dates and receipts" },
            { icon: MessageSquare, label: "Your trips", href: "/trips", hint: "Plan with the people coming" },
            { icon: ShoppingBag, label: "Your basket", href: "/cart", hint: "Anything not paid for yet" },
          ].map(({ icon: Icon, label, href, hint }) => (
            <Link
              key={href}
              href={href}
              className={`${ROW.base} ${ROW.interactive} items-center gap-4 border-b border-line last:border-0`}
            >
              <Icon className="h-5 w-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-ink">{label}</span>
                <span className="block text-body text-ink-muted">{hint}</span>
              </span>
            </Link>
          ))}
        </nav>

        {/* WHAT MONEY YOU THINK IN. Guessed from the browser until now, with
            no way to disagree: somebody Nigerian living in London got the
            wrong one and could do nothing about it. */}
        <section className={`mt-stack ${cardClass({ tone: "outline" })}`}>
          <h2 className="text-body font-medium text-ink">Show prices in</h2>
          <p className="mt-1 text-body text-ink-muted">
            Operators set their own prices. We convert them so you can compare.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {CURRENCIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => pickCurrency(c)}
                aria-pressed={currency === c}
                className={pillClass({ size: "lg", chosen: currency === c })}
              >
                {symbolForCurrency(c).trim()} {c}
              </button>
            ))}
            <button
              type="button"
              onClick={() => pickCurrency("")}
              aria-pressed={!currency}
              className={pillClass({ size: "lg", chosen: !currency })}
            >
              Match my device
            </button>
          </div>
        </section>

        {/* WHERE YOUR FEED LEANS. The same choice the home page's sheet
            writes, so changing it in either place changes it in both. */}
        {cities.length > 0 && (
          <section className={`mt-stack ${cardClass({ tone: "outline" })}`}>
            <h2 className="text-body font-medium text-ink">Your city</h2>
            <p className="mt-1 text-body text-ink-muted">
              We go deep in a few places rather than thin everywhere.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {cities.filter((c) => !c.status || c.status === "live").map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => pickCity(c.id)}
                  aria-pressed={city === c.id}
                  className={pillClass({ size: "lg", chosen: city === c.id })}
                >
                  {c.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => pickCity(null)}
                aria-pressed={!city}
                className={pillClass({ size: "lg", chosen: !city })}
              >
                Everywhere
              </button>
            </div>
          </section>
        )}


        {/* A BUTTON, NOT A CARD WITH A HANDLER. This wore the card's
            radius and border, which is the shape of a container, so the one
            destructive control on the page read as a panel somebody had
            made clickable. */}
        <Button
          variant="danger"
          size="lg"
          block
          className="mt-stack"
          onClick={() => logout().then(() => router.push("/"))}
          iconLeft={<LogOut className="h-4 w-4" />}
        >
          Log out
        </Button>

        <p className="mt-6 text-center text-caption text-ink-faint">
          <Link href="/terms" className="underline decoration-line-strong underline-offset-4 hover:text-ink">Terms</Link>
          {" · "}
          <Link href="/privacy" className="underline decoration-line-strong underline-offset-4 hover:text-ink">Privacy</Link>
          {" · "}
          <Link href="/contact" className="underline decoration-line-strong underline-offset-4 hover:text-ink">Contact</Link>
        </p>
      </div>
    </main>
  );
}
