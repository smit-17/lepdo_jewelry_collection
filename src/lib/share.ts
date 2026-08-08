import { toast } from "sonner";

export async function shareProduct(opts: { name: string; sku: string; url: string }) {
  const text = `${opts.name} (${opts.sku})`;
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title: opts.name, text, url: opts.url });
      return;
    } catch {
      return;
    }
  }
  try {
    await navigator.clipboard.writeText(opts.url);
    toast.success("Product link copied");
  } catch {
    toast.error("Could not copy link");
  }
}
