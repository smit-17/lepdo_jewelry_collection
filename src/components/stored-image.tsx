import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const cache = new Map<string, string>();

/**
 * Resolves an image reference that is either a public URL/path or a private
 * storage object stored as "bucket/path/to/file.jpg".
 */
export function useImageSrc(reference: string | null | undefined) {
  const [src, setSrc] = useState<string | null>(() => {
    if (!reference) return null;
    if (reference.startsWith("http") || reference.startsWith("/")) return reference;
    return cache.get(reference) ?? null;
  });

  useEffect(() => {
    let active = true;
    if (!reference) {
      setSrc(null);
      return;
    }
    if (reference.startsWith("http") || reference.startsWith("/")) {
      setSrc(reference);
      return;
    }
    const cached = cache.get(reference);
    if (cached) {
      setSrc(cached);
      return;
    }
    const [bucket, ...rest] = reference.split("/");
    supabase.storage
      .from(bucket ?? "")
      .createSignedUrl(rest.join("/"), 60 * 60 * 24)
      .then(({ data }) => {
        if (!active || !data?.signedUrl) return;
        cache.set(reference, data.signedUrl);
        setSrc(data.signedUrl);
      });
    return () => {
      active = false;
    };
  }, [reference]);

  return src;
}

export function StoredImage({
  reference,
  alt,
  className,
  eager,
}: {
  reference: string | null | undefined;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const src = useImageSrc(reference);
  if (!src) {
    return <div className={cn("bg-muted animate-pulse", className)} aria-hidden />;
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
