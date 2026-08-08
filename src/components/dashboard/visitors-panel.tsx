import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Category, Product } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

type EventRow = {
  id: string;
  anonymous_visitor_id: string;
  session_id: string | null;
  event_type: string;
  product_id: string | null;
  category_id: string | null;
  page_url: string | null;
  created_at: string;
};

type SessionRow = {
  id: string;
  anonymous_visitor_id: string;
  device_type: string | null;
  traffic_source: string | null;
  country: string | null;
  first_seen_at: string;
};

const startOf = (days: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - days);
  return d;
};

export function VisitorsPanel({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const [range, setRange] = useState<7 | 30>(7);

  const { data: events = [], isLoading: le } = useQuery({
    queryKey: ["admin", "visitor_events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visitor_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000);
      if (error) throw error;
      return (data ?? []) as EventRow[];
    },
  });

  const { data: sessions = [], isLoading: ls } = useQuery({
    queryKey: ["admin", "visitor_sessions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visitor_sessions")
        .select("*")
        .order("first_seen_at", { ascending: false })
        .limit(5000);
      if (error) throw error;
      return (data ?? []) as SessionRow[];
    },
  });

  const productName = useMemo(() => {
    const m = new Map<string, string>();
    products.forEach((p) => m.set(p.id, p.name));
    return m;
  }, [products]);
  const categoryName = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.id, `${c.name} · ${c.gender}`));
    return m;
  }, [categories]);

  const stats = useMemo(() => {
    const today = startOf(0);
    const week = startOf(7);
    const month = startOf(30);
    const count = (from: Date) => sessions.filter((s) => new Date(s.first_seen_at) >= from).length;
    const ofType = (t: string) => events.filter((e) => e.event_type === t).length;
    return {
      total: sessions.length,
      today: count(today),
      week: count(week),
      month: count(month),
      unique: new Set(sessions.map((s) => s.anonymous_visitor_id)).size,
      productViews: ofType("product_view"),
      whatsapp: ofType("whatsapp_click"),
      instagram: ofType("instagram_click"),
      shares: ofType("product_share"),
      favourites: ofType("favourite_click"),
    };
  }, [sessions, events]);

  const series = useMemo(() => {
    const days: { label: string; value: number }[] = [];
    for (let i = range - 1; i >= 0; i--) {
      const day = startOf(i);
      const next = new Date(day);
      next.setDate(next.getDate() + 1);
      const value = sessions.filter((s) => {
        const t = new Date(s.first_seen_at);
        return t >= day && t < next;
      }).length;
      days.push({ label: `${day.getDate()}/${day.getMonth() + 1}`, value });
    }
    return days;
  }, [sessions, range]);

  const max = Math.max(1, ...series.map((d) => d.value));

  const topProducts = useMemo(() => tally(events, "product_view", (e) => e.product_id), [events]);
  const topCategories = useMemo(() => tally(events, "category_click", (e) => e.category_id), [events]);
  const devices = useMemo(() => group(sessions.map((s) => s.device_type ?? "unknown")), [sessions]);
  const sources = useMemo(() => group(sessions.map((s) => s.traffic_source ?? "direct")), [sessions]);
  const countries = useMemo(() => group(sessions.map((s) => s.country ?? "unknown")), [sessions]);

  if (le || ls) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-card" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Total visitors", stats.total],
          ["Today", stats.today],
          ["This week", stats.week],
          ["This month", stats.month],
          ["Unique visitors", stats.unique],
          ["Product views", stats.productViews],
          ["WhatsApp clicks", stats.whatsapp],
          ["Instagram clicks", stats.instagram],
          ["Product shares", stats.shares],
          ["Favourite actions", stats.favourites],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border border-border bg-card p-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
            <p className="mt-1 font-display text-3xl text-foreground">{value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl text-foreground">Daily visitors</h3>
          <div className="flex gap-1">
            {([7, 30] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs",
                  range === r ? "border-accent bg-accent text-accent-foreground" : "border-border",
                )}
              >
                {r} days
              </button>
            ))}
          </div>
        </div>
        <div className="mt-5 flex h-40 items-end gap-1">
          {series.map((d) => (
            <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t bg-accent/80"
                style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? "4px" : "2px" }}
                title={`${d.label}: ${d.value}`}
              />
              <span className="text-[9px] text-muted-foreground">{d.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ListCard
          title="Most viewed products"
          rows={topProducts.map(([id, n]) => [productName.get(id) ?? "Unknown product", n])}
        />
        <ListCard
          title="Most viewed categories"
          rows={topCategories.map(([id, n]) => [categoryName.get(id) ?? "Unknown category", n])}
        />
        <ListCard title="Devices" rows={devices} />
        <ListCard title="Traffic sources" rows={sources} />
        <ListCard title="Visitor regions" rows={countries} />
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="font-display text-xl text-foreground">Recent activity</h3>
          <div className="mt-3 space-y-2">
            {events.slice(0, 12).map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="truncate text-foreground">
                  {e.event_type.replace(/_/g, " ")}
                  {e.product_id ? ` · ${productName.get(e.product_id) ?? ""}` : ""}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {new Date(e.created_at).toLocaleString()}
                </span>
              </div>
            ))}
            {events.length === 0 && (
              <p className="text-sm text-muted-foreground">No visitor activity recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function tally(events: EventRow[], type: string, pick: (e: EventRow) => string | null) {
  const counts = new Map<string, number>();
  events
    .filter((e) => e.event_type === type)
    .forEach((e) => {
      const key = pick(e);
      if (!key) return;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
}

function group(values: string[]): [string, number][] {
  const counts = new Map<string, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
}

function ListCard({ title, rows }: { title: string; rows: (readonly [string, number])[] }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h3 className="font-display text-xl text-foreground">{title}</h3>
      <div className="mt-3 space-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 text-sm">
            <span className="truncate text-foreground">{label}</span>
            <span className="shrink-0 text-muted-foreground">{value}</span>
          </div>
        ))}
        {rows.length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
      </div>
    </div>
  );
}
