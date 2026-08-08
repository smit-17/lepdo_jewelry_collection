import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { LogOut, Package, PlusCircle, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import logoAsset from "@/assets/lepdo-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { StoredImage } from "@/components/stored-image";
import { ImageUploader, type ImageItem } from "@/components/image-uploader";
import { CategoriesPanel } from "@/components/dashboard/categories-panel";
import { VisitorsPanel } from "@/components/dashboard/visitors-panel";
import { SettingsPanel } from "@/components/dashboard/settings-panel";
import {
  fetchCategories,
  fetchProducts,
  fetchSettings,
  primaryImage,
  slugify,
  sortedImages,
  type Category,
  type Product,
} from "@/lib/catalogue";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/founder/dashboard")({
  head: () => ({
    meta: [
      { title: "Founder Dashboard | LEPDO" },
      { name: "description", content: "Manage the LEPDO catalogue, enquiries and settings." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Founder Dashboard | LEPDO" },
      { property: "og:description", content: "Manage the LEPDO catalogue." },
    ],
  }),
  component: Dashboard,
});

type Tab = "overview" | "products" | "categories" | "enquiries" | "visitors" | "settings";

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "products", label: "Products" },
  { id: "categories", label: "Categories" },
  { id: "enquiries", label: "Enquiries" },
  { id: "visitors", label: "Visitors" },
  { id: "settings", label: "Settings" },
];

const emptyProduct = {
  name: "",
  sku: "",
  gender: "women",
  category_id: "",
  subcategory_id: "",
  status: "published",
  is_featured: false,
  is_new: false,
};

type Draft = typeof emptyProduct;

const ROWS_PER_PAGE = 10;

