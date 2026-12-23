import type { ReactNode } from "react";

interface Props {
  title: string;
  sub?: string;
  actions?: ReactNode;
}

/** Nine header treatments, one of which had no size class at all. */
export default function PageHeader({ title, sub, actions }: Props) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4 mb-stack">
      <div className="min-w-0">
        {/* 36px on a phone, 56px from the tablet up, where this was 24px flat.
            THE SCALE HAS TWO REGISTERS AND THIS IS THE SECOND ONE. The home
            page's opening line and a page title now share this pair, 32 to
            56, which is 3.5 to 1 against the body on a desktop. The home page
            had its own rung above this, 88px, and it was too big: that was
            Revolut's figure, and Revolut is the outlier of the four sites
            measured. What separates a statement from a title is the measure
            and the leading, not the size. It was 1.5 to 1, the ratio the whole site ran at before
            any of this, and this one component sets the title on /trips,
            /cart, /bookings, /account and the signed-out gate, so five pages
            were sitting at the old ratio behind one line. */}
        <h1 className="t-title text-ink">{title}</h1>
        {sub && <p className="mt-1.5 text-body text-ink-muted">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
