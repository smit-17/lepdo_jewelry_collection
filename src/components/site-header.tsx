import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import logoAsset from "@/assets/lepdo-logo-main.png.asset.json";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { fetchCategories, categoryTree } from "@/lib/catalogue";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background">
      <div className="relative mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-2 sm:px-4">

        <div className="flex items-center justify-start">
          <div className="size-11 sm:hidden" aria-hidden />
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              aria-label="Open menu"
              className="hidden size-11 items-center justify-center rounded-full text-primary transition-colors hover:bg-secondary active:bg-secondary sm:inline-flex"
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
            src={logoAsset.url}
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
