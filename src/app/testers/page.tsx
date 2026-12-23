import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import SignupForm from "./signup-form";

/*
  WHY THIS PAGE EXISTS.

  Google Play will not promote a closed test to production until twelve
  testers have been opted in for fourteen consecutive days. The Android
  build has been finished and working for weeks. The only thing between it
  and the Play Store is twelve people with Android phones.

  It is deliberately NOT a marketing page. Somebody arrives here from a
  message a friend forwarded, and the thing they have to decide is whether
  they are willing to keep an app on their phone for a fortnight. So it
  says what is being asked, what it costs them, and what happens next, and
  it does not try to sell Sabię on the way past.
*/

export const metadata = {
  title: "Test Sabię on Android | Sabię",
  description:
    "Sabię is finished on Android and needs twelve people to keep it on their phone for fourteen days before Google will put it on the Play Store.",
};

export default function TestersPage() {
  return (
    <div className="min-h-screen bg-surface py-page">
      <Container width="narrow">
        <PageHeader
          title="Help us get Sabię onto the Play Store"
          sub="We need twelve Android phones for fourteen days."
        />

        <div className="space-y-4 text-body text-ink-body">
          <p>
            Sabię is built, working and already running on Android. It is not on the Play
            Store yet, and the reason is not the app.
          </p>
          <p>
            Google will not list a new app publicly until{" "}
            <strong className="font-medium text-ink">twelve people</strong> have had it
            installed for{" "}
            <strong className="font-medium text-ink">fourteen days in a row</strong>.
            That is the whole of what is left.
          </p>

          <h2 className="t-head pt-stack text-ink">What you are agreeing to</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Install Sabię on your Android phone, from a link we send you.</li>
            <li>Leave it installed for fourteen days.</li>
            <li>Open it now and then and have a look around.</li>
          </ul>
          <p>
            That is it. It is free, there is nothing to pay and nothing to set up. Tell us
            what you think if you want to, and if you would rather say nothing at all, the
            app simply sitting on your phone is the part that counts.
          </p>

          <h2 className="t-head pt-stack text-ink">Sign up</h2>
        </div>

        <div className="mt-5">
          <SignupForm />
        </div>

        <p className="mt-section border-t border-line pt-stack text-caption text-ink-muted">
          Sabię is a travel app for finding and booking places, food and things to do.
          Questions, or an iPhone rather than an Android phone?{" "}
          <a href="mailto:hello@sabieapp.com" className="text-primary underline underline-offset-2">
            hello@sabieapp.com
          </a>
        </p>
      </Container>
    </div>
  );
}
