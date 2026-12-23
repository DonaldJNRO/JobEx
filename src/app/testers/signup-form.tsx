"use client";

import { useState } from "react";
import Field from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import { cardClass } from "@/lib/ui-recipes";

/*
  THE EMAIL IS THE WHOLE THING.

  Google Play matches a tester by the Google account signed in to their
  phone's Play Store. Any other address is accepted by every form in the
  world and then silently never receives the app, and the person reports
  that the link is broken. So the field says so in its label, in its
  placeholder and in its hint. Three mentions of one fact is not clumsy
  here. It is the single most common way this goes wrong.

  BUILT OUT OF THE KIT, not out of its own classes. A one off form with
  its own input height and its own button is how a site ends up looking
  like several sites, which is the thing the design system commits
  undid. Field and Button carry the sizes, the focus ring and the touch
  target.
*/

const ENDPOINT = "https://europe-west1-sabie-5a231.cloudfunctions.net/joinAndroidTest";

type State = "idle" | "sending" | "done" | "failed";

export default function SignupForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");
  const [why, setWhy] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    setState("sending");
    setWhy("");
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data && data.ok) {
        setState("done");
        return;
      }
      /*
        The server's own words when it has them. A form that answers
        "something went wrong" to a typo in an email address has told the
        person nothing they can act on.
      */
      setState("failed");
      setWhy((data && data.why) || "Could not save that just now. Please try again.");
    } catch {
      setState("failed");
      setWhy("Could not reach us just now. Please check your connection and try again.");
    }
  }

  if (state === "done") {
    return (
      <div className={cardClass({ tone: "sunken", pad: "md" })}>
        <p className="t-head text-ink">You are on the list.</p>
        <p className="mt-2 text-body text-ink-body">
          We will add you to the test and send you the link to install Sabię. That can take
          a few days over the holidays, so keep an eye on that email address.
        </p>
        <p className="mt-3 text-caption text-ink-muted">
          Nothing else to do for now. If you have not heard from us by the new year, reply
          to whoever sent you this.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Your name" required>
        {(p) => (
          <input
            {...p}
            type="text"
            required
            maxLength={80}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>

      <Field
        label="The Google account on your phone"
        required
        hint="This has to be the Google account your phone uses for the Play Store, usually a Gmail address. Google matches testers by that account, so any other address will not receive the app."
      >
        {(p) => (
          <input
            {...p}
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            inputMode="email"
            placeholder="the address your Play Store is signed in with"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </Field>

      {state === "failed" ? (
        <p
          role="alert"
          className="border border-alarm-line bg-alarm-bg px-3 py-2.5 text-caption font-medium text-alarm-ink"
        >
          {why}
        </p>
      ) : null}

      <Button type="submit" variant="primary" block loading={state === "sending"}>
        {state === "sending" ? "Sending" : "Count me in"}
      </Button>

      <p className="text-caption text-ink-muted">
        We use your name and email address to add you to the test and to send you the
        link. Nothing else, and we will not pass them on.
      </p>
    </form>
  );
}
