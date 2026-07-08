import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

type AdminSession = { unlocked?: boolean };

function sessionConfig() {
  return {
    password: process.env.SESSION_SECRET!,
    name: "admin-gate",
    maxAge: 60 * 60 * 24 * 7,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

function safeEqualStr(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

async function requireAdmin() {
  const session = await useSession<AdminSession>(sessionConfig());
  if (!session.data.unlocked) throw new Error("UNAUTHORIZED");
  return session;
}

export const adminStatus = createServerFn({ method: "GET" }).handler(async () => {
  const session = await useSession<AdminSession>(sessionConfig());
  return { unlocked: Boolean(session.data.unlocked) };
});

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: cfg, error } = await supabaseAdmin
      .from("admin_config")
      .select("password_hash")
      .eq("id", 1)
      .maybeSingle();
    if (error || !cfg) return { ok: false as const };
    const hash = sha256Hex(data.password);
    if (!safeEqualStr(hash, cfg.password_hash)) return { ok: false as const };
    const session = await useSession<AdminSession>(sessionConfig());
    await session.update({ unlocked: true });
    return { ok: true as const };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const session = await useSession<AdminSession>(sessionConfig());
  await session.clear();
  return { ok: true as const };
});

export const adminChangePassword = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(6, "Минимум 6 символов"),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: cfg } = await supabaseAdmin
      .from("admin_config")
      .select("password_hash")
      .eq("id", 1)
      .maybeSingle();
    if (!cfg) return { ok: false as const, error: "Конфиг не найден" };
    if (!safeEqualStr(sha256Hex(data.currentPassword), cfg.password_hash))
      return { ok: false as const, error: "Неверный текущий пароль" };
    const { error } = await supabaseAdmin
      .from("admin_config")
      .update({ password_hash: sha256Hex(data.newPassword), updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  });

const productSchema = z.object({
  name: z.string().min(1),
  price: z.number().nonnegative(),
  size: z.string().nullable().optional(),
  category: z.string().min(1),
  image_url: z.string().nullable().optional(),
});

export const upsertProduct = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid().nullable().optional(),
        product: productSchema,
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.id) {
      const { error } = await supabaseAdmin
        .from("products")
        .update(data.product)
        .eq("id", data.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin.from("products").insert(data.product);
      if (error) throw new Error(error.message);
    }
    return { ok: true as const };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("products").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const bulkImportProducts = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        rows: z
          .array(
            z.object({
              name: z.string().min(1),
              price: z.number().nonnegative(),
              size: z.string().nullable().optional(),
              category: z.string().min(1),
              image_url: z.string().nullable().optional(),
            }),
          )
          .min(1),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error, count } = await supabaseAdmin
      .from("products")
      .insert(data.rows, { count: "exact" });
    if (error) throw new Error(error.message);
    return { ok: true as const, inserted: count ?? data.rows.length };
  });
