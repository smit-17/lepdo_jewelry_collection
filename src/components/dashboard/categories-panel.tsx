import { useState } from "react";
import { toast } from "sonner";
import { Pencil, PlusCircle, Save, Trash2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { ImageUploader, type ImageItem } from "@/components/image-uploader";
import { StoredImage } from "@/components/stored-image";
import { slugify, type Category, type Product } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

const emptyCategory = {
  name: "",
  gender: "women",
  parent_id: "",
  display_order: "1",
  is_active: true,
};

type Draft = typeof emptyCategory;

export function CategoriesPanel({
  categories,
  products,
  onChanged,
}: {
  categories: Category[];
  products: Product[];
  onChanged: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(emptyCategory);
  const [image, setImage] = useState<ImageItem[]>([]);
  const [folder, setFolder] = useState<string>(() => crypto.randomUUID());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Category | null>(null);

  const parents = categories.filter((c) => !c.parent_id && c.gender === draft.gender);

  function reset() {
    setEditingId(null);
    setDraft(emptyCategory);
    setImage([]);
    setFolder(crypto.randomUUID());
  }

  function edit(category: Category) {
    setEditingId(category.id);
    setFolder(category.id);
    setDraft({
      name: category.name,
      gender: category.gender,
      parent_id: category.parent_id ?? "",
      display_order: String(category.display_order),
      is_active: category.is_active,
    });
    setImage(category.image_url ? [{ reference: category.image_url, is_primary: true }] : []);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.name.trim()) {
      toast.error("Category name is required");
      return;
    }
    setSaving(true);
    const reference = image[0]?.reference ?? null;
    const payload = {
      name: draft.name.trim(),
      slug: slugify(draft.name),
      gender: draft.gender,
      parent_id: draft.parent_id || null,
      image_url: reference,
      storage_path: reference && !reference.startsWith("http") ? reference : null,
      display_order: Number(draft.display_order) || 1,
      is_active: draft.is_active,
    };
    const { error } = editingId
      ? await supabase.from("categories").update(payload).eq("id", editingId)
      : await supabase.from("categories").insert(payload);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    reset();
    onChanged();
    toast.success(editingId ? "Category updated" : "Category added");
  }

  async function remove(category: Category) {
    const inUse = products.some(
      (p) => p.category_id === category.id || p.subcategory_id === category.id,
    );
    const hasChildren = categories.some((c) => c.parent_id === category.id);
    setConfirmDelete(null);
    if (inUse) {
      toast.error("This category still contains products. Reassign those products first.");
      return;
    }
    if (hasChildren) {
      toast.error("Delete or move the subcategories first.");
      return;
    }
    const { error } = await supabase.from("categories").delete().eq("id", category.id);
    if (error) toast.error(error.message);
    else {
      if (editingId === category.id) reset();
      onChanged();
      toast.success("Category deleted");
    }
  }

  const mains = categories.filter((c) => !c.parent_id);

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <form onSubmit={save} className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 font-display text-2xl text-foreground">
          <PlusCircle className="size-5 text-accent" />
          {editingId ? "Edit category" : "New category"}
        </h2>
        <Input
          placeholder="Category name"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            aria-label="Gender"
            value={draft.gender}
            onChange={(e) => setDraft({ ...draft, gender: e.target.value, parent_id: "" })}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="women">Women</option>
            <option value="men">Men</option>
          </select>
          <select
            aria-label="Parent category"
            value={draft.parent_id}
            onChange={(e) => setDraft({ ...draft, parent_id: e.target.value })}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">Main category</option>
            {parents.map((c) => (
              <option key={c.id} value={c.id}>
                Under {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 items-center gap-3">
          <Input
            type="number"
            min={1}
            placeholder="Display order"
            value={draft.display_order}
            onChange={(e) => setDraft({ ...draft, display_order: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={draft.is_active}
              onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
            />
            Active
          </label>
        </div>

        <ImageUploader
          bucket="category-images"
          folder={folder}
          items={image}
          onChange={setImage}
          multiple={false}
          label="Category image"
        />

        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            <Save className="size-4" /> {saving ? "Saving…" : editingId ? "Update" : "Add category"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="rounded-full border border-border px-5 py-2.5 text-sm"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="space-y-4">
        {mains.map((main) => (
          <div key={main.id} className="rounded-2xl border border-border bg-card p-3">
            <Row category={main} onEdit={edit} onDelete={setConfirmDelete} />
            <div className="mt-2 space-y-2 border-t border-border pt-2 pl-2">
              {categories
                .filter((c) => c.parent_id === main.id)
                .map((sub) => (
                  <Row key={sub.id} category={sub} onEdit={edit} onDelete={setConfirmDelete} small />
                ))}
            </div>
          </div>
        ))}
        {mains.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
            No categories yet.
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-card p-6">
            <h3 className="font-display text-xl text-foreground">Delete category?</h3>
            <p className="mt-2 text-sm text-muted-foreground">“{confirmDelete.name}” will be removed.</p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => void remove(confirmDelete)}
                className="flex-1 rounded-full bg-destructive px-4 py-2.5 text-sm font-medium text-primary-foreground"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="flex-1 rounded-full border border-border px-4 py-2.5 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({
  category,
  onEdit,
  onDelete,
  small,
}: {
  category: Category;
  onEdit: (c: Category) => void;
  onDelete: (c: Category) => void;
  small?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className={cn("shrink-0 overflow-hidden rounded-lg bg-muted", small ? "size-9" : "size-14")}>
        <StoredImage reference={category.image_url} alt={category.name} className="size-full object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-foreground", small ? "text-sm" : "font-display text-lg")}>
          {category.name}
        </p>
        <p className="text-xs text-muted-foreground">
          {category.gender} · order {category.display_order} ·{" "}
          {category.is_active ? "Active" : "Inactive"}
        </p>
      </div>
      <button
        type="button"
        aria-label={`Edit ${category.name}`}
        onClick={() => onEdit(category)}
        className="inline-flex size-9 items-center justify-center rounded-full border border-border hover:border-accent"
      >
        <Pencil className="size-4" />
      </button>
      <button
        type="button"
        aria-label={`Delete ${category.name}`}
        onClick={() => onDelete(category)}
        className="inline-flex size-9 items-center justify-center rounded-full border border-border text-destructive hover:border-destructive"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}
