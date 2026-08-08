import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "node:crypto";

function matches(input: string, expected: string) {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

/**
 * Validates the founder access code entirely on the server, then returns a
 * real Supabase session for the founder account. The code and the account
 * password never exist in client code.
 */
export const founderLogin = createServerFn({ method: "POST" })
  .inputValidator((data: { passcode: string }) => ({ passcode: String(data.passcode ?? "") }))
  .handler(async ({ data }) => {
    const expected = process.env["FOUNDER_ACCESS_CODE"];
    const email = process.env["FOUNDER_EMAIL"] ?? "founder@lepdo.com";
    const password = process.env["FOUNDER_ACCOUNT_PASSWORD"];
    if (!expected || !password) {
      return { ok: false as const, reason: "not_configured" as const };
    }
    if (!data.passcode || !matches(data.passcode, expected)) {
      return { ok: false as const, reason: "invalid" as const };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Ensure the founder account exists and is confirmed.
    const { data: list } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    let user = list?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase()) ?? null;
    if (!user) {
      const created = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: "LEPDO Founder" },
      });
      if (created.error) return { ok: false as const, reason: "not_configured" as const };
      user = created.data.user;
    } else {
      await supabaseAdmin.auth.admin.updateUserById(user.id, { password, email_confirm: true });
    }
    if (!user) return { ok: false as const, reason: "not_configured" as const };

    await supabaseAdmin
      .from("admins")
      .upsert(
        { user_id: user.id, email, full_name: "LEPDO Founder", role: "founder" },
        { onConflict: "user_id" },
      );

    const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_ANON_KEY"]!;
    const authClient = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });

    const signIn = await authClient.auth.signInWithPassword({ email, password });
    if (signIn.error || !signIn.data.session) {
      return { ok: false as const, reason: "not_configured" as const };
    }

    return {
      ok: true as const,
      access_token: signIn.data.session.access_token,
      refresh_token: signIn.data.session.refresh_token,
    };
  });
