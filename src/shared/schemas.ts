import { z } from "zod";

export const DOC_TYPES = [
  "ktp",
  "ktm",
  "ijazah",
  "transkrip",
  "sertifikat",
  "surat_rekomendasi",
  "lainnya",
] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  ktp: "KTP",
  ktm: "Kartu Tanda Mahasiswa",
  ijazah: "Ijazah",
  transkrip: "Transkrip Nilai",
  sertifikat: "Sertifikat",
  surat_rekomendasi: "Surat Rekomendasi",
  lainnya: "Lainnya",
};

export const PROGRAM_STATUSES = ["draft", "open", "closed"] as const;
export type ProgramStatus = (typeof PROGRAM_STATUSES)[number];

export const PRESET_KEYS = ["cpns", "beasiswa", "custom"] as const;
export type PresetKey = (typeof PRESET_KEYS)[number];

export const ruleSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().trim().min(3, "Judul aturan minimal 3 karakter").max(200),
  description: z.string().trim().max(1000).default(""),
});
export type Rule = z.infer<typeof ruleSchema>;

export const aiConfigSchema = z.object({
  autoApproveThreshold: z.number().int().min(50).max(99),
  customInstructions: z.string().trim().max(2000).default(""),
});
export type AiConfig = z.infer<typeof aiConfigSchema>;

export const requirementInputSchema = z.object({
  id: z.string().max(64).optional(),
  docType: z.enum(DOC_TYPES),
  label: z.string().trim().min(2, "Nama dokumen minimal 2 karakter").max(120),
  isRequired: z.boolean(),
  rules: z.array(ruleSchema).max(20),
});
export type RequirementInput = z.infer<typeof requirementInputSchema>;

export const createProgramSchema = z.object({
  title: z.string().trim().min(3, "Nama program minimal 3 karakter").max(160),
  preset: z.enum(PRESET_KEYS),
});

export const updateProgramSchema = z.object({
  title: z.string().trim().min(3, "Nama program minimal 3 karakter").max(160),
  description: z.string().trim().max(2000),
  status: z.enum(PROGRAM_STATUSES),
  slug: z
    .string()
    .min(3)
    .max(64)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug hanya boleh huruf kecil, angka, dan tanda hubung",
    ),
  globalRules: z.array(ruleSchema).max(20),
  aiConfig: aiConfigSchema,
  requirements: z
    .array(requirementInputSchema)
    .min(1, "Minimal satu dokumen wajib diminta")
    .max(10),
});
export type UpdateProgramInput = z.infer<typeof updateProgramSchema>;

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "program"
  );
}

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export const APPLICANT_AI_STATUSES = [
  "PENDING",
  "PROCESSING",
  "MS",
  "TMS",
  "NEEDS_REVIEW",
  "ERROR",
] as const;
export type ApplicantAiStatus = (typeof APPLICANT_AI_STATUSES)[number];

export const FINAL_STATUSES = ["PENDING", "MS", "TMS", "NEEDS_REVIEW"] as const;
export type FinalStatus = (typeof FINAL_STATUSES)[number];

export const VERDICT_STATUSES = ["MS", "TMS", "NEEDS_REVIEW"] as const;
export type VerdictStatus = (typeof VERDICT_STATUSES)[number];

export const RULE_EVAL_STATUSES = ["PASS", "FAIL", "REVIEW"] as const;
export type RuleEvalStatus = (typeof RULE_EVAL_STATUSES)[number];

export const createApplicantSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter").max(160),
  registrationNumber: z
    .string()
    .trim()
    .min(2, "Nomor registrasi minimal 2 karakter")
    .max(80),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .optional()
    .or(z.literal("")),
});
export type CreateApplicantInput = z.infer<typeof createApplicantSchema>;

export const aiVerificationResultSchema = z.object({
  overall_status: z.enum(VERDICT_STATUSES),
  confidence_score: z.number().int().min(0).max(100),
  summary: z.string().min(1),
  extracted_data: z.object({
    applicant_name_sources: z
      .array(
        z.object({
          doc_type: z.string(),
          value: z.string(),
        }),
      )
      .default([]),
    fields: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).default({}),
  }),
  rule_evaluations: z
    .array(
      z.object({
        rule_id: z.string(),
        rule_title: z.string(),
        doc_type: z.string(),
        status: z.enum(RULE_EVAL_STATUSES),
        confidence: z.number().int().min(0).max(100),
        evidence: z.string(),
        reason: z.string(),
      }),
    )
    .default([]),
  cross_document_checks: z
    .array(
      z.object({
        check_name: z.string(),
        status: z.enum(RULE_EVAL_STATUSES),
        confidence: z.number().int().min(0).max(100),
        reason: z.string(),
      }),
    )
    .default([]),
  quality_warnings: z.array(z.string()).default([]),
});
export type AiVerificationResult = z.infer<typeof aiVerificationResultSchema>;

export const reviewApplicantSchema = z.object({
  finalStatus: z.enum(VERDICT_STATUSES),
  note: z.string().trim().max(1000).default(""),
});
export type ReviewApplicantInput = z.infer<typeof reviewApplicantSchema>;
