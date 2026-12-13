import { Hono } from "hono";
import { sql } from "drizzle-orm";
import type { AppEnv } from "./types";
import { getDb } from "./db";
import { createStorageService } from "./lib/storage";
import { createAuth } from "./lib/auth";
import { requireAuth, requireOrg } from "./middleware/auth";
import { programRoutes } from "./routes/programs";
import { applicantRoutes } from "./routes/applicants";
import { publicRoutes } from "./routes/public";

const app = new Hono<AppEnv>().basePath("/api");

app.on(["POST", "GET"], "/auth/*", (c) => {
  const auth = createAuth(c.env);
  return auth.handler(c.req.raw);
});

app.get("/health", async (c) => {
  const dbConfigured = Boolean(c.env?.DATABASE_URL);
  const storage = createStorageService(c.env ?? {});
  const geminiConfigured = Boolean(c.env?.GEMINI_API_KEY);
  const authConfigured = Boolean(c.env?.BETTER_AUTH_SECRET);

  let dbConnected = false;
  let dbError: string | null = null;

  if (c.env?.DATABASE_URL) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      await db.execute(sql`select 1`);
      dbConnected = true;
    } catch (err) {
      dbError = err instanceof Error ? err.message : "Database connection failed";
    }
  }

  return c.json({
    ok: true,
    service: "verifdok-ai",
    timestamp: new Date().toISOString(),
    checks: {
      database: {
        configured: dbConfigured,
        connected: dbConnected,
        error: dbError,
      },
      storage: {
        configured: Boolean(storage),
        provider: "supabase",
        bucket: c.env?.SUPABASE_STORAGE_BUCKET || "documents",
      },
      gemini: {
        configured: geminiConfigured,
      },
      auth: {
        configured: authConfigured,
      },
    },
  });
});

app.get("/me", requireAuth, requireOrg, (c) => {
  return c.json({
    user: c.get("user"),
    organizationId: c.get("organizationId"),
  });
});

app.route("/programs", programRoutes);
app.route("/public", publicRoutes);
app.route("/", applicantRoutes);

app.onError((err, c) => {
  console.error(JSON.stringify({ level: "error", path: c.req.path, message: err.message }));
  return c.json({ error: "Terjadi kesalahan di server. Coba lagi." }, 500);
});

export type AppType = typeof app;
export default app;
