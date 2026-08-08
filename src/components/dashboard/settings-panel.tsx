import { useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import type { Settings } from "@/lib/catalogue";

const schema = z.object({
  whatsapp_number: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{8,20}$/, "Enter a valid WhatsApp number, e.g. +971 50 000 0000"),
  instagram_url: z
    .string()
    .trim()
    .refine((v) => !v || /^https?:\/\/(www\.)?instagram\.com\/.+/i.test(v), {
      message: "Instagram link must look like https://instagram.com/lepdo",
    }),
  company_email: z
    .string()
    .trim()
    .refine((v) => !v || z.string().email().safeParse(v).success, { message: "Enter a valid email" }),
  company_phone: z.string().trim(),
  footer_tagline: z.string().trim(),
});

export function SettingsPanel({
  initial,
  onSaved,
}: {
  initial: Settings;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    whatsapp_number: initial.whatsapp_number ?? "",
    instagram_url: initial.instagram_url ?? "",
    company_email: initial.company_email ?? "",
    company_phone: initial.company_phone ?? "",
    footer_tagline: initial.footer_tagline ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0]);
        if (!next[key]) next[key] = issue.message;
      });
      setErrors(next);
      toast.error("Please fix the highlighted fields");
      return;
    }
    setErrors({});
    setSaving(true);
    const { error } = await supabase
      .from("website_settings")
      .update(parsed.data)
      .eq("id", initial.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else {
      onSaved();
      toast.success("Settings saved");
    }
  }

  const fields: { key: keyof typeof form; label: string; placeholder: string }[] = [
    { key: "whatsapp_number", label: "WhatsApp number", placeholder: "+971 50 000 0000" },
    { key: "instagram_url", label: "Instagram profile URL", placeholder: "https://instagram.com/lepdo" },
    { key: "company_email", label: "Company email", placeholder: "hello@lepdo.com" },
    { key: "company_phone", label: "Company phone", placeholder: "+971 50 000 0000" },
    { key: "footer_tagline", label: "Footer tagline", placeholder: "Luxury That Feels Personal." },
  ];

  return (
    <form onSubmit={save} className="max-w-2xl space-y-4 rounded-2xl border border-border bg-card p-6">
      <h2 className="font-display text-2xl text-foreground">Website settings</h2>
      {fields.map((field) => (
        <div key={field.key}>
          <label className="text-sm text-foreground" htmlFor={field.key}>
            {field.label}
          </label>
          <Input
            id={field.key}
            placeholder={field.placeholder}
            value={form[field.key]}
            onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
            className="mt-1.5"
          />
          {errors[field.key] && (
            <p className="mt-1 text-xs text-destructive">{errors[field.key]}</p>
          )}
        </div>
      ))}
      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
      >
        <Save className="size-4" /> {saving ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
