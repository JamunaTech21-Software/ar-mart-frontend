"use client";

import { useEffect, useId, useState } from "react";
import { X } from "lucide-react";
import { en } from "@/i18n/en";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

const t = en.admin.products.form.tags;
const MAX_TAGS = 20;
const MAX_LENGTH = 60;
const WAIT_MS = 250;

type TagInputProps = { value: string[]; onChange: (tags: string[]) => void; error?: string };

/** Lower case and single spaces, like the API stores them. */
const tidy = (tag: string) => tag.trim().toLowerCase().replace(/\s+/g, " ").slice(0, MAX_LENGTH);

/** Tags as chips in the field (PDF 16). Enter, a comma or leaving the field adds what was typed. */
export function TagInput({ value, onChange, error }: TagInputProps) {
  const id = useId();
  const [text, setText] = useState("");
  const [suggested, setSuggested] = useState<string[]>([]);
  const full = value.length >= MAX_TAGS;

  useEffect(() => {
    const mine = new AbortController();
    const timer = setTimeout(() => {
      // Without suggestions a tag can still be typed.
      api.get<string[]>("/admin/tags", { query: { q: text.trim() }, signal: mine.signal }).then(
        ({ data }) => setSuggested(data),
        () => undefined,
      );
    }, WAIT_MS);
    return () => {
      clearTimeout(timer);
      mine.abort();
    };
  }, [text]);

  function add(typed: string) {
    const tags = [...new Set([...value, ...typed.split(/[,;]/).map(tidy).filter(Boolean)])].slice(0, MAX_TAGS);
    if (tags.length !== value.length) onChange(tags);
    setText("");
  }

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-15 font-semibold text-ink">
        {t.label}
      </label>
      <div
        className={cn(
          "flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-md border bg-white px-2 py-1.5 transition-colors focus-within:border-primary",
          error ? "border-error" : "border-border-strong",
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-pill border border-border-strong bg-white pr-2 pl-3.5 text-14 text-ink"
          >
            <span className="min-w-0 break-words">{tag}</span>
            <button
              type="button"
              aria-label={t.remove(tag)}
              onClick={() => onChange(value.filter((other) => other !== tag))}
              className="relative flex size-5 shrink-0 items-center justify-center rounded-pill before:absolute before:-inset-1.5 hover:text-red focus-visible:outline-2 focus-visible:outline-primary"
            >
              <X size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          list={`${id}-list`}
          autoComplete="off"
          autoCapitalize="none"
          maxLength={MAX_LENGTH}
          disabled={full}
          placeholder={full ? t.full(MAX_TAGS) : t.add}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          value={text}
          onChange={(e) => {
            const typed = e.target.value;
            // A choice from the list arrives as a whole word, not letter by letter.
            const how = (e.nativeEvent as InputEvent).inputType;
            const chosen = (!how || how === "insertReplacementText") && suggested.includes(typed);
            if (chosen || /[,;]/.test(typed)) add(typed);
            else setText(typed);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              // Enter must not save the whole form.
              e.preventDefault();
              if (!e.nativeEvent.isComposing) add(text);
            } else if (e.key === "Backspace" && !text && value.length > 0) onChange(value.slice(0, -1));
          }}
          onBlur={() => add(text)}
          className="h-7 min-w-20 flex-1 bg-transparent px-1 text-14 text-ink outline-none placeholder:text-subtle"
        />
        <datalist id={`${id}-list`}>
          {suggested
            .filter((tag) => !value.includes(tag))
            .map((tag) => (
              <option key={tag} value={tag} />
            ))}
        </datalist>
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-13 text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
