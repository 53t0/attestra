import { Hono } from "hono";
import { asc, eq, sql } from "drizzle-orm";
import type { AppEnv } from "../types";
import { getDb } from "../db";
import {
  applicantDocuments,
  applicants,
  documentRequirements,
  organization,
  programs,
} from "../db/schema";
import { createStorageService } from "../lib/storage";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  createApplicantSchema,
} from "../../shared/schemas";

function sanitizeFileName(name: string): string {
  return (
    name
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "dokumen"
  );
}

export const publicRoutes = new Hono<AppEnv>()
  .get("/programs/:slug", async (c) => {
    const db = getDb(c.env.DATABASE_URL!);
    const slug = c.req.param("slug");

    const [row] = await db
      .select({
        id: programs.id,
        title: programs.title,
        slug: programs.slug,
        description: programs.description,
        status: programs.status,
        organizationName: organization.name,
      })
      .from(programs)
      .innerJoin(organization, eq(organization.id, programs.organizationId))
      .where(eq(programs.slug, slug))
      .limit(1);

    if (!row) {
      return c.json({ error: "Program not found." }, 404);
    }

    if (row.status !== "open") {
      return c.json(
        { error: "This program is currently closed or in draft mode." },
        403,
      );
    }

    const requirements = await db
      .select({
        id: documentRequirements.id,
        docType: documentRequirements.docType,
        label: documentRequirements.label,
        isRequired: documentRequirements.isRequired,
      })
      .from(documentRequirements)
      .where(eq(documentRequirements.programId, row.id))
      .orderBy(asc(documentRequirements.sortOrder));

    return c.json({ program: row, requirements });
  })

  .post("/programs/:slug/apply", async (c) => {
    const storage = createStorageService(c.env);
    if (!storage) {
      return c.json(
        { error: "Layanan unggah berkas belum siap. Hubungi panitia." },
        503,
      );
    }

    const db = getDb(c.env.DATABASE_URL!);
    const slug = c.req.param("slug");

    const [program] = await db
      .select()
      .from(programs)
      .where(eq(programs.slug, slug))
      .limit(1);

    if (!program) {
      return c.json({ error: "Program pendaftaran tidak ditemukan." }, 404);
    }
    if (program.status !== "open") {
      return c.json(
        { error: "Pendaftaran untuk program ini sudah ditutup." },
        403,
      );
    }

    const formData = await c.req.formData().catch(() => null);
    if (!formData) {
      return c.json({ error: "Format form harus multipart/form-data." }, 400);
    }

    const parsed = createApplicantSchema.safeParse({
      fullName: formData.get("fullName"),
      registrationNumber: formData.get("registrationNumber"),
      email: formData.get("email") ?? "",
    });
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message ?? "Data pelamar tidak valid." },
        400,
      );
    }

    const requirements = await db
      .select()
      .from(documentRequirements)
      .where(eq(documentRequirements.programId, program.id))
      .orderBy(asc(documentRequirements.sortOrder));

    const pendingFiles: Array<{
      reqId: string;
      docType: string;
      file: File;
    }> = [];

    for (const req of requirements) {
      const entry = formData.get(`file_${req.id}`);
      if (entry instanceof File && entry.size > 0) {
        if (entry.size > MAX_FILE_SIZE_BYTES) {
          return c.json(
            { error: `Berkas "${req.label}" melebihi batas 2 MB.` },
            400,
          );
        }
        if (
          !ALLOWED_MIME_TYPES.includes(
            entry.type as (typeof ALLOWED_MIME_TYPES)[number],
          )
        ) {
          return c.json(
            {
              error: `Format berkas "${req.label}" harus PDF, JPG, PNG, atau WebP.`,
            },
            400,
          );
        }
        pendingFiles.push({ reqId: req.id, docType: req.docType, file: entry });
      } else if (req.isRequired) {
        return c.json(
          { error: `Dokumen wajib "${req.label}" belum dilampirkan.` },
          400,
        );
      }
    }

    const totalUploadSize = pendingFiles.reduce((acc, f) => acc + f.file.size, 0);
    const maxStorageMb = Number(c.env.MAX_STORAGE_TOTAL_MB || "800");
    const [{ totalBytes }] = await db
      .select({
        totalBytes: sql<number>`coalesce(sum(${applicantDocuments.fileSizeBytes}), 0)::bigint`,
      })
      .from(applicantDocuments);

    if (Number(totalBytes) + totalUploadSize > maxStorageMb * 1024 * 1024) {
      return c.json(
        { error: "Kuota penyimpanan sedang penuh. Coba lagi nanti." },
        503,
      );
    }

    const applicantId = crypto.randomUUID();
    await db.insert(applicants).values({
      id: applicantId,
      organizationId: program.organizationId,
      programId: program.id,
      registrationNumber: parsed.data.registrationNumber,
      fullName: parsed.data.fullName,
      email: parsed.data.email || null,
      source: "public_portal",
    });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    for (const item of pendingFiles) {
      const key = `${program.organizationId}/${program.id}/${applicantId}/${crypto.randomUUID()}-${sanitizeFileName(item.file.name)}`;
      await storage.upload({
        key,
        body: await item.file.arrayBuffer(),
        contentType: item.file.type,
      });

      await db.insert(applicantDocuments).values({
        id: crypto.randomUUID(),
        organizationId: program.organizationId,
        applicantId,
        requirementId: item.reqId,
        docType: item.docType,
        fileName: item.file.name,
        mimeType: item.file.type,
        fileSizeBytes: item.file.size,
        storageProvider: "supabase",
        storageKey: key,
        expiresAt,
      });
    }

    return c.json(
      {
        applicantId,
        registrationNumber: parsed.data.registrationNumber,
        fullName: parsed.data.fullName,
        uploadedCount: pendingFiles.length,
      },
      201,
    );
  });
