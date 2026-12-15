import { ButtonLink } from "@/components/ui";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";

/** Shown inside the store layout when a category or another page does not exist. */
export default function NotFound() {
  return (
    <div className="page-container flex flex-col items-center gap-3 py-20 text-center">
      <h1 className="text-28 font-bold text-ink">{en.notFound.title}</h1>
      <p className="text-16 text-muted">{en.notFound.text}</p>
      <ButtonLink href={routes.home} className="mt-3">
        {en.notFound.home}
      </ButtonLink>
    </div>
  );
}