function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (!data.user) void navigate({ to: "/founder/login" });
      else setReady(true);
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
    enabled: ready,
  });
  const { data: catalogue, isLoading: productsLoading } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: () => fetchProducts({ includeDrafts: true, pageSize: 500 }),
    enabled: ready,
  });
  const { data: enquiries = [] } = useQuery({
    queryKey: ["admin", "enquiries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enquiries")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: ready,
  });
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: fetchSettings,
    enabled: ready,
  });

  const [draft, setDraft] = useState<Draft>(emptyProduct);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [folder, setFolder] = useState<string>(() => crypto.randomUUID());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

  // list controls
  const [search, setSearch] = useState("");
  const [fGender, setFGender] = useState("");
  const [fCategory, setFCategory] = useState("");
  const [fSub, setFSub] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [page, setPage] = useState(1);

  const products = useMemo(() => catalogue?.products ?? [], [catalogue]);
  const catById = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((p) => {
      if (term && !`${p.name} ${p.sku}`.toLowerCase().includes(term)) return false;
      if (fGender && p.gender !== fGender) return false;
      if (fCategory && p.category_id !== fCategory) return false;
      if (fSub && p.subcategory_id !== fSub) return false;
      if (fStatus && p.status !== fStatus) return false;
      return true;
    });
  }, [products, search, fGender, fCategory, fSub, fStatus]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ROWS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Checking access…</p>
      </div>
    );
  }

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
    void queryClient.invalidateQueries({ queryKey: ["products"] });
    void queryClient.invalidateQueries({ queryKey: ["categories"] });
    void queryClient.invalidateQueries({ queryKey: ["settings"] });
  };

  function resetForm() {
    setEditingId(null);
    setDraft(emptyProduct);
    setImages([]);
    setFolder(crypto.randomUUID());
  }

  function editProduct(product: Product) {
    setEditingId(product.id);
    setTab("products");
    setFolder(product.id);
    setDraft({
      name: product.name,
      sku: product.sku,
      gender: product.gender,
      category_id: product.category_id ?? "",
      subcategory_id: product.subcategory_id ?? "",
      status: product.status,
      is_featured: product.is_featured,
      is_new: product.is_new,
    });
    setImages(
      sortedImages(product).map((img) => ({
        id: img.id,
        reference: img.image_url,
        is_primary: img.is_primary,
      })),
    );
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveProduct(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.name.trim()) {
      toast.error("Product name is required");
      return;
    }
    if (!draft.sku.trim()) {
      toast.error("SKU / product code is required");
      return;
    }
    if (!draft.category_id) {
      toast.error("Select a main category");
      return;
    }
    if (!draft.subcategory_id) {
      toast.error("Select a subcategory");
      return;
    }

    setSaving(true);
    const payload = {
      name: draft.name.trim(),
      slug: slugify(`${draft.name} ${draft.sku}`),
      sku: draft.sku.trim(),
      gender: draft.gender,
      category_id: draft.category_id,
      subcategory_id: draft.subcategory_id,
      status: draft.status,
      is_featured: draft.is_featured,
      is_new: draft.is_new,
    };

    let productId = editingId;
    if (editingId) {
      const { error } = await supabase.from("products").update(payload).eq("id", editingId);
      if (error) {
        setSaving(false);
        toast.error(error.message);
        return;
      }
    } else {
      const { data, error } = await supabase.from("products").insert(payload).select("id").single();
      if (error || !data) {
        setSaving(false);
        toast.error(error?.message ?? "Could not save product");
        return;
      }
      productId = data.id;
    }

    if (productId) {
      await supabase.from("product_images").delete().eq("product_id", productId);
      if (images.length) {
        const rows = images.map((item, index) => ({
          product_id: productId as string,
          image_url: item.reference,
          storage_path: item.reference.startsWith("http") ? null : item.reference,
          alt_text: draft.name.trim(),
          display_order: index,
          is_primary: item.is_primary || index === 0 ? item.is_primary : false,
        }));
        if (!rows.some((r) => r.is_primary) && rows[0]) rows[0].is_primary = true;
        const { error } = await supabase.from("product_images").insert(rows);
        if (error) toast.error(error.message);
      }
    }

    setSaving(false);
    resetForm();
    refresh();
    toast.success(editingId ? "Product updated" : "Product added");
  }

  async function deleteProduct(product: Product) {
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    setConfirmDelete(null);
    if (error) toast.error(error.message);
    else {
      if (editingId === product.id) resetForm();
      refresh();
      toast.success("Product deleted");
    }
  }

  async function updateEnquiry(id: string, status: string) {
    const { error } = await supabase.from("enquiries").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      refresh();
      toast.success("Enquiry updated");
    }
  }

  const mains = categories.filter((c) => !c.parent_id && c.gender === draft.gender);
  const subs = categories.filter(
    (c) => c.parent_id === draft.category_id && c.gender === draft.gender,
  );
  const filterMains = categories.filter((c) => !c.parent_id && (!fGender || c.gender === fGender));
  const filterSubs = categories.filter((c) => (fCategory ? c.parent_id === fCategory : !!c.parent_id));

  return (
    <div className="min-h-screen bg-secondary">
      <header className="sticky top-0 z-30 border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-4">
            <img src={logoAsset.url} alt="LEPDO" width={140} height={68} className="h-8 w-auto" />
            <span className="hidden text-xs uppercase tracking-[0.3em] opacity-70 sm:inline">
              Founder dashboard
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/" className="rounded-full border border-primary-foreground/30 px-4 py-2 text-xs">
              View site
            </Link>
            <button
              type="button"
              onClick={async () => {
                await supabase.auth.signOut();
                void navigate({ to: "/founder/login" });
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-foreground"
            >
              <LogOut className="size-3.5" /> Sign out
            </button>
          </div>
        </div>
        <nav className="mx-auto flex w-full max-w-7xl gap-1 overflow-x-auto px-2 no-scrollbar sm:px-4">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "shrink-0 border-b-2 px-4 py-3 text-sm transition-colors",
                tab === item.id
                  ? "border-accent text-accent"
                  : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
        {tab === "overview" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Products", value: products.length },
              { label: "Published", value: products.filter((p) => p.status === "published").length },
              { label: "Categories", value: categories.length },
              { label: "Enquiries", value: enquiries.length },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-border bg-card p-6">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{stat.label}</p>
                <p className="mt-2 font-display text-4xl text-foreground">{stat.value}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "products" && (
          <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
            <form onSubmit={saveProduct} className="space-y-3 rounded-2xl border border-border bg-card p-5">
              <h2 className="flex items-center gap-2 font-display text-2xl text-foreground">
                <PlusCircle className="size-5 text-accent" />
                {editingId ? "Edit product" : "New product"}
              </h2>
              <Input
                placeholder="Product name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
              <Input
                placeholder="SKU / product code"
                value={draft.sku}
                onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  aria-label="Gender"
                  value={draft.gender}
                  onChange={(e) =>
                    setDraft({ ...draft, gender: e.target.value, category_id: "", subcategory_id: "" })
                  }
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="women">Women</option>
                  <option value="men">Men</option>
                </select>
                <select
                  aria-label="Status"
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Hidden</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  aria-label="Main category"
                  value={draft.category_id}
                  onChange={(e) => setDraft({ ...draft, category_id: e.target.value, subcategory_id: "" })}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Main category</option>
                  {mains.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Subcategory"
                  value={draft.subcategory_id}
                  disabled={!draft.category_id}
                  onChange={(e) => setDraft({ ...draft, subcategory_id: e.target.value })}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50"
                >
                  <option value="">{draft.category_id ? "Subcategory" : "Pick category first"}</option>
                  {subs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <ImageUploader
                bucket="product-images"
                folder={folder}
                items={images}
                onChange={setImages}
              />

              <div className="flex flex-wrap gap-4 text-sm text-foreground">
                {([
                  ["is_featured", "Featured"],
                  ["is_new", "New product"],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft[key]}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
                >
                  <Save className="size-4" /> {saving ? "Saving…" : editingId ? "Update" : "Add product"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-full border border-border px-5 py-2.5 text-sm"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="space-y-3">
              <div className="grid gap-2 rounded-2xl border border-border bg-card p-3 sm:grid-cols-2 lg:grid-cols-5">
                <Input
                  placeholder="Search name or SKU"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="lg:col-span-1"
                />
                <select
                  aria-label="Filter gender"
                  value={fGender}
                  onChange={(e) => {
                    setFGender(e.target.value);
                    setFCategory("");
                    setFSub("");
                    setPage(1);
                  }}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">All genders</option>
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                </select>
                <select
                  aria-label="Filter category"
                  value={fCategory}
                  onChange={(e) => {
                    setFCategory(e.target.value);
                    setFSub("");
                    setPage(1);
                  }}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">All categories</option>
                  {filterMains.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.gender}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter subcategory"
                  value={fSub}
                  onChange={(e) => {
                    setFSub(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">All subcategories</option>
                  {filterSubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter status"
                  value={fStatus}
                  onChange={(e) => {
                    setFStatus(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">All statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Hidden</option>
                </select>
              </div>

              {productsLoading &&
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-card" />
                ))}

              {!productsLoading &&
                pageRows.map((product) => (
                  <div
                    key={product.id}
                    className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                        <StoredImage
                          reference={primaryImage(product)}
                          alt={product.name}
                          className="size-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-lg text-foreground">{product.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {product.sku} · {product.gender} ·{" "}
                          {catById.get(product.category_id ?? "")?.name ?? "—"} ·{" "}
                          {catById.get(product.subcategory_id ?? "")?.name ?? "—"}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider",
                              product.status === "published"
                                ? "bg-success/15 text-success"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            {product.status === "published" ? "Published" : "Hidden"}
                          </span>
                          {product.is_featured && (
                            <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] uppercase tracking-wider text-accent">
                              Featured
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 sm:shrink-0">
                      <button
                        type="button"
                        onClick={() => editProduct(product)}
                        className="rounded-full border border-border px-4 py-2 text-xs hover:border-accent"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${product.name}`}
                        onClick={() => setConfirmDelete(product)}
                        className="inline-flex size-9 items-center justify-center rounded-full border border-border text-destructive hover:border-destructive"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                ))}

              {!productsLoading && filtered.length === 0 && (
                <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
                  <Package className="mx-auto mb-3 size-6" />
                  No products match these filters.
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage(currentPage - 1)}
                    className="rounded-full border border-border px-4 py-2 text-xs disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-muted-foreground">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage(currentPage + 1)}
                    className="rounded-full border border-border px-4 py-2 text-xs disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "categories" && (
          <CategoriesPanel categories={categories} products={products} onChanged={refresh} />
        )}

        {tab === "enquiries" && (
          <div className="space-y-3">
            {enquiries.map((enquiry) => (
              <div key={enquiry.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-xl text-foreground">
                      {enquiry.customer_name ?? "Website visitor"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(enquiry.created_at).toLocaleString()} ·{" "}
                      {enquiry.customer_phone ?? "no phone"} · {enquiry.product_ids.length} items
                    </p>
                  </div>
                  <select
                    aria-label="Enquiry status"
                    value={enquiry.status}
                    onChange={(e) => void updateEnquiry(enquiry.id, e.target.value)}
                    className="h-9 rounded-full border border-input bg-background px-4 text-xs"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
                {enquiry.customer_message && (
                  <p className="mt-3 text-sm text-muted-foreground">{enquiry.customer_message}</p>
                )}
              </div>
            ))}
            {enquiries.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
                No enquiries yet.
              </div>
            )}
          </div>
        )}

        {tab === "visitors" && <VisitorsPanel products={products} categories={categories} />}

        {tab === "settings" && settings && <SettingsPanel initial={settings} onSaved={refresh} />}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-card p-6">
            <h3 className="font-display text-xl text-foreground">Delete product?</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              “{confirmDelete.name}” and its images will be removed from the catalogue.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => void deleteProduct(confirmDelete)}
                className="flex-1 rounded-full bg-destructive px-4 py-2.5 text-sm font-medium text-primary-foreground"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="flex-1 rounded-full border border-border px-4 py-2.5 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
