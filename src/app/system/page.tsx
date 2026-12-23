/**
 * The design system, on one screen.
 *
 * WHY THIS PAGE EXISTS. Four rounds of "it still is not premium" happened
 * because every round worked the same way: look at a page, measure what was
 * wrong with it, tune that, look again. Nothing was ever DECIDED, so every
 * component kept its own opinion and the site stayed a collection of
 * opinions. This page is the decision, written down and rendered at real
 * size, so the whole vocabulary can be judged in one look instead of
 * discovered one page at a time.
 *
 * It is a working page, not a picture of one. Everything below is rendered
 * by the same tokens and the same classes the real pages use, so if this
 * page looks right the site looks right, and if something here is ugly it
 * is ugly everywhere.
 *
 * Not linked from anywhere. It is for us.
 */

export const metadata = {
  title: "The system",
  // Not for search. It is a working reference for us, reachable by anyone
  // who knows the path, and it has no business being a result for "Sabię".
  robots: { index: false, follow: false },
};

const SIZES = [
  { role: "Statement", phone: "32", desk: "56", cls: "t-statement", note: "a sentence, held to 16 characters a line" },
  { role: "Page title", phone: "32", desk: "56", cls: "t-title", note: "the same pair, looser leading, a few words" },
  { role: "Section head", phone: "20", desk: "32", cls: "t-head", note: "inside a page" },
  { role: "Body", phone: "16", desk: "16", cls: "text-body font-sans", note: "anything a person reads" },
  { role: "Label", phone: "12", desk: "12", cls: "text-caption font-sans", note: "a fact ON something" },
];

const GROUNDS = [
  { name: "Cream", hex: "#FAF6ED", cls: "bg-surface", note: "the page" },
  { name: "Sunken", hex: "#F2ECDD", cls: "bg-surface-sunken", note: "where a photograph will be" },
  { name: "Charcoal", hex: "#2C2C2A", cls: "bg-ink", note: "an inverted band" },
];

