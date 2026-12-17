/*
 * Printing a page of the API, such as the invoice (AM-80), without a new window that a browser could block.
 */

let frame: HTMLIFrameElement | null = null;

function removeFrame() {
  frame?.remove();
  frame = null;
}

/** Opens the print window of the browser for a whole HTML page. */
export function printHtml(html: string) {
  // A browser that never reported the end of the last printing leaves its frame behind.
  removeFrame();
  const next = document.createElement("iframe");
  next.setAttribute("aria-hidden", "true");
  next.tabIndex = -1;
  // Not display: none, which some browsers print as an empty page.
  next.className = "pointer-events-none fixed right-0 bottom-0 size-0 border-0";
  next.srcdoc = html;
  next.addEventListener("load", () => {
    const page = next.contentWindow;
    if (!page) return;
    // Later, because the browser is still busy with the frame during the event.
    page.addEventListener("afterprint", () => setTimeout(() => next === frame && removeFrame()));
    page.focus();
    page.print();
  });
  frame = next;
  document.body.append(next);
}

/**
 * iPhone and iPad (every browser there is Safari inside) can print the page around a hidden frame instead of
 * the frame, and some phone browsers cannot print at all. There the customer sees the page first.
 */
export function canPrintHidden(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  const apple = /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);
  return !apple && typeof window.print === "function";
}
