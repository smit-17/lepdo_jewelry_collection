import { useNavigate } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { ProductCard, ProductCardSkeleton } from "@/components/product-card";
import { StoredImage } from "@/components/stored-image";
import {
  categoryTree,
  fetchCategories,
  fetchProducts,
  type ProductQuery,
} from "@/lib/catalogue";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";

export type CatalogueSearch = {
  gender?: string | undefined;
  category?: string | undefined;
  subcategory?: string | undefined;
  q?: string | undefined;
  page?: number | undefined;
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);

export function validateCatalogueSearch(raw: Record<string, unknown>): CatalogueSearch {
  const gender = str(raw["gender"]);
  return {
    gender: gender === "men" ? "men" : "women",
    category: str(raw["category"]),
    subcategory: str(raw["subcategory"]),
    q: str(raw["q"]),
    page: Number(raw["page"]) > 0 ? Number(raw["page"]) : 1,
  };
}

export function CatalogueBrowser({
  search,
  navigateTo,
}: {
  search: CatalogueSearch;
  navigateTo: "/" | "/jewellery";
}) {
  const navigate = useNavigate({ from: navigateTo });

  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const gender = search.gender ?? "women";

  // 6 rows per batch — columns are responsive (2 / 3 / 4)
  const [columns, setColumns] = useState(4);
  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      setColumns(w >= 1024 ? 4 : w >= 640 ? 3 : 2);
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);
  const batchSize = columns * 6;

  const filters = {
    gender,
    category: search.category,
    subcategory: search.subcategory,
    q: search.q,
  };

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["products", "infinite", { ...filters, batchSize }],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchProducts({ ...filters, page: pageParam, pageSize: batchSize } as ProductQuery),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });

  const products = data?.pages.flatMap((p) => p.products) ?? [];

  const sentinel = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const tree = categoryTree(categories, gender);
  const activeMain = tree.find((c) => c.id === search.category);

  useEffect(() => {
    track("homepage_visit");
  }, []);

  const update = (patch: Partial<CatalogueSearch>) =>
    void navigate({
      search: (prev: CatalogueSearch) => ({ ...prev, ...patch, page: patch.page ?? 1 }),
    });

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      {/* Gender tabs */}
      <div className="relative mx-auto grid w-full max-w-xs grid-cols-2 rounded-full bg-secondary p-1">
        <span
          className={cn(
            "absolute inset-y-1 w-[calc(50%-0.25rem)] rounded-full bg-primary transition-transform duration-300 ease-out",
            gender === "men" ? "translate-x-[2px]" : "translate-x-[calc(100%+2px)]",
          )}
        />
        {(["men", "women"] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => update({ gender: g, category: undefined, subcategory: undefined })}
            className={cn(
              "relative z-10 rounded-full py-2 text-sm font-medium transition-colors",
              gender === g ? "text-primary-foreground" : "text-foreground",
            )}
          >
            {g === "men" ? "Men's" : "Women's"}
          </button>
        ))}
      </div>

      {/* Categories */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-3">
        {tree.map((cat) => {
          const active = search.category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                if (!active) track("category_click", { categoryId: cat.id });
                update({ category: active ? undefined : cat.id, subcategory: undefined });
              }}
              className={cn(
                "group relative w-full overflow-hidden rounded-2xl border transition-all sm:rounded-xl",
                active ? "border-accent shadow-lift" : "border-border hover:border-accent",
              )}
            >
              <div className="aspect-square bg-muted sm:aspect-[4/3]">
                <StoredImage
                  reference={cat.image_url}
                  alt={cat.name}
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <span
                className={cn(
                  "block py-2.5 text-center text-sm font-medium",
                  active ? "bg-primary text-primary-foreground" : "bg-card text-foreground",
                )}
              >
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Subcategory pills */}
      {activeMain && activeMain.children.length > 0 && (
        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
          {activeMain.children.map((sub) => {
            const active = search.subcategory === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  if (!active) track("subcategory_click", { categoryId: sub.id });
                  update({ subcategory: active ? undefined : sub.id });
                }}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition-colors sm:text-sm",
                  active
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-background text-foreground hover:border-accent",
                )}
              >
                {sub.name}
              </button>
            );
          })}
        </div>
      )}

      {(search.category || search.subcategory) && (
        <button
          type="button"
          onClick={() => void navigate({ search: { gender, page: 1 } as CatalogueSearch })}
          className="mt-5 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-accent"
        >
          <X className="size-3.5" /> Clear filters
        </button>
      )}

      {/* Product grid */}
      <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-14 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: batchSize }).map((_, i) => <ProductCardSkeleton key={i} />)
          : products.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
      </div>

      {!isLoading && products.length === 0 && (
        <div className="py-20 text-center">
          <h2 className="font-display text-2xl text-foreground">No pieces found</h2>
          <p className="mt-2 text-sm text-muted-foreground">Try another category or search term.</p>
        </div>
      )}

      <div ref={sentinel} aria-hidden className="h-px w-full" />

      {isFetchingNextPage && (
        <div className="flex items-center justify-center py-8" role="status" aria-live="polite">
          <span className="size-6 animate-spin rounded-full border-2 border-border border-t-accent" />
          <span className="sr-only">Loading more pieces</span>
        </div>
      )}

    </div>
  );
}
