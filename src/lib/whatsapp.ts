import { supabase } from "@/integrations/supabase/client";
import type { Product } from "./catalogue";

export type EnquiryPayload = {
  products: Product[];
  customerName?: string;
  customerMessage?: string;
  customerPhone?: string;
  sourceUrl: string;
};

export function buildMessage({
  products,
  customerName,
  customerMessage,
  sourceUrl,
}: EnquiryPayload) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const lines: string[] = [
    products.length > 1
      ? "Hello LEPDO, I am interested in these jewellery products."
      : "Hello LEPDO, I am interested in this jewellery product.",
  ];

  products.forEach((product, index) => {
    lines.push("");
    lines.push(`${products.length > 1 ? `${index + 1}. ` : ""}Product: ${product.name}`);
    lines.push(`Product Code: ${product.sku}`);
    lines.push(`Link: ${origin}/product/${product.slug}`);
  });

  if (!products.length) {
    lines.push("");
    lines.push(`Page: ${sourceUrl}`);
  }
  if (customerName) {
    lines.push("");
    lines.push(`My name: ${customerName}`);
  }
  if (customerMessage) {
    lines.push(`Message: ${customerMessage}`);
  }
  lines.push("");
  lines.push("Please share more details.");
  return lines.join("\n");
}

export async function sendEnquiry(number: string, payload: EnquiryPayload) {
  const message = buildMessage(payload);
  try {
    await supabase.from("enquiries").insert({
      customer_name: payload.customerName || null,
      customer_phone: payload.customerPhone || null,
      customer_message: payload.customerMessage || null,
      product_ids: payload.products.map((p) => p.id),
      source_url: payload.sourceUrl,
    });
  } catch {
    // never block the customer from reaching WhatsApp
  }
  const digits = (number || "").replace(/[^0-9]/g, "");
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  if (typeof window !== "undefined") window.open(url, "_blank", "noopener,noreferrer");
  return url;
}
