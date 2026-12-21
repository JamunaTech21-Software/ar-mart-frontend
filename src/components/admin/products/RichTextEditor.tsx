"use client";

import { useEffect, useId, useRef, useState, type ClipboardEvent, type DragEvent, type ReactNode } from "react";
import { Button, Modal, TextInput } from "@/components/ui";
import { en } from "@/i18n/en";
import { adminErrorMessage } from "@/lib/admin-session";
import { IMAGE_TYPES, imageProblem, uploadImage } from "@/lib/admin-uploads";
import { cn } from "@/lib/cn";

const t = en.admin.products.form.editor;

type RichTextEditorProps = {
  label: ReactNode;
  labelEnd?: ReactNode;
  lang: "bn" | "en";
  /** Read once: give the editor a new key to show another text. The API has cleaned it. */
  initialHtml: string | null;
  /** null: nothing in it. */
  onChange: (html: string | null) => void;
  /** The form waits until a picture has arrived. */
  onBusyChange: (busy: boolean) => void;
  error?: string;
};

const TOGGLES = [
  { command: "bold", label: t.bold, text: "B" },
  { command: "italic", label: t.italic, text: "I" },
  { command: "underline", label: t.underline, text: "U" },
  { command: "insertUnorderedList", label: t.list, text: t.listText },
] as const;

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * The browser leaves the first line outside of a paragraph and puts a new list inside one. This is put right
 * in a copy: changing the text itself would move the cursor and disturb keyboards that build Bangla letters.
 */
function tidyHtml(el: HTMLElement): string {
  const copy = el.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("p > ul, p > ol").forEach((list) => {
    const paragraph = list.parentElement;
    paragraph?.replaceWith(...paragraph.childNodes);
  });
  let line: HTMLParagraphElement | null = null;
  for (const node of [...copy.childNodes]) {
    if (node instanceof Element && node.matches("p, div, ul, ol, h1, h2, h3, h4")) {
      line = null;
      continue;
    }
    if (!line) {
      line = document.createElement("p");
      node.before(line);
    }
    line.append(node);
  }
  // Typed spaces are often non-breaking: long lines could not wrap in the shop.
  return copy.innerHTML.replace(/&nbsp;/g, " ");
}

/** "example.com" gets https://; anything that is not a web page, mail or phone link is refused. */
function linkAddress(typed: string): string | null {
  const text = typed.trim();
  if (/^(https?:\/\/|mailto:|tel:)\S+$/i.test(text) || /^\/(?!\/)\S*$/.test(text)) return text;
  if (/^[^\s:/@]+@[^\s:/@]+\.\w+$/.test(text)) return `mailto:${text}`;
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) ? `https://${text}` : null;
}

/**
 * Text with bold, italic, underline, lists, links and pictures (PDF 16). It uses the browser's own editing
 * commands. Pasted text comes without its formatting; the API cleans everything again when it is saved.
 */
