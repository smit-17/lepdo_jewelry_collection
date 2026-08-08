ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS storage_path TEXT;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS storage_path TEXT;
ALTER TABLE public.website_settings ADD COLUMN IF NOT EXISTS footer_tagline TEXT DEFAULT 'Luxury That Feels Personal.';

CREATE TABLE IF NOT EXISTS public.visitor_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_visitor_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  device_type TEXT,
  traffic_source TEXT,
  country TEXT,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS visitor_sessions_session_id_key ON public.visitor_sessions(session_id);
CREATE INDEX IF NOT EXISTS visitor_sessions_visitor_idx ON public.visitor_sessions(anonymous_visitor_id);
CREATE INDEX IF NOT EXISTS visitor_sessions_first_seen_idx ON public.visitor_sessions(first_seen_at);

GRANT SELECT, INSERT, UPDATE ON public.visitor_sessions TO anon;
GRANT SELECT, INSERT, UPDATE ON public.visitor_sessions TO authenticated;
GRANT ALL ON public.visitor_sessions TO service_role;
ALTER TABLE public.visitor_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can start a session" ON public.visitor_sessions FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "anyone can touch a session" ON public.visitor_sessions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "admins read sessions" ON public.visitor_sessions FOR SELECT TO authenticated USING (public.is_admin());

CREATE TABLE IF NOT EXISTS public.visitor_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  anonymous_visitor_id TEXT NOT NULL,
  session_id TEXT,
  event_type TEXT NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  page_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS visitor_events_product_idx ON public.visitor_events(product_id);
CREATE INDEX IF NOT EXISTS visitor_events_category_idx ON public.visitor_events(category_id);
CREATE INDEX IF NOT EXISTS visitor_events_type_idx ON public.visitor_events(event_type);
CREATE INDEX IF NOT EXISTS visitor_events_created_idx ON public.visitor_events(created_at);
CREATE INDEX IF NOT EXISTS visitor_events_visitor_idx ON public.visitor_events(anonymous_visitor_id);

GRANT SELECT, INSERT ON public.visitor_events TO anon;
GRANT SELECT, INSERT ON public.visitor_events TO authenticated;
GRANT ALL ON public.visitor_events TO service_role;
ALTER TABLE public.visitor_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can log an event" ON public.visitor_events FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "admins read events" ON public.visitor_events FOR SELECT TO authenticated USING (public.is_admin());