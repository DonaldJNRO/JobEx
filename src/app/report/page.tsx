import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import ReportForm from "./report-form";

/*
  WHY THIS PAGE EXISTS.

  Thirteen people put Sabię on their Android phones on 25 Dec 2026, and the
  only route for a bug was a WhatsApp group. A screenshot in a group of
  thirteen scrolls away within the hour, nobody can tell afterwards whether
  it was ever looked at, and the person who sent it never hears anything, so
  they stop sending.

  THE ADDRESS IS THE PRODUCT HERE. It has to be short enough to say out loud
  and to paste into a group chat: sabieapp.com/report. Anything longer and
  people go back to the group.

  IT DOES NOT ASK THEM TO BE AN ENGINEER. No title, no severity, no steps to
  reproduce. Somebody with a phone in their hand has about ten seconds of
  willingness, and a form that spends it on a dropdown gets nothing.
*/

export const metadata = {
  title: "Report something | Sabię",
  description:
    "Testing Sabię on Android and something went wrong? Tell us here and send the screenshot with it.",
  robots: { index: false, follow: false },
};

export default function ReportPage() {
  return (
    <div className="min-h-screen bg-surface py-page">
      <Container width="narrow">
        <PageHeader
          title="Something not right?"
          sub="Tell us what happened and send the picture with it."
        />

        <div className="space-y-4 text-body text-ink-body">
          <p>
            You are testing Sabię before anybody else sees it, so anything that looks
            wrong to you is worth sending. Small things too. A word in the wrong place is
            a real report.
          </p>
          <p>
            If you can, take a <strong className="font-medium text-ink">screen
            recording</strong> rather than a screenshot. It shows what you tapped and what
            happened next, and that is usually the whole answer.
          </p>
        </div>

        <div className="mt-5">
          <ReportForm />
        </div>

        <p className="mt-section border-t border-line pt-stack text-caption text-ink-muted">
          Stuck, or it will not send?{" "}
          <a href="mailto:hello@sabieapp.com" className="text-primary underline underline-offset-2">
            hello@sabieapp.com
          </a>
        </p>
      </Container>
    </div>
  );
}
