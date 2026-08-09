import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";

import logoAsset from "@/assets/lepdo-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { founderLogin } from "@/lib/founder.functions";

export const Route = createFileRoute("/founder/login")({
  head: () => ({
    meta: [
      { title: "Founder Access | LEPDO" },
      { name: "description", content: "Private LEPDO founder dashboard access." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Founder Access | LEPDO" },
      { property: "og:description", content: "Private LEPDO founder dashboard access." },
    ],
  }),
  component: FounderLogin,
});

function FounderLogin() {
  const login = useServerFn(founderLogin);
  const navigate = useNavigate();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await login({ data: { passcode } });
      if (!result.ok) {
        setPasscode("");
        setError(
          result.reason === "not_configured"
            ? result.missing.length
              ? `Server is missing: ${result.missing.join(", ")}. Add these environment variables to your deployment.`
              : "Founder account sign-in is unavailable on this deployment. Check the founder email and account password."
            : "Incorrect passcode.",
        );
        return;
      }
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: result.access_token,
        refresh_token: result.refresh_token,
      });
      if (sessionError) throw sessionError;
      await navigate({ to: "/founder/dashboard" });
    } catch (loginError) {
      console.error("Founder sign-in failed", loginError);
      setError("Could not sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-primary px-6">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm rounded-3xl bg-background p-8 text-center shadow-lift"
      >
        <img src={logoAsset.url} alt="LEPDO" width={160} height={78} className="mx-auto h-10 w-auto" />
        <h1 className="mt-6 font-display text-3xl text-foreground">Founder access</h1>
        <p className="mt-2 text-sm text-muted-foreground">Enter your private passcode to continue.</p>

        <div className="relative mt-7">
          <KeyRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Passcode"
            className="h-12 w-full rounded-full border border-input bg-background pl-11 pr-4 text-center tracking-[0.4em] text-foreground outline-none focus:border-accent"
          />
        </div>
        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

        <button
          type="submit"
          disabled={busy || !passcode}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {busy && <Loader2 className="size-4 animate-spin" />} Unlock dashboard
        </button>
      </form>
    </div>
  );
}
