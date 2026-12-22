"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Check, Eye, EyeOff, Minus } from "lucide-react";
import { cn } from "@/lib/cn";
import { en } from "@/i18n/en";

/*
 * Form fields — PDF page 24.
 * Label 15px semibold → 8px → 46px control (1px border, 10px radius, 14px padding)
 * → helper / error text 13px. Required fields show a red "*".
 */

type FieldProps = {
  id: string;
  label?: ReactNode;
  /** At the end of the label line, such as "Forgot?" (PDF 11). */
  labelEnd?: ReactNode;
  required?: boolean;
  /** Small grey text under the control ("Order confirmation SMS will go to this number"). */
  hint?: ReactNode;
  /** Error message; also turns the control border red. */
  error?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function Field({ id, label, labelEnd, required, hint, error, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col", className)}>
      {label ? (
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="text-15 font-semibold text-ink">
            {label}
            {required ? (
              <span className="ml-1 text-error">
                <span aria-hidden="true">*</span>
                <span className="sr-only"> ({en.common.required})</span>
              </span>
            ) : null}
          </label>
          {labelEnd}
        </div>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-13 text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-13 text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const control =
  "w-full rounded-md border bg-white text-15 text-ink placeholder:text-subtle outline-none transition-colors " +
  "focus:border-primary disabled:cursor-not-allowed disabled:bg-sand";

const borderFor = (error?: ReactNode) => (error ? "border-error" : "border-border-strong");

function describedBy(id: string, hint?: ReactNode, error?: ReactNode) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}

type SharedProps = Omit<FieldProps, "id" | "children" | "className"> & {
  id?: string;
  /** Class for the wrapper (label + control + message). */
  className?: string;
};

// ------------------------------------------------------------------ text input

export type TextInputProps = SharedProps & Omit<ComponentProps<"input">, "className" | "id">;

/** `compact`: 38px high, for the search fields above the admin tables (PDF 13, 15, 17). */
export function TextInput({
  id,
  label,
  labelEnd,
  required,
  hint,
  error,
  className,
  compact = false,
  icon,
  ...rest
}: TextInputProps & { compact?: boolean; icon?: ReactNode }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <Field id={fieldId} label={label} labelEnd={labelEnd} required={required} hint={hint} error={error} className={className}>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">{icon}</span>
        ) : null}
        <input
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
          className={cn(control, borderFor(error), compact ? "h-[38px]" : "h-[46px]", icon ? "pr-3.5 pl-[38px]" : "px-3.5")}
          {...rest}
        />
      </div>
    </Field>
  );
}

// -------------------------------------------------------------- password input

/** Password field with an eye button that shows or hides what was typed. Not in the PDF; asked for by the team. */
export function PasswordInput({
  id,
  label,
  labelEnd,
  required,
  hint,
  error,
  className,
  ...rest
}: Omit<TextInputProps, "type">) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Field id={fieldId} label={label} labelEnd={labelEnd} required={required} hint={hint} error={error} className={className}>
      <div className="relative">
        <input
          id={fieldId}
          type={visible ? "text" : "password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
          className={cn(control, borderFor(error), "password-input h-[46px] pr-12 pl-3.5")}
          {...rest}
        />
        <button
          type="button"
          aria-label={visible ? en.common.hidePassword : en.common.showPassword}
          aria-controls={fieldId}
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-px right-px flex w-control items-center justify-center rounded-md text-muted hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          <Icon size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </Field>
  );
}

// ----------------------------------------------------------------- phone input

/** Phone input with the "+88" prefix (PDF 24, 05, 07, 08). */
export function PhoneInput(props: TextInputProps) {
  return (
    <PrefixInput
      type="tel"
      inputMode="numeric"
      autoComplete="tel-national"
      prefixText={en.common.phonePrefix}
      prefixClass="w-[50px]"
      {...props}
    />
  );
}

/** Amount in Taka with the "৳" prefix (PDF 16). */
export function MoneyInput(props: TextInputProps) {
  return (
    <PrefixInput inputMode="decimal" autoComplete="off" prefixText={en.common.taka} prefixClass="w-[34px]" {...props} />
  );
}

/** Percent, with the box of the money field (PDF 19 "Amount" when the type is Percent). */
export function PercentInput(props: TextInputProps) {
  return <PrefixInput inputMode="numeric" autoComplete="off" prefixText="%" prefixClass="w-[34px]" {...props} />;
}

/** COD amount with the two-line "COD ৳" box in front (PDF 14). */
export function CodInput(props: TextInputProps) {
  return (
    <PrefixInput
      inputMode="decimal"
      autoComplete="off"
      prefixText={`${en.admin.courier.codShort}\n${en.common.taka}`}
      prefixClass="w-[57px] text-center leading-[1.15] whitespace-pre-line"
      {...props}
    />
  );
}

