import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, Heart, FolderHeart, Home, Instagram, MessageCircle, Mail, Phone, Lock } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import logo from "@/assets/logo.png";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { fetchCategories, categoryTree, fetchSettings } from "@/lib/catalogue";
import { track } from "@/lib/analytics";
import { useFavourites, useHydrated, useSelection } from "@/lib/local-store";


export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });
  const hydrated = useHydrated();
  const favourites = useFavourites();
  const selection = useSelection();
  const digits = (settings?.whatsapp_number ?? "+91 91737 76393").replace(/[^0-9]/g, "");
  const phone = settings?.company_phone || "+91 91737 76393";
  const email = settings?.company_email || "info@lepdo.com";

  const navLinks = [
    { to: "/", label: "Home", icon: Home, count: 0 },
    { to: "/saved", label: "Favourites", icon: Heart, count: hydrated ? favourites.count : 0 },
    {
      to: "/selection",
      label: "Selected Collection",
      icon: FolderHeart,
      count: hydrated ? selection.count : 0,
    },
  ] as const;


  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background">
      <div className="relative mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-2 sm:px-4">

        <div className="flex items-center justify-start">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              aria-label="Open menu"
              className="inline-flex size-11 items-center justify-center rounded-full text-primary transition-colors hover:bg-secondary active:bg-secondary"
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent
              side="left"
              className="flex h-[100dvh] w-[86vw] max-w-xs flex-col overflow-y-auto overscroll-contain p-0 [-webkit-overflow-scrolling:touch]"
            >
              <SheetTitle className="sr-only">LEPDO navigation</SheetTitle>
              <nav className="flex flex-col gap-2 p-6 pt-14 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                <Link
                  to="/"
                  search={{ gender: "women", page: 1 }}
                  onClick={closeMenu}
                  className="font-display text-xl text-foreground hover:text-accent"
                >
                  Women's Jewellery
                </Link>
                <Link
                  to="/"
                  search={{ gender: "men", page: 1 }}
                  onClick={closeMenu}
                  className="font-display text-xl text-foreground hover:text-accent"
                >
                  Men's Jewellery
                </Link>



                <div className="mt-5 space-y-4 border-t border-border pt-5">
                  {(["men", "women"] as const).map((gender) => (
                    <div key={gender}>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                        {gender === "men" ? "Men's" : "Women's"}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {categoryTree(categories, gender).map((cat) => (
                          <Link
                            key={cat.id}
                            to="/"
                            search={{ gender, category: cat.id, page: 1 }}
                            onClick={closeMenu}
                            className="rounded-full bg-secondary px-3 py-1.5 text-sm text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                          >
                            {cat.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 space-y-3 border-t border-border pt-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Contact &amp; Information
                  </p>
                  <img src={logo} alt="LEPDO" width={150} height={44} className="h-8 w-auto" />
                  <p className="font-display text-sm text-accent">
                    {settings?.footer_tagline || "Luxury That Feels Personal"}
                  </p>

                  <ul className="space-y-2 text-sm">
                    {navLinks.map(({ to, label, icon: Icon, count }) => (
                      <li key={to}>
                        <Link
                          to={to}
                          onClick={closeMenu}
                          className="inline-flex items-center gap-2 text-foreground transition-colors hover:text-accent"
                        >
                          <Icon className="size-4" />
                          {label}
                          {count > 0 && (
                            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground">
                              {count}
                            </span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <ul className="space-y-2 border-t border-border pt-4 text-sm">
                    <li>
                      <a
                        href={`https://wa.me/${digits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => track("whatsapp_click")}
                        className="inline-flex items-center gap-2 break-all text-foreground hover:text-accent"
                      >
                        <MessageCircle className="size-4 shrink-0" /> {settings?.whatsapp_number || "+91 91737 76393"}
                      </a>
                    </li>
                    <li>
                      <a
                        href={`tel:${phone.replace(/\s/g, "")}`}
                        className="inline-flex items-center gap-2 break-all text-foreground hover:text-accent"
                      >
                        <Phone className="size-4 shrink-0" /> {phone}
                      </a>
                    </li>
                    <li>
                      <a
                        href={`mailto:${email}`}
                        className="inline-flex items-center gap-2 break-all text-foreground hover:text-accent"
                      >
                        <Mail className="size-4 shrink-0" /> {email}
                      </a>
                    </li>
                    <li>
                      <a
                        href={settings?.instagram_url || "https://instagram.com/lepdo"}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => track("instagram_click")}
                        className="inline-flex items-center gap-2 text-foreground hover:text-accent"
                      >
                        <Instagram className="size-4 shrink-0" /> Instagram
                      </a>
                    </li>
                    <li>
                      <Link
                        to="/founder/login"
                        onClick={closeMenu}
                        className="inline-flex items-center gap-2 text-foreground hover:text-accent"
                      >
                        <Lock className="size-4 shrink-0" /> Founder Panel
                      </Link>
                    </li>
                  </ul>

                  <p className="pt-2 text-xs text-muted-foreground">
                    © {new Date().getFullYear()} LEPDO
                  </p>
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>

        <Link
          to="/"
          aria-label="Go to LEPDO homepage"
          className="pointer-events-auto absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-md p-2 transition-all duration-300 hover:scale-105 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-95"
        >
          <img
            src={logo}
            alt="LEPDO fine jewellery"
            width={280}
            height={80}
            fetchPriority="high"
            className="h-12 w-auto object-contain drop-shadow-md transition-all duration-300 hover:drop-shadow-xl sm:h-16"
          />
        </Link>


        <div className="flex items-center justify-end">
          <div className="size-11" aria-hidden />
        </div>
      </div>

    </header>
  );
}
