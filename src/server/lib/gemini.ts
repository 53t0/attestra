import {
  aiVerificationResultSchema,
  type AiConfig,
  type AiVerificationResult,
  type Rule,
  type VerdictStatus,
} from "../../shared/schemas";

export interface DocumentInput {
  docType: string;
  label: string;
  isRequired: boolean;
  rules: Rule[];
  fileName?: string;
  mimeType?: string;
  bytes?: ArrayBuffer;
}

export class GeminiRateLimitError extends Error {
  constructor(message = "Kuota AI sementara penuh, silakan coba lagi dalam 1 menit.") {
    super(message);
    this.name = "GeminiRateLimitError";
  }
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 8192;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function resolveGuardedVerdict(
  result: AiVerificationResult,
  autoApproveThreshold: number,
): VerdictStatus {
  const hasReview =
    result.rule_evaluations.some((r) => r.status === "REVIEW") ||
    result.cross_document_checks.some((c) => c.status === "REVIEW");

  const highConfidenceFail =
    result.rule_evaluations.some(
      (r) => r.status === "FAIL" && r.confidence >= autoApproveThreshold,
    ) ||
    result.cross_document_checks.some(
      (c) => c.status === "FAIL" && c.confidence >= autoApproveThreshold,
    );

  const lowConfidenceFail =
    result.rule_evaluations.some(
      (r) => r.status === "FAIL" && r.confidence < autoApproveThreshold,
    ) ||
    result.cross_document_checks.some(
      (c) => c.status === "FAIL" && c.confidence < autoApproveThreshold,
    );

  if (highConfidenceFail && !hasReview) {
    return "TMS";
  }

  if (
    hasReview ||
    lowConfidenceFail ||
    result.confidence_score < autoApproveThreshold
  ) {
    return "NEEDS_REVIEW";
  }

  if (highConfidenceFail) {
    return "TMS";
  }

  return "MS";
}

const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  required: [
    "overall_status",
    "confidence_score",
    "summary",
    "extracted_data",
    "rule_evaluations",
    "cross_document_checks",
    "quality_warnings",
  ],
  properties: {
    overall_status: { type: "STRING", enum: ["MS", "TMS", "NEEDS_REVIEW"] },
    confidence_score: { type: "INTEGER" },
    summary: { type: "STRING" },
    extracted_data: {
      type: "OBJECT",
      required: ["applicant_name_sources", "fields_list"],
      properties: {
        applicant_name_sources: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            required: ["doc_type", "value"],
            properties: {
              doc_type: { type: "STRING" },
              value: { type: "STRING" },
            },
          },
        },
        fields_list: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            required: ["key", "value"],
            properties: {
              key: { type: "STRING" },
              value: { type: "STRING" },
            },
          },
        },
      },
    },
    rule_evaluations: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        required: [
          "rule_id",
          "rule_title",
          "doc_type",
          "status",
          "confidence",
          "evidence",
          "reason",
        ],
        properties: {
          rule_id: { type: "STRING" },
          rule_title: { type: "STRING" },
          doc_type: { type: "STRING" },
          status: { type: "STRING", enum: ["PASS", "FAIL", "REVIEW"] },
          confidence: { type: "INTEGER" },
          evidence: { type: "STRING" },
          reason: { type: "STRING" },
        },
      },
    },
    cross_document_checks: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        required: ["check_name", "status", "confidence", "reason"],
        properties: {
          check_name: { type: "STRING" },
          status: { type: "STRING", enum: ["PASS", "FAIL", "REVIEW"] },
          confidence: { type: "INTEGER" },
          reason: { type: "STRING" },
        },
      },
    },
    quality_warnings: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
  },
};

