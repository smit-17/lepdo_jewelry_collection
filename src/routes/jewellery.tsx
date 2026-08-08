import { createFileRoute } from "@tanstack/react-router";

import {
  CatalogueBrowser,
  validateCatalogueSearch,
  type CatalogueSearch,
} from "@/components/catalogue-browser";

export const Route = createFileRoute("/jewellery")({
  validateSearch: (raw: Record<string, unknown>): CatalogueSearch =>
    validateCatalogueSearch(raw),
  head: () => ({
    meta: [
      { title: "Jewellery Catalogue | LEPDO" },
      {
        name: "description",
        content:
          "Filter LEPDO jewellery by gender, category and subcategory, then enquire instantly on WhatsApp.",
      },
      { property: "og:title", content: "Jewellery Catalogue | LEPDO" },
      { property: "og:description", content: "Filter and explore every LEPDO piece." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Catalogue,
});

function Catalogue() {
  const search = Route.useSearch();
  return (
    <>
      <h1 className="sr-only">LEPDO jewellery catalogue</h1>
      <CatalogueBrowser search={search} navigateTo="/jewellery" />
    </>
  );
}
