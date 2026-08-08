import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Star, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";

import { StoredImage } from "@/components/stored-image";
import { cn } from "@/lib/utils";
import {
  ACCEPT_ATTR,
  MAX_FILE_LABEL,
  removeStoredImage,
  uploadImage,
  validateImageFile,
} from "@/lib/uploads";

export type ImageItem = { id?: string; reference: string; is_primary: boolean };

export function ImageUploader({
  bucket,
  folder,
  items,
  onChange,
  multiple = true,
  label = "Product images",
}: {
  bucket: string;
  folder: string;
  items: ImageItem[];
  onChange: (next: ImageItem[]) => void;
  multiple?: boolean;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [dragging, setDragging] = useState(false);

  async function handleFiles(fileList: FileList | File[] | null) {
    const files = Array.from(fileList ?? []);
    if (!files.length) return;
    const selected = multiple ? files : files.slice(0, 1);
    setBusy(true);
    setProgress({ done: 0, total: selected.length });
    const uploaded: ImageItem[] = [];
    for (const file of selected) {
      const problem = validateImageFile(file);
      if (problem) {
        toast.error(problem);
        setProgress((p) => ({ ...p, done: p.done + 1 }));
        continue;
      }
      try {
        const result = await uploadImage(bucket, folder, file);
        uploaded.push({ reference: result.reference, is_primary: false });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Upload failed");
      }
      setProgress((p) => ({ ...p, done: p.done + 1 }));
    }
    setBusy(false);
    if (!uploaded.length) return;
    const next = multiple ? [...items, ...uploaded] : uploaded;
    onChange(normalise(next));
    toast.success(`${uploaded.length} image${uploaded.length > 1 ? "s" : ""} uploaded`);
  }

  function normalise(list: ImageItem[]): ImageItem[] {
    if (!list.length) return list;
    return list.some((i) => i.is_primary)
      ? list
      : list.map((i, idx) => ({ ...i, is_primary: idx === 0 }));
  }

  async function remove(index: number) {
    const item = items[index];
    if (!item) return;
    await removeStoredImage(item.reference);
    onChange(normalise(items.filter((_, i) => i !== index)));
    toast.success("Image removed");
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    if (moved) next.splice(target, 0, moved);
    onChange(next);
  }

  function makePrimary(index: number) {
    onChange(items.map((item, i) => ({ ...item, is_primary: i === index })));
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-foreground">{label}</p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors",
          dragging ? "border-accent bg-accent/10" : "border-border bg-secondary/40",
        )}
      >
        {busy ? (
          <>
            <Loader2 className="size-5 animate-spin text-accent" />
            <p className="text-sm text-foreground">
              Uploading {progress.done}/{progress.total}…
            </p>
            <div className="h-1.5 w-40 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{
                  width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%`,
                }}
              />
            </div>
          </>
        ) : (
          <>
            <UploadCloud className="size-5 text-accent" />
            <p className="text-sm text-foreground">Drag & drop images here</p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
            >
              <ImagePlus className="size-3.5" /> Choose from device
            </button>
            <p className="text-[11px] text-muted-foreground">{MAX_FILE_LABEL}</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTR}
          multiple={multiple}
          className="hidden"
          aria-label="Upload images"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {items.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {items.map((item, index) => (
            <div
              key={`${item.reference}-${index}`}
              className={cn(
                "group relative overflow-hidden rounded-xl border bg-muted",
                item.is_primary ? "border-accent" : "border-border",
              )}
            >
              <div className="aspect-square">
                <StoredImage reference={item.reference} alt="" className="size-full object-cover" />
              </div>
              {item.is_primary && (
                <span className="absolute left-1 top-1 rounded-full bg-accent px-2 py-0.5 text-[9px] font-semibold uppercase text-accent-foreground">
                  Primary
                </span>
              )}
              <div className="flex items-center justify-between gap-0.5 bg-card/95 p-1">
                <button
                  type="button"
                  aria-label="Move image left"
                  onClick={() => move(index, -1)}
                  className="rounded p-1 text-muted-foreground hover:text-accent"
                >
                  <ArrowLeft className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Set as primary image"
                  onClick={() => makePrimary(index)}
                  className={cn(
                    "rounded p-1 hover:text-accent",
                    item.is_primary ? "text-accent" : "text-muted-foreground",
                  )}
                >
                  <Star className={cn("size-3.5", item.is_primary && "fill-current")} />
                </button>
                <button
                  type="button"
                  aria-label="Remove image"
                  onClick={() => void remove(index)}
                  className="rounded p-1 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Move image right"
                  onClick={() => move(index, 1)}
                  className="rounded p-1 text-muted-foreground hover:text-accent"
                >
                  <ArrowRight className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
