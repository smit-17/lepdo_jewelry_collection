import { createFileRoute } from "@tanstack/react-router";

import {
  CatalogueBrowser,
  validateCatalogueSearch,
  type CatalogueSearch,
} from "@/components/catalogue-browser";

export const Route = createFileRoute("/")({
  validateSearch: (raw: Record<string, unknown>): CatalogueSearch =>
    validateCatalogueSearch(raw),
  head: () => ({
    meta: [
      { title: "LEPDO | Fine Jewellery Catalogue" },
      {
        name: "description",
        content:
          "Browse the LEPDO jewellery catalogue — rings, bracelets, necklaces and earrings for men and women. Save favourites and enquire on WhatsApp.",
      },
      { property: "og:title", content: "LEPDO | Fine Jewellery Catalogue" },
      {
        property: "og:description",
        content: "Rings, bracelets, necklaces and earrings for men and women by LEPDO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const search = Route.useSearch();
  return (
    <>
      <h1 className="sr-only">LEPDO fine jewellery catalogue</h1>
      <CatalogueBrowser search={search} navigateTo="/" />
    </>
  );
}
