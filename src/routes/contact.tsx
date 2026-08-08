import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchSettings } from "@/lib/catalogue";
import { sendEnquiry } from "@/lib/whatsapp";
import { CTA_IMAGE } from "@/lib/images";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z.string().trim().min(6, "Please enter a valid phone number").max(24),
  message: z.string().trim().min(5, "Tell us what you're looking for").max(800),
});

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact & Enquiry | LEPDO" },
      {
        name: "description",
        content:
          "Contact LEPDO for bespoke jewellery, pricing and appointments. Send an enquiry and we reply on WhatsApp.",
      },
      { property: "og:title", content: "Contact & Enquiry | LEPDO" },
      { property: "og:description", content: "Send LEPDO an enquiry and we'll reply on WhatsApp." },
      { property: "og:image", content: CTA_IMAGE },
      { name: "twitter:image", content: CTA_IMAGE },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });
  const [values, setValues] = useState({ name: "", phone: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        next[String(issue.path[0])] = issue.message;
      });
      setErrors(next);
      return;
    }
    setErrors({});
    setSending(true);
    await sendEnquiry(settings?.whatsapp_number ?? "", {
      products: [],
      customerName: parsed.data.name,
      customerPhone: parsed.data.phone,
      customerMessage: parsed.data.message,
      sourceUrl: typeof window !== "undefined" ? window.location.href : "/contact",
    });
    setSending(false);
    setValues({ name: "", phone: "", message: "" });
    toast.success("Enquiry sent — we'll reply on WhatsApp.");
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-12">
      <header className="text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-accent">Enquiry</p>
        <h1 className="mt-3 font-display text-4xl text-foreground sm:text-5xl">Let's talk jewellery</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
          Ask about a piece, request a bespoke design, or book a private viewing. We usually reply
          within a few hours.
        </p>
      </header>

      <div className="mt-12 grid gap-10 md:grid-cols-2">
        <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-soft">
          <div>
            <label htmlFor="name" className="text-sm font-medium text-foreground">Your name</label>
            <Input
              id="name"
              value={values.name}
              maxLength={80}
              onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
              className="mt-1.5 h-11"
            />
            {errors["name"] && <p className="mt-1 text-xs text-destructive">{errors["name"]}</p>}
          </div>
          <div>
            <label htmlFor="phone" className="text-sm font-medium text-foreground">Phone / WhatsApp</label>
            <Input
              id="phone"
              value={values.phone}
              maxLength={24}
              onChange={(e) => setValues((v) => ({ ...v, phone: e.target.value }))}
              className="mt-1.5 h-11"
            />
            {errors["phone"] && <p className="mt-1 text-xs text-destructive">{errors["phone"]}</p>}
          </div>
          <div>
            <label htmlFor="message" className="text-sm font-medium text-foreground">Message</label>
            <Textarea
              id="message"
              value={values.message}
              maxLength={800}
              rows={5}
              onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))}
              className="mt-1.5"
            />
            {errors["message"] && <p className="mt-1 text-xs text-destructive">{errors["message"]}</p>}
          </div>
          <button
            type="submit"
            disabled={sending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-success px-7 py-3.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            <MessageCircle className="size-4" /> {sending ? "Sending…" : "Send via WhatsApp"}
          </button>
        </form>

        <div className="space-y-6">
          <img src={CTA_IMAGE} alt="LEPDO jewellery" loading="lazy" className="h-56 w-full rounded-3xl object-cover" />
          <div className="space-y-4 rounded-3xl border border-border bg-card p-6">
            {settings?.company_phone && (
              <p className="flex items-center gap-3 text-sm text-foreground">
                <Phone className="size-4 text-accent" /> {settings.company_phone}
              </p>
            )}
            {settings?.company_email && (
              <p className="flex items-center gap-3 text-sm text-foreground">
                <Mail className="size-4 text-accent" /> {settings.company_email}
              </p>
            )}
            {settings?.company_address && (
              <p className="flex items-start gap-3 text-sm text-foreground">
                <MapPin className="mt-0.5 size-4 text-accent" /> {settings.company_address}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
