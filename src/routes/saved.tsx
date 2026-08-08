import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle, Trash2 } from "lucide-react";

import { ProductCard } from "@/components/product-card";
import { fetchProductsByIds, fetchSettings } from "@/lib/catalogue";
import { useFavourites, useHydrated } from "@/lib/local-store";
import { sendEnquiry } from "@/lib/whatsapp";

export const Route = createFileRoute("/saved")({
  head: () => ({
    meta: [
      { title: "Saved Collection | LEPDO" },
      { name: "description", content: "Your saved LEPDO jewellery favourites, ready to enquire about on WhatsApp." },
      { property: "og:title", content: "Saved Collection | LEPDO" },
      { property: "og:description", content: "Your saved LEPDO jewellery favourites." },
    ],
  }),
  component: SavedPage,
});

function SavedPage() {
  const favourites = useFavourites();
  const hydrated = useHydrated();
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });
  const { data: products = [] } = useQuery({
    queryKey: ["products", "byIds", favourites.items],
    queryFn: () => fetchProductsByIds(favourites.items),
    enabled: hydrated,
  });

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-12">
      <header className="text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-accent">Favourites</p>
        <h1 className="mt-3 font-display text-4xl text-foreground sm:text-5xl">Saved Collection</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {hydrated ? `${products.length} saved pieces` : "Loading…"}
        </p>
      </header>

      {hydrated && products.length > 0 && (
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() =>
              void sendEnquiry(settings?.whatsapp_number ?? "", {
                products,
                sourceUrl: typeof window !== "undefined" ? window.location.href : "",
              })
            }
            className="inline-flex items-center gap-2 rounded-full bg-success px-7 py-3 text-sm font-medium text-primary-foreground"
          >
            <MessageCircle className="size-4" /> Enquire about all
          </button>
          <button
            type="button"
            onClick={() => favourites.clear()}
            className="inline-flex items-center gap-2 rounded-full border border-border px-7 py-3 text-sm text-foreground hover:border-accent"
          >
            <Trash2 className="size-4" /> Clear list
          </button>
        </div>
      )}

      {hydrated && products.length === 0 ? (
        <div className="py-24 text-center">
          <h2 className="font-display text-3xl text-foreground">Nothing saved yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Tap the heart on any piece to keep it here.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground"
          >
            Browse the catalogue
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
