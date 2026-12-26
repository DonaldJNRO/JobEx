"use client";

import { useRef, useState } from "react";
import Field from "@/components/ui/Field";
import Button from "@/components/ui/Button";
import { cardClass, fieldClass } from "@/lib/ui-recipes";

/*
  IT HAS TO BE EASIER THAN THE GROUP CHAT.

  A tester who hits a bug has a phone in their hand and about ten seconds of
  willingness. If this asks for a title, a severity, steps to reproduce and
  an expected result, they will put it in WhatsApp instead and it will scroll
  away. So: who you are, what happened, and the picture you already took.

  THE FILES DO NOT GO THROUGH OUR SERVER. The function hands back one signed
  URL per file and the browser puts the bytes straight into Storage. A screen
  recording off a phone is routinely 40MB, which no function request body
  will carry, and a recording is the evidence worth most.
*/

const ENDPOINT = "https://europe-west1-sabie-5a231.cloudfunctions.net/submitTesterReport";

const MAX_FILES = 3;
const MAX_BYTES = 80 * 1024 * 1024;

type State = "idle" | "sending" | "done" | "failed";

/** 80MB as a phrase a person reads, not as bytes. */
function size(n: number) {
  return n >= 1024 * 1024 ? `${Math.round(n / (1024 * 1024))}MB` : `${Math.round(n / 1024)}KB`;
}

export default function ReportForm() {
  const [email, setEmail] = useState("");
  const [what, setWhat] = useState("");
  const [device, setDevice] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [state, setState] = useState<State>("idle");
  const [why, setWhy] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files, ...Array.from(list)].slice(0, MAX_FILES);
    setFiles(next);
    /*
      THE PICKER IS CLEARED so choosing the same file twice still fires a
      change event. Without this, removing a file and picking it again does
      nothing and looks like the page is broken.
    */
    if (picker.current) picker.current.value = "";
  }

  function drop(i: number) {
    setFiles(files.filter((_, n) => n !== i));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;

    const tooBig = files.find((f) => f.size > MAX_BYTES);
    if (tooBig) {
      setState("failed");
      setWhy(`${tooBig.name} is ${size(tooBig.size)}, and the limit is 80MB. A shorter recording will go through.`);
      return;
    }

    setState("sending");
    setWhy("");
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          what,
          device,
          files: files.map((f) => ({ name: f.name, contentType: f.type, size: f.size })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok) {
        setState("failed");
        setWhy((data && data.why) || "Could not send that just now. Please try again.");
        return;
      }

      /*
        THE REPORT IS ALREADY SAVED by this point. If an upload fails the
        words still reached us, so the person is told what happened rather
        than being sent back to start again with the typing lost.
      */
      const uploads: { url: string; contentType: string }[] = data.uploads || [];
      const failed: string[] = [];
      for (let i = 0; i < uploads.length; i += 1) {
        const put = await fetch(uploads[i].url, {
          method: "PUT",
          headers: { "Content-Type": uploads[i].contentType },
          body: files[i],
        }).catch(() => null);
        if (!put || !put.ok) failed.push(files[i].name);
      }

      if (failed.length) {
        setState("failed");
        setWhy(
          `Your report reached us, but ${failed.join(" and ")} did not upload. ` +
            "You can send it to us on WhatsApp instead.",
        );
        return;
      }
      setState("done");
    } catch {
      setState("failed");
      setWhy("Could not reach us just now. Please check your connection and try again.");
    }
  }

  if (state === "done") {
    return (
      <div className={cardClass({ tone: "sunken", pad: "md" })}>
        <p className="t-head text-ink">Got it, thank you.</p>
        <p className="mt-2 text-body text-ink-body">
          That is with the team. You do not need to do anything else, and you do not need
          to post it anywhere.
        </p>
        <p className="mt-3 text-caption text-ink-muted">
          Found something else? Just load this page again.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field
        label="Your email"
        required
        hint="So we can come back to you. The one you signed up with is best."
      >
        {(p) => (
          <input
            {...p}
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </Field>

      <Field
        label="What happened"
        required
        hint="Plain words are fine. What you were doing, and what it did instead."
      >
        {(p) => (
          <textarea
            {...p}
            /*
              THE KIT'S TEXTAREA, NOT ITS INPUT. Field hands every child
              FIELD.input, which is `h-11`, so `rows={5}` was overridden and
              the box came out one line tall and clipped its own placeholder.
              A form that looks like it wants one line gets one line, and the
              sentence after the first is usually the useful one.
            */
            className={fieldClass({ area: true })}
            required
            rows={5}
            maxLength={2000}
            placeholder="I tapped on a place in Lagos and the screen stayed blank."
            value={what}
            onChange={(e) => setWhat(e.target.value)}
          />
        )}
      </Field>

      <Field label="Your phone" hint="Optional. Something like Samsung A54, Android 14.">
        {(p) => (
          <input
            {...p}
            type="text"
            maxLength={120}
            value={device}
            onChange={(e) => setDevice(e.target.value)}
          />
        )}
      </Field>

      <div>
        <p className="mb-1.5 text-caption font-medium text-ink">
          A screenshot or screen recording
        </p>
        <input
          ref={picker}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm"
          multiple
          /*
            The browser's own control, wearing the system's button. Left
            alone it is the one square object on a page of pills, and it
            is also the control people are most likely to miss.
          */
          className="block w-full text-caption text-ink-body file:mr-3 file:min-h-11 file:rounded-control file:border file:border-line file:bg-surface file:px-4 file:text-caption file:font-medium file:text-ink"
          onChange={(e) => addFiles(e.target.files)}
        />
        <p className="mt-1.5 text-caption text-ink-muted">
          Up to three, 80MB each. A recording says more than a sentence ever does.
        </p>

        {files.length > 0 ? (
          <ul className="mt-2.5 space-y-1.5">
            {files.map((f, i) => (
              <li
                key={`${f.name}-${i}`}
                className="flex items-center justify-between gap-3 border border-line bg-surface px-3 py-2"
              >
                <span className="min-w-0 flex-1 truncate text-caption text-ink-body">
                  {f.name} <span className="text-ink-muted">{size(f.size)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => drop(i)}
                  className="shrink-0 text-caption font-medium text-primary underline underline-offset-2"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {state === "failed" ? (
        <p
          role="alert"
          className="border border-alarm-line bg-alarm-bg px-3 py-2.5 text-caption font-medium text-alarm-ink"
        >
          {why}
        </p>
      ) : null}

      <Button type="submit" variant="primary" block loading={state === "sending"}>
        {state === "sending" ? "Sending" : "Send it"}
      </Button>

      <p className="text-caption text-ink-muted">
        We use this to fix what you found and to come back to you about it. Nothing else,
        and we will not pass it on.
      </p>
    </form>
  );
}