export function RichTextEditor(props: RichTextEditorProps) {
  const { label, labelEnd, lang, initialHtml, onChange, onBusyChange, error } = props;
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const range = useRef<Range | null>(null);
  const abort = useRef<AbortController | null>(null);
  const [active, setActive] = useState<string[]>([]);
  const [percent, setPercent] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [link, setLink] = useState<{ address: string; exists: boolean; wrong: boolean } | null>(null);
  const message = problem ?? error;

  useEffect(() => {
    if (box.current) box.current.innerHTML = initialHtml ?? "";
    // Only the first text: after that the editor holds it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => abort.current?.abort(), []);

  useEffect(() => {
    const onSelection = () => {
      const selection = window.getSelection();
      if (!selection?.rangeCount || !box.current?.contains(selection.anchorNode)) return;
      range.current = selection.getRangeAt(0).cloneRange();
      setActive(TOGGLES.map((b) => b.command).filter((command) => document.queryCommandState(command)));
    };
    document.addEventListener("selectionchange", onSelection);
    return () => document.removeEventListener("selectionchange", onSelection);
  }, []);

  function changed() {
    const el = box.current;
    if (!el) return;
    const empty = !el.textContent?.trim() && !el.querySelector("img");
    onChange(empty ? null : tidyHtml(el));
  }

  /** Puts the cursor back where it was, or at the end. */
  function returnToText() {
    const el = box.current;
    const selection = window.getSelection();
    if (!el || !selection) return;
    const last = range.current;
    el.focus();
    if (last && el.contains(last.startContainer)) {
      selection.removeAllRanges();
      selection.addRange(last);
    } else {
      selection.selectAllChildren(el);
      selection.collapseToEnd();
    }
  }

  function run(command: string, value?: string) {
    returnToText();
    document.execCommand("styleWithCSS", false, "false");
    document.execCommand(command, false, value);
    changed();
  }

  function openLink() {
    const node = range.current?.startContainer;
    const anchor = (node instanceof Element ? node : node?.parentElement)?.closest("a");
    if (anchor && box.current?.contains(anchor)) {
      const whole = document.createRange();
      whole.selectNodeContents(anchor);
      range.current = whole;
      setLink({ address: anchor.getAttribute("href") ?? "", exists: true, wrong: false });
    } else {
      setLink({ address: "", exists: false, wrong: false });
    }
  }

  function saveLink() {
    if (!link) return;
    const address = linkAddress(link.address);
    if (!address) return setLink({ ...link, wrong: true });
    setLink(null);
    const nothingSelected = !range.current || range.current.collapsed;
    // The text can be reached again once the dialog has gone.
    requestAnimationFrame(() => {
      if (nothingSelected) {
        const href = escape(address).replace(/"/g, "&quot;");
        run("insertHTML", `<a href="${href}">${escape(link.address.trim())}</a>`);
      } else run("createLink", address);
    });
  }

  function removeLink() {
    setLink(null);
    requestAnimationFrame(() => run("unlink"));
  }

  async function addPicture(picture: File | undefined) {
    if (!picture || percent !== null) return;
    const wrong = imageProblem(picture, "content");
    setProblem(wrong);
    if (wrong) return;
    const mine = new AbortController();
    abort.current = mine;
    setPercent(0);
    onBusyChange(true);
    try {
      const { url } = await uploadImage(picture, "content", mine.signal, setPercent);
      if (!mine.signal.aborted) run("insertHTML", `<img src="${escape(url).replace(/"/g, "&quot;")}" alt="">`);
    } catch (err) {
      if (!mine.signal.aborted) setProblem(adminErrorMessage(err));
    } finally {
      onBusyChange(false);
      if (!mine.signal.aborted) setPercent(null);
    }
  }

  function onPaste(e: ClipboardEvent) {
    e.preventDefault();
    const picture = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
    const text = e.clipboardData.getData("text/plain");
    if (!text) return void addPicture(picture);
    const lines = text.split(/\r?\n/).map((line) => line.trim());
    if (lines.length === 1) document.execCommand("insertText", false, text);
    else {
      const paragraphs = lines.filter(Boolean).map((line) => `<p>${escape(line)}</p>`);
      document.execCommand("insertHTML", false, paragraphs.join(""));
    }
    changed();
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    void addPicture(e.dataTransfer.files[0]);
  }

  const tool =
    "relative rounded-sm px-2.5 py-1 text-13 font-semibold text-ink before:absolute before:inset-x-0 before:-inset-y-2 " +
    "hover:text-primary focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-border aria-pressed:text-primary";

  return (
    <div>
      <div className="mb-2 flex min-h-[22px] items-center justify-between gap-3">
        <span id={`${id}-label`} onClick={() => box.current?.focus()} className="text-15 font-semibold text-ink">
          {label}
        </span>
        {labelEnd}
      </div>
      <div
        className={cn(
          "overflow-hidden rounded-md border bg-white transition-colors focus-within:border-primary",
          message ? "border-error" : "border-border-strong",
        )}
      >
        <div
          role="toolbar"
          aria-label={t.toolbar}
          aria-controls={`${id}-text`}
          // The selection in the text stays while a button is pressed.
          onMouseDown={(e) => e.preventDefault()}
          className="flex min-h-[41px] flex-wrap items-center gap-x-0.5 border-b border-border-strong bg-sand px-2"
        >
          {TOGGLES.map((b) => (
            <button
              key={b.command}
              type="button"
              aria-label={b.label}
              title={b.label}
              aria-pressed={active.includes(b.command)}
              onClick={() => run(b.command)}
              className={tool}
            >
              {b.text}
            </button>
          ))}
          <button type="button" onClick={openLink} className={tool}>
            {t.link}
          </button>
          <button type="button" onClick={() => file.current?.click()} className={tool}>
            {t.image}
          </button>
          {percent !== null ? (
            <span role="status" className="ml-auto pr-2 text-13 text-muted">
              {t.uploading(percent)}
            </span>
          ) : null}
        </div>
        <div
          ref={box}
          id={`${id}-text`}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-labelledby={`${id}-label`}
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? `${id}-error` : undefined}
          lang={lang}
          onFocus={() => document.execCommand("defaultParagraphSeparator", false, "p")}
          onInput={changed}
          onPaste={onPaste}
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
          className="rich-text h-32 min-h-24 resize-y overflow-y-auto px-3.5 py-3 text-ink outline-none"
        />
      </div>
      {message ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-13 text-error">
          {message}
        </p>
      ) : null}
      <input
        ref={file}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        hidden
        onChange={(e) => {
          void addPicture(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {link ? (
        <Modal title={t.linkTitle} onClose={() => setLink(null)}>
          <TextInput
            label={t.address}
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            placeholder={t.addressPlaceholder}
            value={link.address}
            error={link.wrong ? t.wrongAddress : undefined}
            onChange={(e) => setLink({ ...link, address: e.target.value, wrong: false })}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              // Not the product form around it.
              e.preventDefault();
              saveLink();
            }}
          />
          <div className="mt-5 flex flex-wrap justify-end gap-2.5">
            {link.exists ? (
              <Button variant="text" onClick={removeLink}>
                {t.removeLink}
              </Button>
            ) : null}
            <Button onClick={saveLink}>{t.saveLink}</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
