import { createMiddleware } from "hono/factory";
import { createAuth } from "../lib/auth";
import type { AppEnv } from "../types";

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const auth = createAuth(c.env);
  const data = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!data?.user || !data?.session) {
    return c.json({ error: "Sesi tidak valid atau belum login." }, 401);
  }

  c.set("user", {
    id: data.user.id,
    name: data.user.name,
    email: data.user.email,
  });
  c.set("session", {
    id: data.session.id,
    userId: data.session.userId,
    activeOrganizationId: data.session.activeOrganizationId ?? null,
  });

  await next();
});

export const requireOrg = createMiddleware<AppEnv>(async (c, next) => {
  const session = c.get("session");
  const orgId = session?.activeOrganizationId;

  if (!orgId) {
    return c.json(
      { error: "Pilih atau buat instansi (workspace) terlebih dahulu." },
      403,
    );
  }

  c.set("organizationId", orgId);
  await next();
});
