import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Radio option card — PDF page 25 (payment methods; also delivery zones in PDF 05).
 * 78px tall, 12px radius, 1px border; selected = 1.5px primary border on green-50.
 * Left: 20px radio. Middle: title (16 semibold) + description (14 muted).
 * Right: optional tag chip (e.g. "COD", "VISA") or plain text (`aside`: the price of a delivery zone, PDF 05).
 * align="top" (saved addresses, PDF 09): the radio sits beside the title, with room for an icon on the right.
 *
 * Render several inside a <fieldset> with the same `name`.
 */
type OptionCardProps = Omit<ComponentProps<"input">, "type" | "title" | "className" | "children"> & {
  title: ReactNode;
  description?: ReactNode;
  tag?: ReactNode;
  aside?: ReactNode;
  align?: "center" | "top";
  className?: string;
};

export function OptionCard({ title, description, tag, aside, align = "center", className, ...rest }: OptionCardProps) {
  return (
    <label
      className={cn(
        "flex min-h-[78px] cursor-pointer rounded-lg border border-border bg-white py-3.5 transition-colors",
        align === "top" ? "items-start gap-3 pr-12 pl-4" : "items-center gap-4 px-5",
        "has-[:checked]:border-[1.5px] has-[:checked]:border-primary has-[:checked]:bg-green-50",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary",
        "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
        className,
      )}
    >
      <input
        type="radio"
        className={cn(
          "size-5 shrink-0 cursor-pointer appearance-none rounded-pill border-[1.5px] border-line bg-white outline-none",
          "checked:border-primary checked:bg-primary checked:shadow-[inset_0_0_0_3px_var(--color-green-50)]",
        )}
        {...rest}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-16 font-semibold text-ink">{title}</span>
        {description ? <span className="text-14 text-muted">{description}</span> : null}
      </span>
      {aside ? <span className="shrink-0 font-display text-15 font-bold text-ink">{aside}</span> : null}
      {tag ? (
        <span className="inline-flex h-9 shrink-0 items-center rounded-sm border border-border bg-white px-3.5 font-display text-14 font-bold text-ink">
          {tag}
        </span>
      ) : null}
    </label>
  );
}
