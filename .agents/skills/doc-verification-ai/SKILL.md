---
name: doc-verification-ai
description: >-
  Use this skill when building, editing, or debugging the Gemini 2.5 Flash
  document verification pipeline, prompt instructions, Structured Output JSON
  schema, cross-document consistency rules, or confidence threshold guardrails
  for VerifDok AI.
---

# VerifDok AI — Document Verification Pipeline Skill

Panduan teknis khusus untuk memastikan verifikasi dokumen Indonesia (KTP, Ijazah, Transkrip Nilai, Sertifikat, Surat Lamaran) dengan **Gemini 2.5 Flash** akurat, tahan halusinasi, dan selalu dapat dipertanggungjawabkan secara administratif.

## 1. Aturan Wajib Prompt Engineering (Anti-Halusinasi)

Selalu sertakan prinsip berikut di `systemInstruction`:

1. **Evidence-First:** Setiap status (`PASS`, `FAIL`, `REVIEW`) WAJIB menyertakan kutipan teks/angka yang benar-benar terlihat pada dokumen (`evidence`).
2. **Dilarang Menebak Dokumen Buram:** Jika teks terpotong, blur, terlalu gelap, atau tidak terbaca dengan yakin, AI WAJIB memberi status `REVIEW` dan mencatatnya di `quality_warnings`.
3. **Konvensi Dokumen Indonesia:**
   - IPK sering ditulis dengan koma (`3,45`) maupun titik (`3.45`) — normalisasi ke angka desimal (`3.45`) sebelum membandingkan dengan ambang batas.
   - Gelar akademik (mis. `S.Kom.`, `S.T.`, `M.Kom.`) sering muncul pada ijazah atau surat, tetapi tidak muncul pada KTP — jangan anggap keberadaan gelar sebagai ketidakcocokan nama.
   - Singkatan nama tengah atau perbedaan 1 huruf (mis. `MUHAMMAD` vs `MOHAMMAD`, `SYARIF` vs `SHARIF`) **JANGAN** langsung divonis `TMS`; tandai sebagai `REVIEW` agar verifikator manusia yang memutuskan.
   - Periksa kesesuaian **jenis dokumen** yang diunggah (mis. jika slot meminta Ijazah tetapi yang diunggah foto selfie atau KTP, tandai `FAIL` dengan alasan jelas).

## 2. Guardrail Penentuan Status di Server (Defense-in-Depth)

Jangan hanya mengandalkan `overall_status` mentah dari LLM. Setelah memvalidasi response JSON menggunakan Zod (`src/shared/schemas.ts`), terapkan aturan deterministik di `src/server/lib/gemini.ts`:

1. Jika terdapat minimal 1 evaluasi aturan wajib (`rule_evaluations`) yang berstatus `FAIL` dengan `confidence >= autoRejectThreshold` (default `85`) -> `TMS`.
2. Jika terdapat minimal 1 evaluasi berstatus `REVIEW` (pada `rule_evaluations` atau `cross_document_checks`), ATAU `confidence_score < autoApproveThreshold` (default `85`), ATAU terdapat `FAIL` dengan confidence rendah (`< 85`) -> **paksa menjadi `NEEDS_REVIEW`**.
3. Hanya tetapkan `MS` jika seluruh aturan wajib berstatus `PASS`, tidak ada `cross_document_checks` yang `FAIL`/`REVIEW`, dan `confidence_score >= autoApproveThreshold`.

## 3. Kompatibilitas Cloudflare Workers & Free Tier

- Gunakan REST API `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent` via `fetch()` standar (ringan, tidak menambah ukuran bundle Worker).
- Konversi `ArrayBuffer` ke Base64 secara aman dalam chunk (hindari `String.fromCharCode(...new Uint8Array(buf))` pada file > 100 KB karena dapat memicu `Maximum call stack size exceeded` di V8).
- Tangani HTTP `429` (Free Tier RPM/RPD limit) dengan pesan ramah dalam Bahasa Indonesia (`"Kuota AI sementara penuh, silakan coba lagi dalam 1 menit."`) tanpa merusak status pendaftar.

## 4. Checklist Verifikasi Perubahan AI

Sebelum menganggap perubahan pipeline AI selesai:
1. Pastikan output selalu lolos validasi Zod (`aiVerificationResultSchema`).
2. Uji 3 skenario inti: jelas `MS`, jelas `TMS` (IPK kurang / salah dokumen), dan `NEEDS_REVIEW` (beda 1 huruf nama / gambar agak buram).
3. Pastikan `processingMs` dan `usageQuotas` tercatat di Neon DB.