const SYSTEM_INSTRUCTION = `Anda adalah Verifikator Administrasi Instansi Indonesia yang objektif, teliti, dan berbasis bukti.
Tugas Anda: memeriksa dokumen pelamar berdasarkan aturan yang diberikan.

ATURAN WAJIB:
1. Evidence-First: setiap item pada rule_evaluations WAJIB menyertakan kutipan teks/angka persis yang terlihat di dokumen pada kolom "evidence".
2. Dilarang menebak dokumen buram: jika teks terpotong, blur, gelap, atau tidak terbaca dengan yakin, beri status "REVIEW" dan catat di "quality_warnings".
3. Konvensi dokumen Indonesia:
   - IPK sering ditulis dengan koma (3,45) atau titik (3.45). Normalisasi ke desimal (3.45) saat membandingkan dengan ambang batas.
   - Gelar akademik (S.Kom., S.T., M.Kom., Drs., dll.) sering ada di ijazah tetapi tidak di KTP. Jangan anggap keberadaan gelar sebagai ketidakcocokan nama.
   - Perbedaan 1 huruf atau variasi ejaan ringan antar dokumen (mis. MUHAMMAD vs MOHAMMAD) JANGAN divonis TMS; beri status "REVIEW" agar verifikator manusia memutuskan.
   - Jika dokumen yang diunggah salah jenis (misal slot Ijazah tetapi berisi KTP atau foto lain), beri status "FAIL" dengan alasan jelas.
4. Jika dokumen wajib belum diunggah, beri status "FAIL" untuk aturan dokumen tersebut.
5. Gunakan Bahasa Indonesia formal, ringkas, dan jelas untuk seluruh ringkasan dan alasan.`;

export async function verifyApplicantWithGemini(params: {
  apiKey: string;
  applicantName: string;
  registrationNumber: string;
  programTitle: string;
  documents: DocumentInput[];
  globalRules: Rule[];
  aiConfig: AiConfig;
}): Promise<{
  result: AiVerificationResult;
  guardedStatus: VerdictStatus;
  processingMs: number;
}> {
  const startedAt = Date.now();

  const rulesSpec = {
    program: params.programTitle,
    applicant: {
      fullName: params.applicantName,
      registrationNumber: params.registrationNumber,
    },
    customInstructions: params.aiConfig.customInstructions || null,
    documentSlots: params.documents.map((d) => ({
      docType: d.docType,
      label: d.label,
      isRequired: d.isRequired,
      uploaded: Boolean(d.bytes),
      fileName: d.fileName ?? null,
      rules: d.rules,
    })),
    globalRules: params.globalRules,
  };

  const parts: Array<
    | { text: string }
    | { inline_data: { mime_type: string; data: string } }
  > = [
    {
      text: `Evaluasi berkas pelamar berikut sesuai spesifikasi aturan JSON di bawah ini.\n\nSPESIFIKASI:\n${JSON.stringify(rulesSpec, null, 2)}`,
    },
  ];

  for (const doc of params.documents) {
    if (doc.bytes && doc.mimeType) {
      parts.push({
        text: `--- DOKUMEN SLOT: ${doc.label} (docType: ${doc.docType}, file: ${doc.fileName ?? "berkas"}) ---`,
      });
      parts.push({
        inline_data: {
          mime_type: doc.mimeType,
          data: arrayBufferToBase64(doc.bytes),
        },
      });
    }
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(params.apiKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: GEMINI_RESPONSE_SCHEMA,
      },
    }),
  });

  if (res.status === 429) {
    throw new GeminiRateLimitError();
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API gagal (${res.status}): ${errText.slice(0, 300)}`);
  }

  const payload = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini tidak mengembalikan output teks.");
  }

  const rawJson = JSON.parse(rawText) as {
    extracted_data?: {
      applicant_name_sources?: Array<{ doc_type: string; value: string }>;
      fields_list?: Array<{ key: string; value: string }>;
    };
  } & Record<string, unknown>;

  const fields: Record<string, string> = {};
  for (const item of rawJson.extracted_data?.fields_list ?? []) {
    if (item.key) fields[item.key] = item.value;
  }

  const normalized = aiVerificationResultSchema.parse({
    ...rawJson,
    extracted_data: {
      applicant_name_sources: rawJson.extracted_data?.applicant_name_sources ?? [],
      fields,
    },
  });

  const guardedStatus = resolveGuardedVerdict(
    normalized,
    params.aiConfig.autoApproveThreshold,
  );

  return {
    result: { ...normalized, overall_status: guardedStatus },
    guardedStatus,
    processingMs: Date.now() - startedAt,
  };
}
