
create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

-- ADMINS
create table public.admins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  full_name text,
  email text,
  role text not null default 'founder',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.admins to authenticated;
grant all on public.admins to service_role;
alter table public.admins enable row level security;
create policy "admins read own row" on public.admins for select to authenticated using (user_id = auth.uid());

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

-- CATEGORIES
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  gender text not null check (gender in ('men','women')),
  parent_id uuid references public.categories(id) on delete cascade,
  image_url text,
  display_order int not null default 0,
  is_active boolean not null default true,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (gender, parent_id, slug)
);
create index categories_gender_parent_idx on public.categories(gender, parent_id);
grant select on public.categories to anon;
grant select, insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "public read active categories" on public.categories for select to anon using (is_active);
create policy "auth read categories" on public.categories for select to authenticated using (true);
create policy "admins write categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger categories_updated before update on public.categories for each row execute function public.set_updated_at();

-- PRODUCTS
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sku text not null unique,
  short_description text,
  description text,
  price numeric(12,2),
  show_price boolean not null default true,
  price_on_request boolean not null default false,
  gender text not null check (gender in ('men','women')),
  category_id uuid references public.categories(id) on delete set null,
  subcategory_id uuid references public.categories(id) on delete set null,
  stock int not null default 0,
  stock_status text not null default 'in_stock' check (stock_status in ('in_stock','out_of_stock','made_to_order')),
  is_featured boolean not null default false,
  is_new boolean not null default false,
  metal_type text,
  metal_colour text,
  metal_purity text,
  diamond_type text,
  diamond_shape text,
  diamond_carat numeric(8,2),
  diamond_colour text,
  diamond_clarity text,
  product_weight numeric(8,2),
  dimensions text,
  status text not null default 'published' check (status in ('draft','published')),
  seo_title text,
  seo_description text,
  keywords text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_gender_idx on public.products(gender);
create index products_category_idx on public.products(category_id);
create index products_subcategory_idx on public.products(subcategory_id);
create index products_status_idx on public.products(status);
create index products_created_idx on public.products(created_at desc);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public read published products" on public.products for select to anon using (status = 'published');
create policy "auth read products" on public.products for select to authenticated using (true);
create policy "admins write products" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger products_updated before update on public.products for each row execute function public.set_updated_at();

-- PRODUCT IMAGES
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text,
  display_order int not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images(product_id, display_order);
grant select on public.product_images to anon;
grant select, insert, update, delete on public.product_images to authenticated;
grant all on public.product_images to service_role;
alter table public.product_images enable row level security;
create policy "public read product images" on public.product_images for select to anon using (true);
create policy "auth read product images" on public.product_images for select to authenticated using (true);
create policy "admins write product images" on public.product_images for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ENQUIRIES
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  customer_name text,
  customer_phone text,
  customer_message text,
  product_ids uuid[] not null default '{}',
  source_url text,
  status text not null default 'new' check (status in ('new','contacted','follow_up','closed','not_interested')),
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant insert on public.enquiries to anon;
grant select, insert, update, delete on public.enquiries to authenticated;
grant all on public.enquiries to service_role;
alter table public.enquiries enable row level security;
create policy "anyone can create enquiry" on public.enquiries for insert to anon with check (true);
create policy "auth can create enquiry" on public.enquiries for insert to authenticated with check (true);
create policy "admins manage enquiries" on public.enquiries for select to authenticated using (public.is_admin());
create policy "admins update enquiries" on public.enquiries for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete enquiries" on public.enquiries for delete to authenticated using (public.is_admin());
create trigger enquiries_updated before update on public.enquiries for each row execute function public.set_updated_at();

-- SETTINGS
create table public.website_settings (
  id uuid primary key default gen_random_uuid(),
  whatsapp_number text not null default '971500000000',
  company_email text,
  company_phone text,
  company_address text,
  instagram_url text,
  facebook_url text,
  website_title text,
  website_description text,
  updated_at timestamptz not null default now()
);
grant select on public.website_settings to anon;
grant select, insert, update on public.website_settings to authenticated;
grant all on public.website_settings to service_role;
alter table public.website_settings enable row level security;
create policy "public read settings" on public.website_settings for select to anon using (true);
create policy "auth read settings" on public.website_settings for select to authenticated using (true);
create policy "admins write settings" on public.website_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger settings_updated before update on public.website_settings for each row execute function public.set_updated_at();

insert into public.website_settings (whatsapp_number, company_email, company_phone, company_address, instagram_url, website_title, website_description)
values ('971500000000','hello@lepdo.com','+971 50 000 0000','Dubai, United Arab Emirates','https://instagram.com/lepdo','LEPDO Fine Jewellery','Luxury that feels personal.');
