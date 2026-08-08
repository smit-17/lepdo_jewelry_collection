import { supabase } from "@/integrations/supabase/client";

export type Gender = "men" | "women";

export type Category = {
  id: string;
  name: string;
  slug: string;
  gender: string;
  parent_id: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
  seo_title: string | null;
  seo_description: string | null;
};

export type ProductImage = {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  short_description: string | null;
  description: string | null;
  price: number | null;
  show_price: boolean;
  price_on_request: boolean;
  gender: string;
  category_id: string | null;
  subcategory_id: string | null;
  stock: number;
  stock_status: string;
  is_featured: boolean;
  is_new: boolean;
  metal_type: string | null;
  metal_colour: string | null;
  metal_purity: string | null;
  diamond_type: string | null;
  diamond_shape: string | null;
  diamond_carat: number | null;
  diamond_colour: string | null;
  diamond_clarity: string | null;
  product_weight: number | null;
  dimensions: string | null;
  status: string;
  seo_title: string | null;
  seo_description: string | null;
  keywords: string | null;
  created_at: string;
  updated_at: string;
  product_images?: ProductImage[];
};

export type Settings = {
  id: string;
  whatsapp_number: string;
  company_email: string | null;
  company_phone: string | null;
  company_address: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  website_title: string | null;
  website_description: string | null;
  footer_tagline: string | null;
};

export type Enquiry = {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_message: string | null;
  product_ids: string[];
  source_url: string | null;
  status: string;
  internal_notes: string | null;
  created_at: string;
};

const PRODUCT_COLUMNS = "*, product_images(*)";

export const PAGE_SIZE = 12;

export type ProductQuery = {
  gender?: string | undefined;
  category?: string | undefined;
  subcategory?: string | undefined;
  q?: string | undefined;
  sort?: string | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
  metal?: string | undefined;
  metalColour?: string | undefined;
  shape?: string | undefined;
  stock?: string | undefined;
  featured?: boolean | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  includeDrafts?: boolean | undefined;
};

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("display_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Category[];
}

export function categoryTree(categories: Category[], gender?: string) {
  const base = categories.filter((c) => c.is_active);
  const scoped = gender ? base.filter((c) => c.gender === gender) : base;
  const mains = scoped.filter((c) => !c.parent_id);
  return mains.map((main) => ({
    ...main,
    children: scoped.filter((c) => c.parent_id === main.id),
  }));
}

export async function fetchProducts(params: ProductQuery) {
  const page = params.page && params.page > 0 ? params.page : 1;
  const pageSize = params.pageSize ?? PAGE_SIZE;
  const from = (page - 1) * pageSize;

  let query = supabase
    .from("products")
    .select(PRODUCT_COLUMNS, { count: "exact" });

  if (!params.includeDrafts) query = query.eq("status", "published");
  if (params.gender) query = query.eq("gender", params.gender);
  if (params.category) query = query.eq("category_id", params.category);
  if (params.subcategory) query = query.eq("subcategory_id", params.subcategory);
  if (params.metal) query = query.eq("metal_type", params.metal);
  if (params.metalColour) query = query.eq("metal_colour", params.metalColour);
  if (params.shape) query = query.eq("diamond_shape", params.shape);
  if (params.stock) query = query.eq("stock_status", params.stock);
  if (params.featured) query = query.eq("is_featured", true);
  if (typeof params.minPrice === "number") query = query.gte("price", params.minPrice);
  if (typeof params.maxPrice === "number") query = query.lte("price", params.maxPrice);
  if (params.q && params.q.trim()) {
    const term = `%${params.q.trim()}%`;
    query = query.or(
      [
        `name.ilike.${term}`,
        `sku.ilike.${term}`,
        `keywords.ilike.${term}`,
        `metal_type.ilike.${term}`,
        `diamond_shape.ilike.${term}`,
        `short_description.ilike.${term}`,
      ].join(","),
    );
  }

  switch (params.sort) {
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "price_asc":
      query = query.order("price", { ascending: true, nullsFirst: false });
      break;
    case "price_desc":
      query = query.order("price", { ascending: false, nullsFirst: false });
      break;
    case "name_asc":
      query = query.order("name", { ascending: true });
      break;
    case "name_desc":
      query = query.order("name", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  return {
    products: (data ?? []) as Product[],
    total: count ?? 0,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
  };
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return (data as Product) ?? null;
}

export async function fetchProductsByIds(ids: string[]): Promise<Product[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .in("id", ids);
  if (error) throw error;
  return (data ?? []) as Product[];
}

export async function fetchSettings(): Promise<Settings | null> {
  const { data, error } = await supabase
    .from("website_settings")
    .select("*")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as Settings) ?? null;
}

export function primaryImage(product: Product): string | null {
  const images = [...(product.product_images ?? [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order,
  );
  return images[0]?.image_url ?? null;
}

export function sortedImages(product: Product): ProductImage[] {
  return [...(product.product_images ?? [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order,
  );
}

export function formatPrice(product: Pick<Product, "price" | "show_price" | "price_on_request">) {
  if (product.price_on_request || !product.show_price || product.price == null) {
    return "Price on Request";
  }
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    maximumFractionDigits: 0,
  }).format(product.price);
}

export function productPath(
  product: Pick<Product, "gender" | "slug">,
  categorySlug: string,
  subcategorySlug: string,
) {
  return `/jewellery/${product.gender}/${categorySlug || "all"}/${subcategorySlug || "all"}/${product.slug}`;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