const INKS = [
  { name: "Ink", hex: "#2C2C2A", cls: "text-ink", note: "the word" },
  { name: "Muted", hex: "#5F5E5A", cls: "text-ink-muted", note: "the fact beside it" },
];

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-t border-line py-7 sm:grid-cols-[180px_1fr] sm:gap-8">
      <div className="text-caption uppercase tracking-[0.08em] text-ink-muted">{label}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export default function SystemPage() {
  return (
    <div className="bg-surface px-gutter py-section sm:px-8">
      <header className="max-w-[22ch]">
        <h1 className="t-title text-ink">
          The system
        </h1>
        <p className="mt-5 text-body text-ink-muted">
          Five sizes in five roles, two weights, two inks, one action, no corners.
          Decided once, against four sites measured in a browser.
        </p>
      </header>

      <div className="mt-section">
        {/* ── TYPE ─────────────────────────────────────────────────── */}
        <Row label="The scale">
          <div className="space-y-7">
            {SIZES.map((s) => (
              <div key={s.role}>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-caption text-ink-muted">
                  <span className="uppercase tracking-[0.08em] text-ink">{s.role}</span>
                  <span className="tabular-nums">{s.phone} / {s.desk}</span>
                  <span>{s.note}</span>
                </div>
                <p className={`mt-1.5 text-ink ${s.cls}`}>
                  Lagos, booked properly
                </p>
              </div>
            ))}
          </div>
        </Row>

        {/* ── WEIGHT ───────────────────────────────────────────────── */}
        <Row label="Two weights">
          <p className="text-body text-ink">
            Regular at 400 carries every sentence on the site.{" "}
            <span className="font-medium">Medium at 500</span> carries display type and
            the one word in a sentence that holds it. There is no third weight.
          </p>
          <p className="mt-3 text-caption text-ink-muted">
            134 elements were set at 600, 700 or 800 before this. Grok and Aman have none.
          </p>
        </Row>

        {/* ── GROUND AND INK ───────────────────────────────────────── */}
        <Row label="Ground">
          <div className="flex flex-wrap gap-4">
            {GROUNDS.map((g) => (
              <div key={g.name} className="w-[150px]">
                <div className={`h-20 border border-line ${g.cls}`} />
                <p className="mt-2 text-body text-ink">{g.name}</p>
                <p className="text-caption tabular-nums text-ink-muted">{g.hex}</p>
                <p className="text-caption text-ink-muted">{g.note}</p>
              </div>
            ))}
          </div>
        </Row>

        <Row label="Ink">
          <div className="space-y-2">
            {INKS.map((i) => (
              <p key={i.name} className={`text-body ${i.cls}`}>
                {i.name} <span className="tabular-nums">{i.hex}</span> — {i.note}
              </p>
            ))}
            <p className="pt-2 text-caption text-ink-muted">
              There were seven, and two of them were the same hex under two names.
            </p>
          </div>
        </Row>

        {/* ── THE ONE ACTION ───────────────────────────────────────── */}
        <Row label="One action">
          <div className="flex flex-wrap items-center gap-4">
            <button className="bg-action px-6 py-3 text-body font-medium text-action-ink">
              Request to book
            </button>
            <button className="border border-ink px-6 py-3 text-body text-ink">
              Secondary
            </button>
            <button className="text-body text-ink underline underline-offset-4">
              Tertiary
            </button>
          </div>
          <p className="mt-3 text-caption text-ink-muted">
            Gold fills exactly one thing per screen. Everything else is a line or a word.
          </p>
        </Row>

        {/* ── NO CORNERS ───────────────────────────────────────────── */}
        <Row label="No corners">
          <div className="flex flex-wrap items-end gap-4">
            <div className="h-24 w-32 bg-surface-sunken border border-line" />
            <div className="h-24 w-24 bg-surface-sunken border border-line" />
            <div className="h-12 w-12 rounded-full bg-surface-sunken border border-line" />
          </div>
          <p className="mt-3 text-caption text-ink-muted">
            Zero, everywhere. 112 radii were removed across eleven different shapes.
            The one exception is a true circle, which is a shape rather than a softened corner.
          </p>
        </Row>

        {/* ── THE CARD, WHICH IS MOST OF THE SITE ──────────────────── */}
        <Row label="A listing">
          <div className="grid max-w-[520px] grid-cols-2 gap-5">
            {[
              { n: "Luazo Crib", m: "Lagos · Stays", p: "₦32,000", r: 1.25 },
              { n: "Ocean view resort", m: "Lagos · Stays", p: "See the menu", r: 0.8 },
            ].map((c) => (
              <div key={c.n}>
                <div className="bg-surface-sunken" style={{ aspectRatio: `1 / ${c.r}` }} />
                <h3 className="pt-3 text-body font-medium leading-snug text-ink">{c.n}</h3>
                <p className="mt-0.5 text-caption text-ink-muted">{c.m}</p>
                <p className="mt-1 text-caption text-ink">{c.p}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-caption text-ink-muted">
            The photograph is the tile. The name is the only thing at 16; everything
            else on a card is 12.
          </p>
        </Row>

        {/* ── CHROME ───────────────────────────────────────────────── */}
        <Row label="Controls">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-ink px-4 py-2 text-caption text-surface">For you</span>
            <span className="bg-surface-sunken px-4 py-2 text-caption text-ink">Stays</span>
            <span className="bg-surface-sunken px-4 py-2 text-caption text-ink">Experiences</span>
          </div>
          <input
            placeholder="Search places, food, experiences"
            aria-label="Example search"
            className="mt-4 w-full max-w-[420px] border border-line bg-card px-4 py-2.5 text-body text-ink placeholder:text-ink-muted"
          />
          <p className="mt-3 text-caption text-ink-muted">
            A control is chrome, so it sits at 12 and never competes with the name
            of a business. The search field stays at 16, because anything under it
            makes an iPhone zoom the page and not zoom back.
          </p>
        </Row>
      </div>
    </div>
  );
}
