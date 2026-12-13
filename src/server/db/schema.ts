import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type {
  AiConfig,
  AiVerificationResult,
  Rule,
} from "../../shared/schemas";
import { organization, user } from "./auth-schema";

export * from "./auth-schema";

export const programs = pgTable(
  "programs",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("draft"),
    globalRules: jsonb("global_rules").$type<Rule[]>().notNull().default([]),
    aiConfig: jsonb("ai_config").$type<AiConfig>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index("programs_org_idx").on(t.organizationId)],
);

// No organizationId here: requirements are only ever read through an org-verified program.
export const documentRequirements = pgTable(
  "document_requirements",
  {
    id: text("id").primaryKey(),
    programId: text("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    docType: text("doc_type").notNull(),
    label: text("label").notNull(),
    isRequired: boolean("is_required").notNull().default(true),
    rules: jsonb("rules").$type<Rule[]>().notNull().default([]),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("doc_req_program_idx").on(t.programId)],
);

export const applicants = pgTable(
  "applicants",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    programId: text("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    registrationNumber: text("registration_number").notNull(),
    fullName: text("full_name").notNull(),
    email: text("email"),
    source: text("source").notNull().default("admin"),
    aiStatus: text("ai_status").notNull().default("PENDING"),
    aiConfidence: integer("ai_confidence"),
    finalStatus: text("final_status").notNull().default("PENDING"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index("applicants_org_idx").on(t.organizationId),
    index("applicants_program_idx").on(t.programId),
  ],
);

export const applicantDocuments = pgTable(
  "applicant_documents",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    applicantId: text("applicant_id")
      .notNull()
      .references(() => applicants.id, { onDelete: "cascade" }),
    requirementId: text("requirement_id").references(() => documentRequirements.id, {
      onDelete: "set null",
    }),
    docType: text("doc_type").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    fileSizeBytes: integer("file_size_bytes").notNull(),
    storageProvider: text("storage_provider").notNull().default("supabase"),
    storageKey: text("storage_key").notNull(),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("applicant_docs_org_idx").on(t.organizationId),
    index("applicant_docs_applicant_idx").on(t.applicantId),
  ],
);

export const verificationResults = pgTable(
  "verification_results",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    applicantId: text("applicant_id")
      .notNull()
      .references(() => applicants.id, { onDelete: "cascade" }),
    modelName: text("model_name").notNull(),
    aiStatus: text("ai_status").notNull(),
    confidenceScore: integer("confidence_score").notNull(),
    summary: text("summary").notNull(),
    extractedData: jsonb("extracted_data")
      .$type<AiVerificationResult["extracted_data"]>()
      .notNull(),
    ruleEvaluations: jsonb("rule_evaluations")
      .$type<AiVerificationResult["rule_evaluations"]>()
      .notNull(),
    crossDocumentChecks: jsonb("cross_document_checks")
      .$type<AiVerificationResult["cross_document_checks"]>()
      .notNull(),
    qualityWarnings: jsonb("quality_warnings")
      .$type<string[]>()
      .notNull()
      .default([]),
    processingMs: integer("processing_ms").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("verif_results_org_idx").on(t.organizationId),
    index("verif_results_applicant_idx").on(t.applicantId),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    applicantId: text("applicant_id")
      .notNull()
      .references(() => applicants.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    previousStatus: text("previous_status").notNull(),
    newStatus: text("new_status").notNull(),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("audit_logs_org_idx").on(t.organizationId),
    index("audit_logs_applicant_idx").on(t.applicantId),
  ],
);

export const usageQuotas = pgTable(
  "usage_quotas",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    dateKey: text("date_key").notNull(),
    aiCallsCount: integer("ai_calls_count").notNull().default(0),
    uploadsCount: integer("uploads_count").notNull().default(0),
  },
  (t) => [index("usage_quotas_org_idx").on(t.organizationId)],
);
