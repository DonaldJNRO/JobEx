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
            page's opening line is the monument, 56 to 88, and it is the only
            thing on the site allowed up there. Every other page title is one
            rung down, display to hero, which is 3.5 to 1 against the body on
            a desktop. It was 1.5 to 1, the ratio the whole site ran at before
            any of this, and this one component sets the title on /trips,
            /cart, /bookings, /account and the signed-out gate, so five pages
            were sitting at the old ratio behind one line. */}
        <h1 className="text-display sm:text-hero font-medium tracking-tight text-ink text-balance">{title}</h1>
        {sub && <p className="mt-1.5 text-small text-ink-muted">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
