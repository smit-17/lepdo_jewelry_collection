import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Instagram, MessageCircle } from "lucide-react";

import logoAsset from "@/assets/lepdo-logo.png.asset.json";
import { FooterNavLinks } from "@/components/footer-nav-links";
import { fetchSettings } from "@/lib/catalogue";
import { track } from "@/lib/analytics";

export function SiteFooter() {
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });
  const digits = (settings?.whatsapp_number ?? "").replace(/[^0-9]/g, "");

  return (
    <footer className="mt-14 bg-primary text-primary-foreground">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-4 px-6 py-8 text-center">
        <img src={logoAsset.url} alt="LEPDO" width={150} height={72} className="h-8 w-auto" />
        <p className="text-sm text-accent">
          {settings?.footer_tagline || "Luxury That Feels Personal."}
        </p>
        <FooterNavLinks />
        <div className="flex flex-wrap items-center justify-center gap-5 text-sm">

          {digits && (
            <a
              href={`https://wa.me/${digits}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("whatsapp_click")}
              className="inline-flex items-center gap-1.5 hover:text-accent"
            >
              <MessageCircle className="size-4" /> WhatsApp
            </a>
          )}
          {settings?.instagram_url && (
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("instagram_click")}
              className="inline-flex items-center gap-1.5 hover:text-accent"
            >
              <Instagram className="size-4" /> Instagram
            </a>
          )}
          {settings?.company_email && (
            <a href={`mailto:${settings.company_email}`} className="hover:text-accent">
              {settings.company_email}
            </a>
          )}
          {settings?.company_phone && (
            <a href={`tel:${settings.company_phone.replace(/\s/g, "")}`} className="hover:text-accent">
              {settings.company_phone}
            </a>
          )}
          <Link to="/founder/login" className="hover:text-accent">
            Founder Panel
          </Link>
        </div>
        <p className="text-xs opacity-60">© {new Date().getFullYear()} LEPDO</p>
      </div>
    </footer>
  );
}
