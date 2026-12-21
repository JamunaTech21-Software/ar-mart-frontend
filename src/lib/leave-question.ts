"use client";

/*
 * A form with unsaved changes asks before another page opens (components/admin/LeaveGuard). Links are caught
 * there; code that opens a page itself goes through leaveTo().
 */
let question: ((href: string) => void) | null = null;

export function setLeaveQuestion(ask: ((href: string) => void) | null) {
  question = ask;
}

/** Opens a page, unless a form wants to ask first. */
export function leaveTo(href: string, open: (href: string) => void) {
  if (question) question(href);
  else open(href);
}
