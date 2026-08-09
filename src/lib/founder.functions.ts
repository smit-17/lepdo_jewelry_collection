import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Validates the founder access code entirely on the server, then returns a
 * real backend session for the existing founder account. The code and account
 * password never exist in client code.
 */
export const founderLogin = createServerFn({ method: "POST" })
  .inputValidator((data: { passcode: string }) => ({ passcode: String(data.passcode ?? "") }))
  .handler(async ({ data }) => {
    const expected = process.env["FOUNDER_ACCESS_CODE"];
    const email = process.env["FOUNDER_EMAIL"] ?? "founder@lepdo.com";
    const password = process.env["FOUNDER_ACCOUNT_PASSWORD"];
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_ANON_KEY"];
    const missing = [
      ...(!expected ? ["FOUNDER_ACCESS_CODE"] : []),
      ...(!password ? ["FOUNDER_ACCOUNT_PASSWORD"] : []),
      ...(!url ? ["SUPABASE_URL"] : []),
      ...(!key ? ["SUPABASE_PUBLISHABLE_KEY"] : []),
    ];
    if (missing.length || !expected || !password || !url || !key) {
      console.error("[founderLogin] missing env:", missing.join(", "));
      return { ok: false as const, reason: "not_configured" as const, missing };
    }
    const suppliedHash = createHash("sha256").update(data.passcode, "utf8").digest();
    const expectedHash = createHash("sha256").update(expected, "utf8").digest();
    if (!data.passcode || !timingSafeEqual(suppliedHash, expectedHash)) {
      return { ok: false as const, reason: "invalid" as const, missing: [] as string[] };
    }

    const authClient = createClient(url, key, {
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
      console.error("[founderLogin] signIn failed:", signIn.error?.message);
      return { ok: false as const, reason: "not_configured" as const, missing: [] as string[] };
    }

    return {
      ok: true as const,
      access_token: signIn.data.session.access_token,
      refresh_token: signIn.data.session.refresh_token,
    };
  });
