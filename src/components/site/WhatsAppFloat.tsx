import { useLang } from "@/lib/i18n";
import { useContact } from "@/lib/use-contact";
import { waLink } from "@/lib/contact";
import { WhatsAppIcon } from "./SocialIcons";

export function WhatsAppFloat() {
  const { t } = useLang();
  const c = useContact();
  return (
    <a
      href={waLink(c.whatsapp, t("wa_prefill"))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("chat_with_us")}
      className="group fixed bottom-5 end-5 z-50 flex items-center"
    >
      <span className="pointer-events-none me-3 hidden rounded-full bg-card px-3 py-1.5 text-sm font-medium shadow-soft opacity-0 transition-opacity group-hover:opacity-100 md:block">{t("chat_with_us")}</span>
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-elegant transition-transform group-hover:scale-110">
        <span className="absolute inset-0 animate-ping rounded-full bg-whatsapp opacity-30" />
        <WhatsAppIcon className="relative h-7 w-7" />
      </span>
    </a>
  );
}
