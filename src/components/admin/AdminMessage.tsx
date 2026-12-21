import { ButtonLink } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";

type AdminMessageProps = {
  /** Name of the page, above the card. */
  heading?: string;
  title: string;
  text: string;
  /** The page has its own heading already. */
  nested?: boolean;
};

/** A page that has nothing to show yet, or not for this person. */
export function AdminMessage({ heading, title, text, nested = false }: AdminMessageProps) {
  return (
    <>
      {heading ? <h1 className="mb-6 font-sans text-24 font-bold text-ink">{heading}</h1> : null}
      <div className="flex flex-col items-center gap-2 rounded-card border border-border bg-white px-5 py-16 text-center">
        {heading || nested ? (
          <p className="text-18 font-bold text-ink">{title}</p>
        ) : (
          <h1 className="font-sans text-18 font-bold text-ink">{title}</h1>
        )}
        <p className="text-15 text-muted">{text}</p>
        <ButtonLink href={routes.admin} variant="outline" className="mt-4">
          {en.admin.toDashboard}
        </ButtonLink>
      </div>
    </>
  );
}
