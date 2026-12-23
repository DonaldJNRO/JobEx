/**
 * The first thing on the page, and it is one sentence.
 *
 * WHY THERE IS A BAND HERE AT ALL, when HomeFeed's own header says "ONE BAR,
 * NOT A HERO" and argues that a marketplace should open on its products. That
 * argument is right about what it was arguing against: the old first screen was
 * a 28px headline, a subtitle, a city row and a search box selling an iOS app
 * to somebody already standing in the shop. None of that is below.
 *
 * What it got wrong is that it treated "no pitch" and "no voice" as the same
 * thing. Amazon opens on products and reads like a warehouse, which is what
 * Amazon is. Every site measured that reads as somewhere you would spend real
 * money opens on one line of type at a size nothing else on the page comes
 * near: Revolut at 87.6px against a 16px body, a ratio of 5.5 to 1. Sabie's
 * largest type anywhere on the feed was an 18px card name against 14px, a ratio
 * of 1.3 to 1, so there was nothing on the screen that was plainly first. That
 * is most of what "it looks brick" was describing.
 *
 * AND THE PIXELS ARE NOT THE PIXELS THAT WERE JUST BOUGHT BACK. The previous
 * commit took 172px off the phone fold by hiding the filter bar on scroll, and
 * a band at the top gives some of that back, so the tension is real and worth
 * naming rather than hiding. The difference is that the filter bar was PINNED:
 * 180 of its pixels stayed on screen the whole way down the feed, every screen,
 * forever. This scrolls away once and never returns. Chrome that follows you is
 * a tax; a first screen you pass through is an entrance.
 *
 * NO PHOTOGRAPH BEHIND IT, and that is the one place this deliberately parts
 * company with Aman, whose front page is a full-bleed image with a serif line
 * over it. Aman's photographs are art-directed resort photography. Sabie's are
 * field reps' phone captures of Lagos cafes and salons, which is the honest and
 * valuable thing about them, and an 88px serif laid over a phone snapshot of a
 * nail bar would read as worse than both. Documentary photographs look their
 * best as content, square and edge to edge, which is exactly what the feed
 * below now does with them. So the voice is type on the brand's own ground,
 * which is Revolut's move and the one this site can actually afford.
 *
 * THE SENTENCE IS NOT NEW. It is the site's own, already shipped as the
 * standfirst on /how-it-works. A redesign is not the moment to invent brand
 * copy nobody has approved.
 */

export default function Opening({ count, where }: { count: number; where: string }) {
  return (
    <section className="px-gutter pt-8 pb-7 sm:px-6 sm:pt-16 sm:pb-10 lg:px-8">
      {/* 56px on a phone, 88px from the tablet up. Both are rungs of the
          scale. This ran at 88px on a desktop for one day and it was too
          big; 88 was Revolut's number and three of the four sites measured
          sit near 2 to 1, not 5.5. leading at 1.02 and tracking at -0.02em are Revolut's figures to
          two decimal places: at this size the default 1.2 line-height opens
          gaps a reader falls into, and letters set for 16px are too loose.

          WEIGHT 500, which is the lightest cut the Fraunces file carries and
          also the figure Revolut sets its 87px line at. The instinct at this
          size is to reach for bold, and bold at 88px is a tabloid front page.

          max-w in `ch` rather than pixels, so the measure holds at both sizes
          without a second number: roughly 13 characters a line on a phone and
          16 on a desktop, which is two to three lines of sentence either way. */}
      {/* IT ARRIVES, RATHER THAN BEING THERE. No JavaScript: .rise-in is a
          CSS animation with backwards fill, so it runs the moment the
          stylesheet lands and holds the 0% state through its delay instead of
          flashing in first. 20px of travel rather than the usual 14, because
          a line this size needs further to move before the eye reads it as
          moving at all. */}
      <h1 className="t-statement rise-in max-w-[16ch] text-ink" style={{ ["--rise" as string]: "18px" }}>
        We book the places the booking platforms overlooked.
      </h1>

      {/* WHAT IS ACTUALLY BEHIND THE SENTENCE, counted from the feed itself
          rather than claimed. A marketplace that says how much it has is
          making a checkable statement; a marketplace that says "thousands of
          handpicked stays" is writing copy. The number comes from the same
          array the wall below renders, so it cannot disagree with it, and it
          moves when the city or the category does.

          12px, uppercase, tracked out. Every reference measured parks its
          small print at 12px and keeps it there: Revolut uses that size 110
          times on one page. */}
      {/* One stagger step behind the line, so the count reads as a
          consequence of the sentence rather than arriving beside it. */}
      <p
        className="rise-in mt-5 text-caption uppercase tracking-[0.08em] text-ink-faint sm:mt-7"
        style={{ ["--delay" as string]: "110ms" }}
      >
        {count} {count === 1 ? "place" : "places"} in {where}
      </p>
    </section>
  );
}
