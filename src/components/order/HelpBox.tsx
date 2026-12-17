import { MessageCircle, Phone } from "lucide-react";
import { buttonClasses } from "@/components/ui";
import { en } from "@/i18n/en";
import { getStoreInfo, telHref } from "@/lib/data/shell";

const t = en.track.help;

/** "Need help?" with the shop's phone and WhatsApp (PDF 07). */
export async function HelpBox() {
  const info = await getStoreInfo();
  if (!info?.hotline && !info?.whatsappUrl) return null;
  // The ::before keeps a 44px touch target.
  const button = buttonClasses({
    variant: "outline",
    size: "sm",
    className: "relative before:absolute before:inset-x-0 before:-inset-y-1.5",
  });
  return (
    <section className="rounded-card border border-border bg-peach-25 p-4 md:p-6">
      <h2 className="text-16 font-bold text-ink">{t.title}</h2>
      <p className="mt-1 text-14 text-muted">{t.text}</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {info.hotline ? (
          <a href={telHref(info.hotline)} className={button}>
            <Phone size={14} strokeWidth={2} aria-hidden="true" />
            {t.call}
          </a>
        ) : null}
        {info.whatsappUrl ? (
          <a href={info.whatsappUrl} target="_blank" rel="noopener noreferrer" className={button}>
            <MessageCircle size={14} strokeWidth={2} aria-hidden="true" />
            {en.shell.whatsapp}
          </a>
        ) : null}
      </div>
    </section>
  );
}
