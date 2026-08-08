import { supabase } from "@/integrations/supabase/client";

const VISITOR_KEY = "lepdo:visitor-id";
const SESSION_KEY = "lepdo:session-id";

export type VisitorEvent =
  | "homepage_visit"
  | "product_view"
  | "category_click"
  | "subcategory_click"
  | "favourite_click"
  | "product_share"
  | "whatsapp_click"
  | "instagram_click";

function uid() {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}

function visitorId() {
  let id = window.localStorage.getItem(VISITOR_KEY);
  if (!id) {
    id = uid();
    window.localStorage.setItem(VISITOR_KEY, id);
  }
  return id;
}

function sessionId() {
  let id = window.sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = uid();
    window.sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

function deviceType() {
  const w = window.innerWidth;
  if (w < 640) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

function trafficSource() {
  const ref = document.referrer;
  if (!ref) return "direct";
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "");
    if (host === window.location.hostname) return "internal";
    return host;
  } catch {
    return "direct";
  }
}

let sessionReady: Promise<void> | null = null;

const SESSION_SENT_KEY = "lepdo:session-logged";

function ensureSession() {
  if (sessionReady) return sessionReady;
  sessionReady = (async () => {
    if (window.sessionStorage.getItem(SESSION_SENT_KEY) === "1") return;
    await supabase.from("visitor_sessions").insert({
      anonymous_visitor_id: visitorId(),
      session_id: sessionId(),
      device_type: deviceType(),
      traffic_source: trafficSource(),
      country: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null,
      last_seen_at: new Date().toISOString(),
    });
    window.sessionStorage.setItem(SESSION_SENT_KEY, "1");
  })().catch(() => undefined);
  return sessionReady;
}

/** Fire-and-forget, never blocks the UI. */
export function track(
  event_type: VisitorEvent,
  extra?: { productId?: string | null; categoryId?: string | null },
) {
  if (typeof window === "undefined") return;
  const run = async () => {
    try {
      await ensureSession();
      await supabase.from("visitor_events").insert({
        anonymous_visitor_id: visitorId(),
        session_id: sessionId(),
        event_type,
        product_id: extra?.productId ?? null,
        category_id: extra?.categoryId ?? null,
        page_url: window.location.pathname + window.location.search,
      });
    } catch {
      // analytics must never break the site
    }
  };
  const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => void })
    .requestIdleCallback;
  if (typeof idle === "function") idle(() => void run());
  else setTimeout(() => void run(), 0);
}
