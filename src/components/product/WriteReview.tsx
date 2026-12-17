"use client";

import { useId, useState, useSyncExternalStore, type FormEvent } from "react";
import { Star } from "lucide-react";
import { Alert, Button, Textarea } from "@/components/ui";
import { signInPath } from "@/config/store";
import { en } from "@/i18n/en";
import { api, isApiError, userMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useSession } from "@/lib/session";

const t = en.productPage.review;
const STARS = [1, 2, 3, 4, 5];
const MAX_LENGTH = 2000;
/** Part of the address that opens the form: guests come back to it after signing in. */
const ANCHOR = "write-review";

function subscribeHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

const signIn = () =>
  window.location.assign(signInPath(`${window.location.pathname}${window.location.search}#${ANCHOR}`));

/**
 * "Write a review" (PDF 03). The PDF draws only the button; the form opens in its place (AM-79).
 * A review appears on the page after approval in the admin.
 */
export function WriteReview({ slug }: { slug: string }) {
  const { status } = useSession();
  const linked = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash === `#${ANCHOR}`,
    () => false,
  );
  const [opened, setOpened] = useState<boolean | null>(null);
  const [result, setResult] = useState<{ tone: "success" | "info"; text: string } | null>(null);
  const open = opened ?? (linked && status === "customer");

  return (
    <div id={ANCHOR} className="mt-3.5 scroll-mt-5">
      {result ? (
        <Alert tone={result.tone}>{result.text}</Alert>
      ) : open ? (
        <ReviewForm slug={slug} onDone={(tone, text) => setResult({ tone, text })} onCancel={() => setOpened(false)} />
      ) : (
        <Button
          variant="outline"
          size="sm"
          fullWidth
          onClick={() => (status === "guest" ? signIn() : setOpened(true))}
          className="relative before:absolute before:inset-x-0 before:-inset-y-1.5"
        >
          {en.productPage.writeReview}
        </Button>
      )}
    </div>
  );
}

type ReviewFormProps = {
  slug: string;
  onDone: (tone: "success" | "info", text: string) => void;
  onCancel: () => void;
};

function ReviewForm({ slug, onDone, onCancel }: ReviewFormProps) {
  const errorId = useId();
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [noRating, setNoRating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setNoRating(rating === 0);
    setError(null);
    if (rating === 0) return e.currentTarget.querySelector<HTMLInputElement>("input[type=radio]")?.focus();
    setBusy(true);
    try {
      await api.post(`/products/${encodeURIComponent(slug)}/reviews`, { rating, body: body.trim() });
      onDone("success", t.thanks);
    } catch (err) {
      if (isApiError(err) && err.isUnauthorized) return signIn();
      if (isApiError(err) && err.code === "CONFLICT") return onDone("info", t.already);
      setError(userMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-3.5 border-t border-border pt-3.5">
      <fieldset aria-describedby={noRating ? errorId : undefined}>
        <legend className="text-15 font-semibold text-ink">{t.rating}</legend>
        <div className="-ml-2 flex">
          {STARS.map((n) => (
            <label
              key={n}
              className="flex size-11 cursor-pointer items-center justify-center rounded-md has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-4 has-[:focus-visible]:outline-primary"
            >
              <input
                type="radio"
                name="rating"
                value={n}
                autoFocus={n === 1}
                checked={rating === n}
                onChange={() => {
                  setRating(n);
                  setNoRating(false);
                }}
                className="sr-only"
              />
              <span className="sr-only">{t.stars(n)}</span>
              <Star
                size={26}
                strokeWidth={0}
                aria-hidden="true"
                className={cn("fill-current", n <= rating ? "text-orange" : "text-orange/25")}
              />
            </label>
          ))}
        </div>
        {noRating ? (
          <p id={errorId} role="alert" className="text-13 text-error">
            {t.chooseRating}
          </p>
        ) : null}
      </fieldset>
      <Textarea
        label={t.body}
        placeholder={t.bodyPlaceholder}
        maxLength={MAX_LENGTH}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      {error ? <Alert tone="error">{error}</Alert> : null}
      <div className="flex gap-3">
        <Button type="submit">{busy ? en.auth.busy : t.submit}</Button>
        <Button variant="outline" onClick={onCancel}>
          {t.cancel}
        </Button>
      </div>
    </form>
  );
}
