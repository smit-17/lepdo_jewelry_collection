import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Check, Eye, Heart, MessageCircle, Plus, Share2, X } from "lucide-react";

import { StoredImage } from "@/components/stored-image";
import { fetchSettings, primaryImage, type Product } from "@/lib/catalogue";
import { useFavourites, useHydrated, useSelection } from "@/lib/local-store";
import { shareProduct } from "@/lib/share";
import { sendEnquiry } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";

function FloatIcon({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full border border-border/60 bg-background/85 text-foreground shadow-soft backdrop-blur transition-all duration-300 hover:border-accent hover:text-accent",
        active && "border-accent text-accent",
      )}
    >
      {children}
    </button>
  );
}

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const favourites = useFavourites();
  const selection = useSelection();
  const hydrated = useHydrated();
  const [quickView, setQuickView] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isTouch = useRef(false);
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });
  const saved = hydrated && favourites.has(product.id);
  const picked = hydrated && selection.has(product.id);

  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!revealed) return;
    const onOutside = (e: PointerEvent) => {
      if (!cardRef.current?.contains(e.target as Node)) setRevealed(false);
    };
    const close = () => setRevealed(false);
    document.addEventListener("pointerdown", onOutside);
    window.addEventListener("scroll", close, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      window.removeEventListener("scroll", close);
    };
  }, [revealed]);


  const url =
    typeof window !== "undefined" ? `${window.location.origin}/product/${product.slug}` : "";

  return (
    <>
      <article
        ref={cardRef}
        className="group rise-in relative flex flex-col overflow-hidden rounded-none bg-background transition-all duration-500 hover:-translate-y-1"
        style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
        onPointerDown={(e) => {
          isTouch.current = e.pointerType !== "mouse";
        }}
      >
        <Link
          to="/product/$slug"
          params={{ slug: product.slug }}
          className="block"
          onClick={(e) => {
            if (isTouch.current && !revealed) {
              e.preventDefault();
              setRevealed(true);
            }
          }}
        >
          <div className="relative aspect-square overflow-hidden bg-secondary/40 transition-shadow duration-500 group-hover:shadow-lift">
            <StoredImage
              reference={primaryImage(product)}
              alt={product.name}
              className="size-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.08]"
            />

            {/* Floating actions: horizontal bar on mobile, vertical on hover for desktop */}
            <div
              className={cn(
                "pointer-events-none absolute inset-x-2 bottom-2 flex translate-y-2 items-center justify-center gap-2 rounded-full border border-border/60 bg-background/85 p-1.5 opacity-0 shadow-soft backdrop-blur transition-all duration-200 ease-out",
                "sm:inset-x-auto sm:bottom-auto sm:right-3 sm:top-3 sm:translate-y-1 sm:flex-col sm:gap-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none sm:group-hover:pointer-events-auto sm:group-hover:translate-y-0 sm:group-hover:opacity-100",
                revealed && "pointer-events-auto translate-y-0 opacity-100",
              )}
            >
              <FloatIcon
                label={saved ? "Remove from favourites" : "Add to favourites"}
                active={saved}
                onClick={() => {
                  favourites.toggle(product.id);
                  track("favourite_click", { productId: product.id });
                }}
              >
                <Heart className={cn("size-4", saved && "fill-current")} />
              </FloatIcon>
              <FloatIcon
                label="Share product"
                onClick={() => {
                  track("product_share", { productId: product.id });
                  void shareProduct({ name: product.name, sku: product.sku, url });
                }}
              >
                <Share2 className="size-4" />
              </FloatIcon>
              <FloatIcon label="Quick view" onClick={() => setQuickView(true)}>
                <Eye className="size-4" />
              </FloatIcon>
              <FloatIcon
                label={picked ? "Remove from selection" : "Add to selection"}
                active={picked}
                onClick={() => selection.toggle(product.id)}
              >
                {picked ? <Check className="size-4" /> : <Plus className="size-4" />}
              </FloatIcon>
            </div>
          </div>
        </Link>



      </article>

      {quickView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close quick view"
            onClick={() => setQuickView(false)}
            className="absolute inset-0 bg-foreground/50 backdrop-blur-sm"
          />
          <div className="rise-in relative z-10 grid w-full max-w-3xl gap-6 rounded-2xl bg-background p-5 shadow-lift sm:grid-cols-2 sm:p-6">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setQuickView(false)}
              className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-full border border-border text-foreground hover:border-accent hover:text-accent"
            >
              <X className="size-4" />
            </button>
            <div className="aspect-square overflow-hidden rounded-xl bg-secondary/40">
              <StoredImage
                reference={primaryImage(product)}
                alt={product.name}
                className="size-full object-cover"
                eager
              />
            </div>
            <div className="flex flex-col justify-center">
              <h3 className="font-display text-2xl text-foreground">{product.name}</h3>
              <p className="mt-2 text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
                {product.sku}
              </p>
              <div className="mt-6 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    track("whatsapp_click", { productId: product.id });
                    void sendEnquiry(settings?.whatsapp_number ?? "", {
                      products: [product],
                      sourceUrl: url,
                    });
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-success px-5 py-3 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.02]"
                >
                  <MessageCircle className="size-4" /> Enquire on WhatsApp
                </button>
                <Link
                  to="/product/$slug"
                  params={{ slug: product.slug }}
                  className="inline-flex items-center justify-center rounded-full border border-border px-5 py-3 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  View full details
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden">
      <div className="aspect-square animate-pulse bg-secondary/50" />
      <div className="space-y-2 py-4">
        <div className="mx-auto h-4 w-3/4 animate-pulse rounded bg-secondary/50" />
        <div className="mx-auto h-3 w-16 animate-pulse rounded bg-secondary/50" />
      </div>
    </div>
  );
}
