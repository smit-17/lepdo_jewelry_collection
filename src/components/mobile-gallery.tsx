import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { StoredImage } from "@/components/stored-image";

type GalleryImage = { id: string; image_url: string | null; alt_text: string | null };

export function MobileGallery({
  images,
  active,
  onChange,
  fallbackAlt,
}: {
  images: GalleryImage[];
  active: number;
  onChange: (index: number) => void;
  fallbackAlt: string;
}) {
  const count = images.length;
  const [drag, setDrag] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const locked = useRef<null | "x" | "y">(null);

  const go = (dir: number) => {
    if (!count) return;
    onChange((active + dir + count) % count);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-muted md:hidden">
      <div
        className="flex touch-pan-y"
        style={{
          transform: `translate3d(calc(${-active * 100}% + ${drag}px), 0, 0)`,
          transition: drag ? "none" : "transform 350ms cubic-bezier(0.22,0.61,0.36,1)",
        }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (!t) return;
          start.current = { x: t.clientX, y: t.clientY };
          locked.current = null;
        }}
        onTouchMove={(e) => {
          if (!start.current) return;
          const t = e.touches[0];
          if (!t) return;
          const dx = t.clientX - start.current.x;
          const dy = t.clientY - start.current.y;
          if (!locked.current) locked.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
          if (locked.current === "x") setDrag(dx);
        }}
        onTouchEnd={(e) => {
          const width = (e.currentTarget as HTMLElement).clientWidth || 1;
          if (locked.current === "x" && Math.abs(drag) > width * 0.18) go(drag < 0 ? 1 : -1);
          setDrag(0);
          start.current = null;
          locked.current = null;
        }}
      >
        {images.map((image, i) => (
          <div key={image.id} className="w-full shrink-0">
            <StoredImage
              reference={image.image_url}
              alt={image.alt_text ?? fallbackAlt}
              eager={i === 0}
              className="aspect-square w-full object-cover"
            />
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous image"
            onClick={() => go(-1)}
            className="absolute left-2 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/60 bg-background/85 text-foreground shadow-soft backdrop-blur active:scale-95"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Next image"
            onClick={() => go(1)}
            className="absolute right-2 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/60 bg-background/85 text-foreground shadow-soft backdrop-blur active:scale-95"
          >
            <ChevronRight className="size-5" />
          </button>
          <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-1.5">
            {images.map((image, i) => (
              <span
                key={image.id}
                className={
                  i === active
                    ? "h-1.5 w-4 rounded-full bg-accent transition-all"
                    : "size-1.5 rounded-full bg-background/70 transition-all"
                }
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
