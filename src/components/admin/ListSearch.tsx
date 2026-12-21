"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { TextInput } from "@/components/ui";

const WAIT_MS = 300;

type ListSearchProps = {
  label: string;
  /** The search in the address. */
  value: string;
  /** Called a moment after the last key. */
  onSearch: (q: string) => void;
  className?: string;
};

/** Search field above an admin table (PDF 13, 15). It follows the address, for example after "Back". */
export function ListSearch({ label, value, onSearch, className }: ListSearchProps) {
  const [text, setText] = useState(value);
  const [shown, setShown] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (value !== shown) {
    setShown(value);
    // Not while somebody types: then the address follows the field.
    if (value !== text.trim()) setText(value);
  }
  useEffect(() => () => clearTimeout(timer.current), [value]);

  return (
    <TextInput
      type="search"
      compact
      icon={<Search size={16} strokeWidth={2} aria-hidden="true" />}
      aria-label={label}
      placeholder={label}
      maxLength={100}
      autoComplete="off"
      value={text}
      onChange={(e) => {
        const next = e.target.value;
        setText(next);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => onSearch(next.trim()), WAIT_MS);
      }}
      className={className}
    />
  );
}