function PrefixInput({
  id,
  label,
  required,
  hint,
  error,
  className,
  prefixText,
  prefixClass,
  ...rest
}: TextInputProps & { prefixText: string; prefixClass: string }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <Field id={fieldId} label={label} required={required} hint={hint} error={error} className={className}>
      <div
        className={cn(
          "flex h-[46px] w-full overflow-hidden rounded-md border bg-white transition-colors focus-within:border-primary",
          borderFor(error),
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "flex shrink-0 items-center justify-center border-r border-border-strong bg-sand text-15 font-semibold text-muted",
            prefixClass,
          )}
        >
          {prefixText}
        </span>
        <input
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
          className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-15 text-ink outline-none placeholder:text-subtle"
          {...rest}
        />
      </div>
    </Field>
  );
}

// ---------------------------------------------------------------------- select

export type SelectProps = SharedProps & Omit<ComponentProps<"select">, "className" | "id">;

export function Select({
  id,
  label,
  required,
  hint,
  error,
  className,
  compact = false,
  children,
  ...rest
}: SelectProps & { compact?: boolean }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <Field id={fieldId} label={label} required={required} hint={hint} error={error} className={className}>
      <div className="relative">
        <select
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
          className={cn(control, borderFor(error), compact ? "h-[38px]" : "h-[46px]", "appearance-none pr-9 pl-3.5")}
          {...rest}
        >
          {children}
        </select>
        {/* Small filled caret, as drawn in PDF 24 */}
        <svg
          aria-hidden="true"
          viewBox="0 0 10 6"
          className="pointer-events-none absolute top-1/2 right-4 h-1.5 w-2.5 -translate-y-1/2 fill-current text-muted"
        >
          <path d="M0 0h10L5 6z" />
        </svg>
      </div>
    </Field>
  );
}

// -------------------------------------------------------------------- textarea

export type TextareaProps = SharedProps & Omit<ComponentProps<"textarea">, "className" | "id">;

export function Textarea({ id, label, required, hint, error, className, rows = 3, ...rest }: TextareaProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <Field id={fieldId} label={label} required={required} hint={hint} error={error} className={className}>
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error)}
        className={cn(control, borderFor(error), "min-h-24 resize-y px-3.5 py-3")}
        {...rest}
      />
    </Field>
  );
}

// -------------------------------------------------------------------- checkbox

type CheckboxProps = Omit<ComponentProps<"input">, "type" | "className" | "children"> & {
  label: ReactNode;
  className?: string;
};

/** 20px green checkbox with a white tick (PDF 24, 05). */
export function Checkbox({
  id,
  label,
  className,
  indeterminate = false,
  compact = false,
  ...rest
}: CheckboxProps & { indeterminate?: boolean; /** 14px, in admin tables (PDF 13, 15). */ compact?: boolean }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <label htmlFor={fieldId} className={cn("inline-flex cursor-pointer items-center gap-3 text-15 text-ink", className)}>
      <span className={cn("relative inline-flex shrink-0", compact ? "size-3.5" : "size-5")}>
        <input
          id={fieldId}
          type="checkbox"
          ref={(el) => {
            // "Some rows are ticked" exists only as a property, not in HTML.
            if (el) el.indeterminate = indeterminate;
          }}
          className={cn(
            "peer size-full cursor-pointer appearance-none rounded-xs border-[1.5px] border-line bg-white",
            "checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          )}
          {...rest}
        />
        <Check
          aria-hidden="true"
          strokeWidth={3}
          className="pointer-events-none absolute inset-0 m-auto hidden size-4/5 text-white peer-checked:block"
        />
        <Minus
          aria-hidden="true"
          strokeWidth={3}
          className="pointer-events-none absolute inset-0 m-auto hidden size-4/5 text-white peer-indeterminate:block"
        />
      </span>
      <span>{label}</span>
    </label>
  );
}

// ---------------------------------------------------------------------- toggle

type ToggleProps = Omit<ComponentProps<"button">, "onChange" | "role" | "aria-checked" | "children"> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: ReactNode;
};

/** On/off switch, 40×22 (PDF 24, used in admin). */
export function Toggle({ checked, onCheckedChange, label, className, ...rest }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "inline-flex items-center gap-3 text-16 text-ink focus-visible:outline-none",
        "[&:focus-visible>span:first-child]:outline-2 [&:focus-visible>span:first-child]:outline-offset-2 [&:focus-visible>span:first-child]:outline-primary",
        className,
      )}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-[22px] w-10 shrink-0 rounded-pill transition-colors",
          checked ? "bg-primary" : "bg-line",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-[18px] rounded-pill bg-white transition-[left]",
            checked ? "left-5" : "left-0.5",
          )}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}
