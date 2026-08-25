import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Check, ChevronRight, Heart, MessageCircle, Plus, Share2 } from "lucide-react";

import { ProductCard } from "@/components/product-card";
import { MobileGallery } from "@/components/mobile-gallery";
import { StoredImage } from "@/components/stored-image";
import {
  fetchCategories,
  fetchProductBySlug,
  fetchProducts,
  fetchSettings,
  sortedImages,
} from "@/lib/catalogue";
import { useFavourites, useHydrated, useSelection } from "@/lib/local-store";
import { shareProduct } from "@/lib/share";
import { sendEnquiry } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";

export const Route = createFileRoute("/product/$slug")({
  head: ({ params }) => {
    const title = `${params.slug.replace(/-/g, " ")} | LEPDO`;
    const description = "View images and details for this LEPDO jewellery piece and enquire on WhatsApp.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ProductPage,
});

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-4 border-b border-border py-2.5 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="break-words text-right font-medium capitalize text-foreground">{value}</span>
    </div>
  );
}

function ProductPage() {
  const { slug } = Route.useParams();
  const [active, setActive] = useState(0);
  const favourites = useFavourites();
  const selection = useSelection();
  const hydrated = useHydrated();

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => fetchProductBySlug(slug),
  });
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });

  useEffect(() => {
    if (product?.id) track("product_view", { productId: product.id });
  }, [product?.id]);
  const { data: related } = useQuery({
    queryKey: ["product", slug, "related", product?.category_id],
    queryFn: () =>
      fetchProducts({
        category: product?.category_id ?? undefined,
        gender: product?.gender,
        pageSize: 5,
      }),
    enabled: !!product,
  });

  if (isLoading) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-6 overflow-x-hidden px-4 py-6 md:grid-cols-2 md:gap-8 sm:px-6">
        <div className="aspect-square w-full animate-pulse rounded-2xl bg-muted" />
        <div className="space-y-3">
          <div className="h-3 w-24 animate-pulse rounded bg-muted" />
          <div className="h-8 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
          <div className="h-12 w-full animate-pulse rounded-full bg-muted" />
        </div>
      </div>
    );
  }

  if (!product) throw notFound();

  const images = sortedImages(product);
  const saved = hydrated && favourites.has(product.id);
  const picked = hydrated && selection.has(product.id);
  const category = categories.find((c) => c.id === product.category_id);
  const subcategory = categories.find((c) => c.id === product.subcategory_id);
  const url = typeof window !== "undefined" ? window.location.href : "";

  return (
    <div className="mx-auto w-full max-w-6xl overflow-x-hidden px-4 py-5 sm:px-6">
      <nav className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
        <Link to="/" className="shrink-0 hover:text-accent">Home</Link>
        <ChevronRight className="size-3 shrink-0" />
        <Link
          to="/"
          search={{ gender: product.gender, page: 1 }}
          className="shrink-0 capitalize hover:text-accent"
        >
          {product.gender}
        </Link>
        <ChevronRight className="size-3 shrink-0" />
        <span className="min-w-0 truncate text-foreground">{product.name}</span>
      </nav>

      <div className="mt-4 grid min-w-0 gap-6 md:mt-5 md:grid-cols-2 md:gap-8">
        <div className="min-w-0">
          <MobileGallery
            images={images}
            active={active}
            onChange={setActive}
            fallbackAlt={product.name}
          />
          <div className="hidden overflow-hidden rounded-2xl bg-muted md:block">
            <StoredImage
              reference={images[active]?.image_url ?? null}
              alt={images[active]?.alt_text ?? product.name}
              eager
              className="aspect-square w-full object-cover"
            />
          </div>

          {images.length > 1 && (
            <div className="-mx-4 mt-3 max-w-[100vw] overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:max-w-full sm:px-0">
              <div className="flex w-max gap-3 snap-x snap-mandatory">
                {images.map((image, i) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => setActive(i)}
                    className={cn(
                      "size-16 shrink-0 snap-start overflow-hidden rounded-xl border-2 transition-colors",
                      i === active ? "border-accent" : "border-transparent",
                    )}
                  >
                    <StoredImage
                      reference={image.image_url}
                      alt={image.alt_text ?? product.name}
                      className="size-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.3em] text-accent">{product.sku}</p>
          <h1 className="mt-2 break-words font-display text-2xl leading-tight text-foreground sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-5">
            <Detail label="Gender" value={product.gender} />
            <Detail label="Category" value={category?.name ?? null} />
            <Detail label="Subcategory" value={subcategory?.name ?? null} />
          </div>

          <div className="mt-6 grid min-w-0 grid-cols-1 items-center gap-3 sm:flex sm:gap-3">
            <button
              type="button"
              onClick={() =>
                void sendEnquiry(settings?.whatsapp_number ?? "", {
                  products: [product],
                  sourceUrl: url,
                })
              }
              className="group relative inline-flex min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full bg-primary px-4 py-3.5 text-sm font-semibold tracking-wide text-primary-foreground shadow-lift transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 sm:gap-3 sm:px-7 sm:py-4"
            >
              <span className="pointer-events-none absolute inset-0 bg-gold-gradient opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <span className="relative z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground sm:size-8">
                <MessageCircle className="size-4" />
              </span>
              <span className="relative z-10 truncate transition-colors duration-300 group-hover:text-accent-foreground">
                Enquire on WhatsApp
              </span>
            </button>
            <div className="flex items-center justify-center gap-3 sm:contents">
            <button
              type="button"
              onClick={() => favourites.toggle(product.id)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:border-accent sm:size-12"
              aria-label="Save to favourites"
            >
              <Heart className={cn("size-5", saved && "fill-current text-accent")} />
            </button>
            <button
              type="button"
              onClick={() => selection.toggle(product.id)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:border-accent sm:size-12"
              aria-label="Add to selected collection"
            >
              {picked ? <Check className="size-5 text-accent" /> : <Plus className="size-5" />}
            </button>
            <button
              type="button"
              onClick={() => void shareProduct({ name: product.name, sku: product.sku, url })}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border transition-colors hover:border-accent sm:size-12"
              aria-label="Share product"
            >
              <Share2 className="size-5" />
            </button>
            </div>
          </div>
        </div>
      </div>

      {related && related.products.length > 1 && (
        <section className="mt-12 sm:mt-14">
          <h2 className="font-display text-xl text-foreground sm:text-2xl">You may also like</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {related.products
              .filter((p) => p.id !== product.id)
              .slice(0, 4)
              .map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
