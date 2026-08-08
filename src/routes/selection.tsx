import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle, Trash2, X } from "lucide-react";

import { StoredImage } from "@/components/stored-image";
import { fetchProductsByIds, fetchSettings, primaryImage } from "@/lib/catalogue";
import { useHydrated, useSelection } from "@/lib/local-store";
import { sendEnquiry } from "@/lib/whatsapp";

export const Route = createFileRoute("/selection")({
  head: () => ({
    meta: [
      { title: "Selected Collection | LEPDO" },
      {
        name: "description",
        content: "Build a shortlist of LEPDO jewellery and send it as one WhatsApp enquiry.",
      },
      { property: "og:title", content: "Selected Collection | LEPDO" },
      { property: "og:description", content: "Send your shortlist as one WhatsApp enquiry." },
    ],
  }),
  component: SelectionPage,
});

function SelectionPage() {
  const selection = useSelection();
  const hydrated = useHydrated();
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });
  const { data: products = [] } = useQuery({
    queryKey: ["products", "byIds", selection.items],
    queryFn: () => fetchProductsByIds(selection.items),
    enabled: hydrated,
  });

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-12">
      <header className="text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-accent">Shortlist</p>
        <h1 className="mt-3 font-display text-4xl text-foreground sm:text-5xl">Selected Collection</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Send every selected piece to LEPDO in one message.
        </p>
      </header>

      {hydrated && products.length === 0 ? (
        <div className="py-24 text-center">
          <h2 className="font-display text-3xl text-foreground">Your selection is empty</h2>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground"
          >
            Start selecting
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-10 divide-y divide-border rounded-2xl border border-border bg-card">
            {products.map((product) => (
              <li key={product.id} className="flex items-center gap-4 p-4">
                <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                  <StoredImage
                    reference={primaryImage(product)}
                    alt={product.name}
                    className="size-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                    {product.sku}
                  </p>
                  <Link
                    to="/product/$slug"
                    params={{ slug: product.slug }}
                    className="font-display text-xl text-foreground hover:text-accent"
                  >
                    {product.name}
                  </Link>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${product.name}`}
                  onClick={() => selection.remove(product.id)}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-border hover:border-accent"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>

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
              <MessageCircle className="size-4" /> Send enquiry ({products.length})
            </button>
            <button
              type="button"
              onClick={() => selection.clear()}
              className="inline-flex items-center gap-2 rounded-full border border-border px-7 py-3 text-sm text-foreground hover:border-accent"
            >
              <Trash2 className="size-4" /> Clear selection
            </button>
          </div>
        </>
      )}
    </div>
  );
}
