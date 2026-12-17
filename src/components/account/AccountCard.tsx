import type { ReactNode } from "react";

type AccountCardProps = {
  title: string;
  action?: ReactNode;
  /** "h1" when the card is the whole page. */
  heading?: "h1" | "h2";
  children: ReactNode;
};

/** White card with a title and an optional button on the right (PDF 09, "Saved addresses"). */
export function AccountCard({ title, action, heading: Heading = "h2", children }: AccountCardProps) {
  return (
    <section className="rounded-card border border-border bg-white p-4 md:p-6">
      <div className="flex min-h-[34px] items-center justify-between gap-4">
        <Heading className="text-20 font-bold text-ink">{title}</Heading>
        {action}
      </div>
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

/** Account page whose story comes later. */
export function ComingSoonCard({ title, text }: { title: string; text: string }) {
  return (
    <AccountCard title={title} heading="h1">
      <p className="text-15 text-muted">{text}</p>
    </AccountCard>
  );
}
