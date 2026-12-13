import { Hono, type Context } from "hono";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import type { AppEnv } from "../types";
import { getDb } from "../db";
import {
  applicantDocuments,
  applicants,
  auditLogs,
  documentRequirements,
  programs,
  usageQuotas,
  verificationResults,
} from "../db/schema";
import { requireAuth, requireOrg } from "../middleware/auth";
import { createStorageService } from "../lib/storage";
import {
  GeminiRateLimitError,
  verifyApplicantWithGemini,
} from "../lib/gemini";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  createApplicantSchema,
  reviewApplicantSchema,
} from "../../shared/schemas";

function sanitizeFileName(name: string): string {
  return (
    name
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "dokumen"
  );
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

async function getVerifiedProgram(c: Context<AppEnv>, programId: string) {
  const db = getDb(c.env.DATABASE_URL!);
  const [program] = await db
    .select()
    .from(programs)
    .where(
      and(
        eq(programs.id, programId),
        eq(programs.organizationId, c.get("organizationId")),
      ),
    )
    .limit(1);
  return program ?? null;
}

export const applicantRoutes = new Hono<AppEnv>()
  .use(requireAuth, requireOrg)

  .get("/programs/:programId/applicants", async (c) => {
    const program = await getVerifiedProgram(c, c.req.param("programId"));
    if (!program) return c.json({ error: "Program tidak ditemukan." }, 404);

    const db = getDb(c.env.DATABASE_URL!);
    const statusFilter = c.req.query("status")?.trim();
    const q = c.req.query("q")?.trim();
    const orgId = c.get("organizationId");

    const conditions = [
      eq(applicants.organizationId, orgId),
      eq(applicants.programId, program.id),
    ];

    if (statusFilter && statusFilter !== "ALL") {
      conditions.push(eq(applicants.finalStatus, statusFilter));
    }

    if (q) {
      const pattern = `%${q}%`;
      const searchCond = or(
        ilike(applicants.fullName, pattern),
        ilike(applicants.registrationNumber, pattern),
      );
      if (searchCond) conditions.push(searchCond);
    }

    const [rows, requirements, allCounts] = await Promise.all([
      db
        .select({
          id: applicants.id,
          registrationNumber: applicants.registrationNumber,
          fullName: applicants.fullName,
          email: applicants.email,
          source: applicants.source,
          aiStatus: applicants.aiStatus,
          aiConfidence: applicants.aiConfidence,
          finalStatus: applicants.finalStatus,
          createdAt: applicants.createdAt,
          documentCount: sql<number>`(select count(*) from ${applicantDocuments} where ${applicantDocuments}.applicant_id = ${applicants}.id)::int`,
        })
        .from(applicants)
        .where(and(...conditions))
        .orderBy(desc(applicants.createdAt)),
      db
        .select()
        .from(documentRequirements)
        .where(eq(documentRequirements.programId, program.id))
        .orderBy(asc(documentRequirements.sortOrder)),
      db
        .select({
          finalStatus: applicants.finalStatus,
          count: sql<number>`count(*)::int`,
        })
        .from(applicants)
        .where(
          and(
            eq(applicants.organizationId, orgId),
            eq(applicants.programId, program.id),
          ),
        )
        .groupBy(applicants.finalStatus),
    ]);

    const counts: Record<string, number> = {
      ALL: 0,
      PENDING: 0,
      NEEDS_REVIEW: 0,
      MS: 0,
      TMS: 0,
    };
    for (const row of allCounts) {
      counts[row.finalStatus] = row.count;
      counts.ALL += row.count;
    }

    return c.json({
      program: {
        id: program.id,
        title: program.title,
        slug: program.slug,
        status: program.status,
      },
      requirements,
      counts,
      applicants: rows,
    });
  })

  .post("/programs/:programId/applicants", async (c) => {
    const program = await getVerifiedProgram(c, c.req.param("programId"));
    if (!program) return c.json({ error: "Program tidak ditemukan." }, 404);

    const body = await c.req.json().catch(() => null);
    const parsed = createApplicantSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message ?? "Data pendaftar tidak valid." },
        400,
      );
    }

    const db = getDb(c.env.DATABASE_URL!);
    const id = crypto.randomUUID();
    const [created] = await db
      .insert(applicants)
      .values({
        id,
        organizationId: c.get("organizationId"),
        programId: program.id,
        registrationNumber: parsed.data.registrationNumber,
        fullName: parsed.data.fullName,
        email: parsed.data.email || null,
        source: "admin",
      })
      .returning();

    return c.json({ applicant: created }, 201);
  })

  .get("/applicants/:id", async (c) => {
    const db = getDb(c.env.DATABASE_URL!);
    const orgId = c.get("organizationId");
    const applicantId = c.req.param("id");

    const [applicant] = await db
      .select()
      .from(applicants)
      .where(
        and(eq(applicants.id, applicantId), eq(applicants.organizationId, orgId)),
      )
      .limit(1);

    if (!applicant) return c.json({ error: "Pendaftar tidak ditemukan." }, 404);

    const [docs, [latestResult], logs] = await Promise.all([
      db
        .select()
        .from(applicantDocuments)
        .where(
          and(
            eq(applicantDocuments.applicantId, applicant.id),
            eq(applicantDocuments.organizationId, orgId),
          ),
        )
        .orderBy(asc(applicantDocuments.createdAt)),
      db
        .select()
        .from(verificationResults)
        .where(
          and(
            eq(verificationResults.applicantId, applicant.id),
            eq(verificationResults.organizationId, orgId),
          ),
        )
        .orderBy(desc(verificationResults.createdAt))
        .limit(1),
      db
        .select()
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.applicantId, applicant.id),
            eq(auditLogs.organizationId, orgId),
          ),
        )
        .orderBy(desc(auditLogs.createdAt)),
    ]);

    const storage = createStorageService(c.env);
    const documentsWithUrl = await Promise.all(
      docs.map(async (doc) => {
        let previewUrl: string | null = null;
        if (storage && doc.storageProvider === "supabase") {
          try {
            previewUrl = await storage.getSignedUrl(doc.storageKey, 900);
          } catch {
            previewUrl = null;
          }
        }
        return { ...doc, previewUrl };
      }),
    );

    return c.json({
      applicant,
      documents: documentsWithUrl,
      verification: latestResult ?? null,
      auditLogs: logs,
    });
  })

  .post("/applicants/:id/documents", async (c) => {
    const storage = createStorageService(c.env);
    if (!storage) {
      return c.json(
        { error: "Storage belum dikonfigurasi. Periksa SUPABASE_URL dan key." },
        503,
      );
    }

    const db = getDb(c.env.DATABASE_URL!);
    const orgId = c.get("organizationId");
    const applicantId = c.req.param("id");

    const [applicant] = await db
      .select()
      .from(applicants)
      .where(
        and(eq(applicants.id, applicantId), eq(applicants.organizationId, orgId)),
      )
      .limit(1);

    if (!applicant) return c.json({ error: "Pendaftar tidak ditemukan." }, 404);

    const formData = await c.req.formData().catch(() => null);
    if (!formData) {
      return c.json({ error: "Format unggahan harus multipart/form-data." }, 400);
    }

    const file = formData.get("file");
    const requirementId = formData.get("requirementId");

    if (!(file instanceof File)) {
      return c.json({ error: "Berkas wajib disertakan." }, 400);
    }
    if (typeof requirementId !== "string" || !requirementId) {
      return c.json({ error: "Slot dokumen (requirementId) wajib dipilih." }, 400);
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return c.json(
        { error: "Ukuran berkas maksimal 2 MB." },
        400,
      );
    }

    if (
      !ALLOWED_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_MIME_TYPES)[number],
      )
    ) {
      return c.json(
        { error: "Format berkas harus PDF, JPG, PNG, atau WebP." },
        400,
      );
    }

    const [reqRow] = await db
      .select()
      .from(documentRequirements)
      .where(
        and(
          eq(documentRequirements.id, requirementId),
          eq(documentRequirements.programId, applicant.programId),
        ),
      )
      .limit(1);

    if (!reqRow) {
      return c.json({ error: "Slot dokumen tidak valid untuk program ini." }, 400);
    }

    // Hard-cap total storage usage across the platform to protect free tier
    const maxStorageMb = Number(c.env.MAX_STORAGE_TOTAL_MB || "800");
    const [{ totalBytes }] = await db
      .select({
        totalBytes: sql<number>`coalesce(sum(${applicantDocuments.fileSizeBytes}), 0)::bigint`,
      })
      .from(applicantDocuments);

    if (Number(totalBytes) + file.size > maxStorageMb * 1024 * 1024) {
      return c.json(
        { error: "Kuota penyimpanan demo penuh. Hapus berkas lama terlebih dahulu." },
        503,
      );
    }

    const key = `${orgId}/${applicant.programId}/${applicant.id}/${crypto.randomUUID()}-${sanitizeFileName(file.name)}`;
    const bytes = await file.arrayBuffer();
    await storage.upload({
      key,
      body: bytes,
      contentType: file.type,
    });

    // Replace existing document for the same slot if re-uploaded
    const existingSlotDocs = await db
      .select()
      .from(applicantDocuments)
      .where(
        and(
          eq(applicantDocuments.applicantId, applicant.id),
          eq(applicantDocuments.organizationId, orgId),
          eq(applicantDocuments.requirementId, reqRow.id),
        ),
      );

    if (existingSlotDocs.length > 0) {
      await storage
        .remove(existingSlotDocs.map((d) => d.storageKey))
        .catch(() => undefined);
      await db
        .delete(applicantDocuments)
        .where(
          and(
            eq(applicantDocuments.applicantId, applicant.id),
            eq(applicantDocuments.organizationId, orgId),
            eq(applicantDocuments.requirementId, reqRow.id),
          ),
        );
    }

    const [savedDoc] = await db
      .insert(applicantDocuments)
      .values({
        id: crypto.randomUUID(),
        organizationId: orgId,
        applicantId: applicant.id,
        requirementId: reqRow.id,
        docType: reqRow.docType,
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        storageProvider: "supabase",
        storageKey: key,
      })
      .returning();

    return c.json({ document: savedDoc }, 201);
  })

  .post("/applicants/:id/verify", async (c) => {
    if (!c.env.GEMINI_API_KEY) {
      return c.json(
        { error: "GEMINI_API_KEY belum dikonfigurasi di server." },
        503,
      );
    }
    const storage = createStorageService(c.env);
    if (!storage) {
      return c.json(
        { error: "Storage belum dikonfigurasi untuk membaca dokumen." },
        503,
      );
    }

    const db = getDb(c.env.DATABASE_URL!);
    const orgId = c.get("organizationId");
    const applicantId = c.req.param("id");

    const [applicant] = await db
      .select()
      .from(applicants)
      .where(
        and(eq(applicants.id, applicantId), eq(applicants.organizationId, orgId)),
      )
      .limit(1);

    if (!applicant) return c.json({ error: "Pendaftar tidak ditemukan." }, 404);

    // Daily AI quota check per organization
    const maxDaily = Number(c.env.MAX_DAILY_AI_VERIFICATIONS || "20");
    const dateKey = todayKey();
    const quotaId = `${orgId}:${dateKey}`;
    const [quotaRow] = await db
      .select()
      .from(usageQuotas)
      .where(eq(usageQuotas.id, quotaId))
      .limit(1);

    if (quotaRow && quotaRow.aiCallsCount >= maxDaily) {
      return c.json(
        {
          error: `Batas harian verifikasi AI (${maxDaily}/hari) untuk instansi ini sudah tercapai.`,
        },
        429,
      );
    }

    const [program] = await db
      .select()
      .from(programs)
      .where(
        and(
          eq(programs.id, applicant.programId),
          eq(programs.organizationId, orgId),
        ),
      )
      .limit(1);

    if (!program) return c.json({ error: "Program tidak ditemukan." }, 404);

    const [requirements, uploadedDocs] = await Promise.all([
      db
        .select()
        .from(documentRequirements)
        .where(eq(documentRequirements.programId, program.id))
        .orderBy(asc(documentRequirements.sortOrder)),
      db
        .select()
        .from(applicantDocuments)
        .where(
          and(
            eq(applicantDocuments.applicantId, applicant.id),
            eq(applicantDocuments.organizationId, orgId),
          ),
        ),
    ]);

    if (uploadedDocs.length === 0) {
      return c.json(
        { error: "Unggah minimal satu dokumen sebelum menjalankan verifikasi AI." },
        400,
      );
    }

    const previousStatus = applicant.finalStatus;
    await db
      .update(applicants)
      .set({ aiStatus: "PROCESSING" })
      .where(
        and(eq(applicants.id, applicant.id), eq(applicants.organizationId, orgId)),
      );

    try {
      const docInputs = await Promise.all(
        requirements.map(async (reqRow) => {
          const match = uploadedDocs.find(
            (d) => d.requirementId === reqRow.id || d.docType === reqRow.docType,
          );
          if (!match) {
            return {
              docType: reqRow.docType,
              label: reqRow.label,
              isRequired: reqRow.isRequired,
              rules: reqRow.rules,
            };
          }
          const downloaded = await storage.downloadBytes(match.storageKey);
          return {
            docType: reqRow.docType,
            label: reqRow.label,
            isRequired: reqRow.isRequired,
            rules: reqRow.rules,
            fileName: match.fileName,
            mimeType: match.mimeType,
            bytes: downloaded.data,
          };
        }),
      );

      const { result, guardedStatus, processingMs } =
        await verifyApplicantWithGemini({
          apiKey: c.env.GEMINI_API_KEY,
          applicantName: applicant.fullName,
          registrationNumber: applicant.registrationNumber,
          programTitle: program.title,
          documents: docInputs,
          globalRules: program.globalRules,
          aiConfig: program.aiConfig,
        });

      const resultId = crypto.randomUUID();
      await db.batch([
        db.insert(verificationResults).values({
          id: resultId,
          organizationId: orgId,
          applicantId: applicant.id,
          modelName: "gemini-3.5-flash-lite",
          aiStatus: guardedStatus,
          confidenceScore: result.confidence_score,
          summary: result.summary,
          extractedData: result.extracted_data,
          ruleEvaluations: result.rule_evaluations,
          crossDocumentChecks: result.cross_document_checks,
          qualityWarnings: result.quality_warnings,
          processingMs,
        }),
        db
          .update(applicants)
          .set({
            aiStatus: guardedStatus,
            aiConfidence: result.confidence_score,
            finalStatus: guardedStatus,
          })
          .where(
            and(
              eq(applicants.id, applicant.id),
              eq(applicants.organizationId, orgId),
            ),
          ),
        db.insert(auditLogs).values({
          id: crypto.randomUUID(),
          organizationId: orgId,
          applicantId: applicant.id,
          actorUserId: c.get("user").id,
          action: "AI_VERIFIED",
          previousStatus,
          newStatus: guardedStatus,
          note: `Gemini 2.5 Flash (${result.confidence_score}%, ${processingMs} ms): ${result.summary}`,
        }),
        db
          .insert(usageQuotas)
          .values({
            id: quotaId,
            organizationId: orgId,
            dateKey,
            aiCallsCount: 1,
            uploadsCount: uploadedDocs.length,
          })
          .onConflictDoUpdate({
            target: usageQuotas.id,
            set: {
              aiCallsCount: sql`${usageQuotas.aiCallsCount} + 1`,
            },
          }),
      ]);

      return c.json({
        verification: {
          id: resultId,
          aiStatus: guardedStatus,
          confidenceScore: result.confidence_score,
          summary: result.summary,
          extractedData: result.extracted_data,
          ruleEvaluations: result.rule_evaluations,
          crossDocumentChecks: result.cross_document_checks,
          qualityWarnings: result.quality_warnings,
          processingMs,
        },
      });
    } catch (err) {
      await db
        .update(applicants)
        .set({ aiStatus: "ERROR" })
        .where(
          and(
            eq(applicants.id, applicant.id),
            eq(applicants.organizationId, orgId),
          ),
        );

      if (err instanceof GeminiRateLimitError) {
        return c.json({ error: err.message }, 429);
      }

      const msg =
        err instanceof Error ? err.message : "Verifikasi AI gagal diproses.";
      return c.json({ error: msg }, 502);
    }
  })

  .post("/applicants/:id/review", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = reviewApplicantSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message ?? "Data keputusan tidak valid." },
        400,
      );
    }

    const db = getDb(c.env.DATABASE_URL!);
    const orgId = c.get("organizationId");
    const applicantId = c.req.param("id");

    const [applicant] = await db
      .select()
      .from(applicants)
      .where(
        and(eq(applicants.id, applicantId), eq(applicants.organizationId, orgId)),
      )
      .limit(1);

    if (!applicant) return c.json({ error: "Pendaftar tidak ditemukan." }, 404);

    const isOverride =
      applicant.aiStatus !== "PENDING" &&
      applicant.aiStatus !== "ERROR" &&
      parsed.data.finalStatus !== applicant.aiStatus;

    if (isOverride && !parsed.data.note.trim()) {
      return c.json(
        { error: "Catatan wajib diisi saat mengubah keputusan AI (override)." },
        400,
      );
    }

    const action = isOverride ? "HUMAN_OVERRIDE" : "HUMAN_APPROVED";
    const previousStatus = applicant.finalStatus;

    await db.batch([
      db
        .update(applicants)
        .set({ finalStatus: parsed.data.finalStatus })
        .where(
          and(
            eq(applicants.id, applicant.id),
            eq(applicants.organizationId, orgId),
          ),
        ),
      db.insert(auditLogs).values({
        id: crypto.randomUUID(),
        organizationId: orgId,
        applicantId: applicant.id,
        actorUserId: c.get("user").id,
        action,
        previousStatus,
        newStatus: parsed.data.finalStatus,
        note:
          parsed.data.note.trim() ||
          `Ditetapkan oleh ${c.get("user").name} sebagai ${parsed.data.finalStatus}.`,
      }),
    ]);

    return c.json({
      ok: true,
      finalStatus: parsed.data.finalStatus,
      action,
    });
  })

  .delete("/applicants/:id/documents", async (c) => {
    const db = getDb(c.env.DATABASE_URL!);
    const orgId = c.get("organizationId");
    const applicantId = c.req.param("id");

    const [applicant] = await db
      .select()
      .from(applicants)
      .where(
        and(eq(applicants.id, applicantId), eq(applicants.organizationId, orgId)),
      )
      .limit(1);

    if (!applicant) return c.json({ error: "Pendaftar tidak ditemukan." }, 404);

    const docs = await db
      .select()
      .from(applicantDocuments)
      .where(
        and(
          eq(applicantDocuments.applicantId, applicant.id),
          eq(applicantDocuments.organizationId, orgId),
        ),
      );

    if (docs.length === 0) {
      return c.json({ ok: true, deletedCount: 0 });
    }

    const storage = createStorageService(c.env);
    if (storage) {
      const supabaseKeys = docs
        .filter((d) => d.storageProvider === "supabase")
        .map((d) => d.storageKey);
      if (supabaseKeys.length > 0) {
        await storage.remove(supabaseKeys);
      }
    }

    await db.batch([
      db
        .delete(applicantDocuments)
        .where(
          and(
            eq(applicantDocuments.applicantId, applicant.id),
            eq(applicantDocuments.organizationId, orgId),
          ),
        ),
      db.insert(auditLogs).values({
        id: crypto.randomUUID(),
        organizationId: orgId,
        applicantId: applicant.id,
        actorUserId: c.get("user").id,
        action: "DOCUMENT_PURGED",
        previousStatus: applicant.finalStatus,
        newStatus: applicant.finalStatus,
        note: `${docs.length} berkas fisik dihapus oleh ${c.get("user").name} (Perlindungan Privasi).`,
      }),
    ]);

    return c.json({ ok: true, deletedCount: docs.length });
  })

  .get("/programs/:programId/export.csv", async (c) => {
    const program = await getVerifiedProgram(c, c.req.param("programId"));
    if (!program) return c.json({ error: "Program tidak ditemukan." }, 404);

    const db = getDb(c.env.DATABASE_URL!);
    const orgId = c.get("organizationId");

    const rows = await db
      .select({
        registrationNumber: applicants.registrationNumber,
        fullName: applicants.fullName,
        email: applicants.email,
        source: applicants.source,
        aiStatus: applicants.aiStatus,
        aiConfidence: applicants.aiConfidence,
        finalStatus: applicants.finalStatus,
        createdAt: applicants.createdAt,
        summary: sql<string | null>`(select ${verificationResults}.summary from ${verificationResults} where ${verificationResults}.applicant_id = ${applicants}.id order by ${verificationResults}.created_at desc limit 1)`,
      })
      .from(applicants)
      .where(
        and(
          eq(applicants.organizationId, orgId),
          eq(applicants.programId, program.id),
        ),
      )
      .orderBy(desc(applicants.createdAt));

    const esc = (val: unknown) => {
      const s = String(val ?? "").replace(/\r?\n/g, " ");
      return `"${s.replace(/"/g, '""')}"`;
    };

    const header = [
      "No. Registrasi",
      "Nama Lengkap",
      "Email",
      "Sumber",
      "Status AI",
      "Keyakinan AI (%)",
      "Status Final",
      "Ringkasan AI",
      "Tanggal Daftar",
    ].join(",");

    const lines = rows.map((r) =>
      [
        esc(r.registrationNumber),
        esc(r.fullName),
        esc(r.email ?? ""),
        esc(r.source),
        esc(r.aiStatus),
        esc(r.aiConfidence ?? ""),
        esc(r.finalStatus),
        esc(r.summary ?? ""),
        esc(r.createdAt.toISOString()),
      ].join(","),
    );

    const csv = `\uFEFF${header}\n${lines.join("\n")}`;
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="rekap-${program.slug}.csv"`,
      },
    });
  })

  .post("/programs/:programId/seed-demo", async (c) => {
    const program = await getVerifiedProgram(c, c.req.param("programId"));
    if (!program) return c.json({ error: "Program tidak ditemukan." }, 404);

    const db = getDb(c.env.DATABASE_URL!);
    const orgId = c.get("organizationId");
    const actorUserId = c.get("user").id;
    const suffix = crypto.randomUUID().slice(0, 4).toUpperCase();

    const scenarios = [
      {
        fullName: "Elena Vance",
        registrationNumber: `DEMO-${suffix}-001`,
        email: "elena.vance@example.org",
        aiStatus: "MS" as const,
        confidenceScore: 96,
        processingMs: 1840,
        summary:
          "All required documents (National ID, Bachelor Diploma, and Transcript GPA 3.62) are legible, consistent, and satisfy every program rule.",
        extractedData: {
          applicant_name_sources: [
            { doc_type: "ktp", value: "ELENA VANCE" },
            { doc_type: "ijazah", value: "ELENA VANCE, B.Sc." },
            { doc_type: "transkrip", value: "ELENA VANCE" },
          ],
          fields: {
            id_number: "ID-990145069802",
            program_studi: "Computer Science",
            gpa: "3.62",
            graduation_year: "2023",
          },
        },
        ruleEvaluations: [
          {
            rule_id: "rule_ipk",
            rule_title: "Minimum GPA >= 3.00",
            doc_type: "transkrip",
            status: "PASS" as const,
            confidence: 98,
            evidence: "Cumulative GPA: 3.62 (Scale 4.00)",
            reason: "GPA 3.62 meets the minimum 3.00 requirement.",
          },
          {
            rule_id: "rule_prodi",
            rule_title: "Eligible degree program",
            doc_type: "ijazah",
            status: "PASS" as const,
            confidence: 97,
            evidence: "Major: Computer Science (Bachelor)",
            reason: "Computer Science matches eligible formations.",
          },
        ],
        crossDocumentChecks: [
          {
            check_name: "Cross-Document Name Consistency",
            status: "PASS" as const,
            confidence: 96,
            reason: "Name is identical across all 3 documents (academic title normalized).",
          },
        ],
        qualityWarnings: [],
      },
      {
        fullName: "Marcus Chen",
        registrationNumber: `DEMO-${suffix}-002`,
        email: "marcus.chen@example.org",
        aiStatus: "TMS" as const,
        confidenceScore: 94,
        processingMs: 1690,
        summary:
          "Does not meet requirements: Cumulative GPA on transcript (2.65) is below the minimum threshold (3.00).",
        extractedData: {
          applicant_name_sources: [
            { doc_type: "ktp", value: "MARCUS CHEN" },
            { doc_type: "transkrip", value: "MARCUS CHEN" },
          ],
          fields: {
            id_number: "ID-990112049705",
            program_studi: "Information Systems",
            gpa: "2.65",
            graduation_year: "2022",
          },
        },
        ruleEvaluations: [
          {
            rule_id: "rule_ipk",
            rule_title: "Minimum GPA >= 3.00",
            doc_type: "transkrip",
            status: "FAIL" as const,
            confidence: 96,
            evidence: "Cumulative GPA: 2.65",
            reason: "GPA 2.65 is below the minimum 3.00 threshold.",
          },
          {
            rule_id: "rule_prodi",
            rule_title: "Eligible degree program",
            doc_type: "ijazah",
            status: "PASS" as const,
            confidence: 95,
            evidence: "Major: Information Systems",
            reason: "Information Systems is in the eligible list.",
          },
        ],
        crossDocumentChecks: [
          {
            check_name: "Cross-Document Name Consistency",
            status: "PASS" as const,
            confidence: 94,
            reason: "Applicant name is consistent across all uploaded files.",
          },
        ],
        qualityWarnings: [],
      },
      {
        fullName: "Jordan Mercer",
        registrationNumber: `DEMO-${suffix}-003`,
        email: "jordan.mercer@example.org",
        aiStatus: "NEEDS_REVIEW" as const,
        confidenceScore: 64,
        processingMs: 2110,
        summary:
          "GPA 3.45 meets the threshold, but a 1-letter spelling discrepancy was detected between National ID ('JORDAN MERCER') and Diploma ('JORDEN MERCER'). Escalated to reviewer.",
        extractedData: {
          applicant_name_sources: [
            { doc_type: "ktp", value: "JORDAN MERCER" },
            { doc_type: "ijazah", value: "JORDEN MERCER" },
            { doc_type: "transkrip", value: "JORDAN MERCER" },
          ],
          fields: {
            id_number: "ID-990421089901",
            program_studi: "Computer Science",
            gpa: "3.45",
            graduation_year: "2024",
          },
        },
        ruleEvaluations: [
          {
            rule_id: "rule_ipk",
            rule_title: "Minimum GPA >= 3.00",
            doc_type: "transkrip",
            status: "PASS" as const,
            confidence: 97,
            evidence: "GPA: 3.45",
            reason: "GPA 3.45 satisfies the minimum 3.00 requirement.",
          },
        ],
        crossDocumentChecks: [
          {
            check_name: "National ID vs. Diploma Name Match",
            status: "REVIEW" as const,
            confidence: 64,
            reason:
              "National ID reads 'JORDAN MERCER' while Diploma reads 'JORDEN MERCER'. Routed to human reviewer for manual verification.",
          },
        ],
        qualityWarnings: [
          "Minor 1-letter spelling variation detected across documents (JORDAN vs JORDEN).",
        ],
      },
    ];

    for (const s of scenarios) {
      const applicantId = crypto.randomUUID();
      await db.batch([
        db.insert(applicants).values({
          id: applicantId,
          organizationId: orgId,
          programId: program.id,
          registrationNumber: s.registrationNumber,
          fullName: s.fullName,
          email: s.email,
          source: "demo",
          aiStatus: s.aiStatus,
          aiConfidence: s.confidenceScore,
          finalStatus: s.aiStatus,
        }),
        db.insert(verificationResults).values({
          id: crypto.randomUUID(),
          organizationId: orgId,
          applicantId,
          modelName: "gemini-3.5-flash-lite",
          aiStatus: s.aiStatus,
          confidenceScore: s.confidenceScore,
          summary: s.summary,
          extractedData: s.extractedData,
          ruleEvaluations: s.ruleEvaluations,
          crossDocumentChecks: s.crossDocumentChecks,
          qualityWarnings: s.qualityWarnings,
          processingMs: s.processingMs,
        }),
        db.insert(auditLogs).values({
          id: crypto.randomUUID(),
          organizationId: orgId,
          applicantId,
          actorUserId,
          action: "AI_VERIFIED",
          previousStatus: "PENDING",
          newStatus: s.aiStatus,
          note: `Simulasi Demo AI (${s.confidenceScore}%): ${s.summary}`,
        }),
      ]);
    }

    return c.json({ ok: true, createdCount: scenarios.length }, 201);
  });
