import { Link } from "@tanstack/react-router";
import { Phone } from "lucide-react";
import { pick, useLang } from "@/lib/i18n";
import { useContact } from "@/lib/use-contact";
import { telLink, waLink } from "@/lib/contact";
import { Logo } from "./Logo";
import { NAV } from "./Navbar";
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from "./SocialIcons";

export function Footer() {
  const { t, lang } = useLang();
  const c = useContact();
  const social = [
    { href: c.facebook_url, Icon: FacebookIcon, label: "Facebook", cls: "hover:bg-facebook" },
    { href: c.instagram_url, Icon: InstagramIcon, label: "Instagram", cls: "hover:bg-instagram" },
    { href: c.tiktok_url, Icon: TikTokIcon, label: "TikTok", cls: "hover:bg-foreground hover:text-background" },
    { href: waLink(c.whatsapp, t("wa_prefill")), Icon: WhatsAppIcon, label: "WhatsApp", cls: "hover:bg-whatsapp" },
  ];
  return (
    <footer className="relative mt-24 border-t bg-card/50">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-gold opacity-60" />
      <div className="container mx-auto grid gap-10 px-4 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo size={56} />
          <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{pick(c.settings, "about", lang) || t("final_sub")}</p>
          <div className="mt-5 flex gap-2">
            {social.map(({ href, Icon, label, cls }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors hover:text-white ${cls}`}>
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h3 className="mb-4 font-bold font-sans">{t("footer_links")}</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {NAV.filter((n) => !["/languages", "/technology", "/skills"].includes(n.to)).map((n) => (
              <li key={n.to}><Link to={n.to} className="hover:text-primary">{t(n.k)}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 font-bold font-sans">{t("footer_cats")}</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/languages" className="hover:text-primary">{t("nav_languages")}</Link></li>
            <li><Link to="/technology" className="hover:text-primary">{t("nav_tech")}</Link></li>
            <li><Link to="/skills" className="hover:text-primary">{t("nav_skills")}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 font-bold font-sans">{t("footer_contact")}</h3>
          <ul className="space-y-3 text-sm">
            <li><a href={waLink(c.whatsapp, t("wa_prefill"))} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-primary"><WhatsAppIcon className="h-4 w-4 text-whatsapp" /><span dir="ltr">{c.whatsapp}</span></a></li>
            <li><a href={telLink(c.landline)} className="flex items-center gap-2 hover:text-primary"><Phone className="h-4 w-4 text-primary" /><span dir="ltr">{c.landline}</span></a></li>
            <li><a href={c.facebook_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-primary"><FacebookIcon className="h-4 w-4 text-facebook" />Facebook</a></li>
            <li><a href={c.instagram_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-primary"><InstagramIcon className="h-4 w-4 text-instagram" />Instagram</a></li>
            <li><a href={c.tiktok_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-primary"><TikTokIcon className="h-4 w-4" />TikTok</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t py-5 text-center text-xs text-muted-foreground">
        <p>© {new Date().getFullYear()} EduZone Academy · {t("rights")}</p>
        <p className="mt-1.5">{t("credit")}</p>
        <p className="mt-2"><Link to="/login" className="text-muted-foreground/70 hover:text-primary">{t("admin_login")}</Link></p>
      </div>
    </footer>
  );
}
