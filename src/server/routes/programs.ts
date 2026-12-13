import { Hono, type Context } from "hono";
import { and, asc, desc, eq, notInArray, sql } from "drizzle-orm";
import type { ZodError } from "zod";
import type { AppEnv } from "../types";
import { getDb } from "../db";
import { documentRequirements, programs } from "../db/schema";
import { requireAuth, requireOrg } from "../middleware/auth";
import {
  createProgramSchema,
  slugify,
  updateProgramSchema,
} from "../../shared/schemas";
import { PROGRAM_PRESETS } from "../../shared/presets";

function invalid(c: Context<AppEnv>, error: ZodError) {
  const issue = error.issues[0];
  const where = issue?.path.length ? ` (${issue.path.join(".")})` : "";
  return c.json({ error: `${issue?.message ?? "Data tidak valid"}${where}` }, 400);
}

function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "23505" || e?.cause?.code === "23505";
}

async function loadProgram(c: Context<AppEnv>, id: string) {
  const db = getDb(c.env.DATABASE_URL!);
  const [program] = await db
    .select()
    .from(programs)
    .where(and(eq(programs.id, id), eq(programs.organizationId, c.get("organizationId"))))
    .limit(1);
  if (!program) return null;

  const requirements = await db
    .select()
    .from(documentRequirements)
    .where(eq(documentRequirements.programId, program.id))
    .orderBy(asc(documentRequirements.sortOrder));

  return { ...program, requirements };
}

export const programRoutes = new Hono<AppEnv>()
  .use(requireAuth, requireOrg)

  .get("/", async (c) => {
    const db = getDb(c.env.DATABASE_URL!);
    const rows = await db
      .select({
        id: programs.id,
        title: programs.title,
        slug: programs.slug,
        status: programs.status,
        createdAt: programs.createdAt,
        // Table-qualified on purpose: Drizzle drops table names inside sql``, making `id` ambiguous.
        requirementCount: sql<number>`(select count(*) from ${documentRequirements} where ${documentRequirements}.program_id = ${programs}.id)::int`,
      })
      .from(programs)
      .where(eq(programs.organizationId, c.get("organizationId")))
      .orderBy(desc(programs.createdAt));
    return c.json({ programs: rows });
  })

  .post("/", async (c) => {
    const parsed = createProgramSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return invalid(c, parsed.error);

    const db = getDb(c.env.DATABASE_URL!);
    const preset = PROGRAM_PRESETS[parsed.data.preset];
    const programId = crypto.randomUUID();
    const withIds = <T extends object>(rules: T[]) =>
      rules.map((r) => ({ id: crypto.randomUUID(), ...r }));

    await db.batch([
      db.insert(programs).values({
        id: programId,
        organizationId: c.get("organizationId"),
        title: parsed.data.title,
        slug: `${slugify(parsed.data.title)}-${crypto.randomUUID().slice(0, 4)}`,
        status: "open",
        globalRules: withIds(preset.globalRules),
        aiConfig: preset.aiConfig,
      }),
      db.insert(documentRequirements).values(
        preset.requirements.map((r, i) => ({
          id: crypto.randomUUID(),
          programId,
          docType: r.docType,
          label: r.label,
          isRequired: r.isRequired,
          rules: withIds(r.rules),
          sortOrder: i,
        })),
      ),
    ]);

    return c.json({ program: await loadProgram(c, programId) }, 201);
  })

  .get("/:id", async (c) => {
    const program = await loadProgram(c, c.req.param("id"));
    if (!program) return c.json({ error: "Program tidak ditemukan." }, 404);
    return c.json({ program });
  })

  .patch("/:id", async (c) => {
    const parsed = updateProgramSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return invalid(c, parsed.error);

    const id = c.req.param("id");
    const existing = await loadProgram(c, id);
    if (!existing) return c.json({ error: "Program tidak ditemukan." }, 404);

    const db = getDb(c.env.DATABASE_URL!);
    // Keep requirement ids stable so uploaded documents stay linked; ignore ids from other programs.
    const ownIds = new Set(existing.requirements.map((r) => r.id));
    const rows = parsed.data.requirements.map((r, i) => ({
      id: r.id && ownIds.has(r.id) ? r.id : crypto.randomUUID(),
      programId: id,
      docType: r.docType,
      label: r.label,
      isRequired: r.isRequired,
      rules: r.rules,
      sortOrder: i,
    }));

    try {
      await db.batch([
        db
          .update(programs)
          .set({
            title: parsed.data.title,
            description: parsed.data.description,
            status: parsed.data.status,
            slug: parsed.data.slug,
            globalRules: parsed.data.globalRules,
            aiConfig: parsed.data.aiConfig,
          })
          .where(and(eq(programs.id, id), eq(programs.organizationId, c.get("organizationId")))),
        db
          .delete(documentRequirements)
          .where(
            and(
              eq(documentRequirements.programId, id),
              notInArray(documentRequirements.id, rows.map((r) => r.id)),
            ),
          ),
        db
          .insert(documentRequirements)
          .values(rows)
          .onConflictDoUpdate({
            target: documentRequirements.id,
            set: {
              docType: sql`excluded.doc_type`,
              label: sql`excluded.label`,
              isRequired: sql`excluded.is_required`,
              rules: sql`excluded.rules`,
              sortOrder: sql`excluded.sort_order`,
            },
          }),
      ]);
    } catch (err) {
      if (isUniqueViolation(err)) {
        return c.json({ error: "Slug tautan sudah dipakai program lain. Gunakan slug berbeda." }, 409);
      }
      throw err;
    }

    return c.json({ program: await loadProgram(c, id) });
  })

  .patch("/:id/status", async (c) => {
    const body = (await c.req.json().catch(() => null)) as {
      status?: string;
    } | null;
    const status = body?.status;
    if (status !== "draft" && status !== "open" && status !== "closed") {
      return c.json({ error: "Status harus draft, open, atau closed." }, 400);
    }

    const db = getDb(c.env.DATABASE_URL!);
    const [updated] = await db
      .update(programs)
      .set({ status })
      .where(
        and(
          eq(programs.id, c.req.param("id")),
          eq(programs.organizationId, c.get("organizationId")),
        ),
      )
      .returning({ id: programs.id, status: programs.status });

    if (!updated) return c.json({ error: "Program tidak ditemukan." }, 404);
    return c.json({ program: updated });
  })

  .delete("/:id", async (c) => {
    const db = getDb(c.env.DATABASE_URL!);
    const deleted = await db
      .delete(programs)
      .where(
        and(eq(programs.id, c.req.param("id")), eq(programs.organizationId, c.get("organizationId"))),
      )
      .returning({ id: programs.id });
    if (deleted.length === 0) return c.json({ error: "Program tidak ditemukan." }, 404);
    return c.json({ ok: true });
  });
