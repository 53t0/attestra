---
name: rapid-prototype-loop
description: >-
  Use this skill when starting or completing any sprint or vertical slice in
  VerifDok AI to follow the project's Rapid Prototyping workflow, enforce YAGNI,
  and run quick quality gates before moving to the next slice.
---

# VerifDok AI — Rapid Prototyping Loop

Prosedur standar untuk mengeksekusi setiap sprint di `docs/RAPID_PROTOTYPE_PLAN.md` secara cepat, terukur, dan bebas utang teknis yang merusak demo.

## Langkah per Vertical Slice

1. **Kunci Scope Slice:**
   - Pilih 1 jalur fitur end-to-end (Skema DB/Zod -> Endpoint Hono -> UI React).
   - Terapkan tangga keputusan `ponytail`: pangkas fitur tambahan yang belum masuk target sprint aktif.
2. **Definisikan Kontrak Shared Terlebih Dahulu:**
   - Tulis skema Zod request/response di `src/shared/schemas.ts` agar frontend dan backend berbagi satu sumber kebenaran.
3. **Bangun Backend Tipis + Isolasi Tenant:**
   - Tulis route Hono di `src/server/routes/`.
   - Pastikan middleware auth + filter `organizationId` terpasang pada setiap query Drizzle.
4. **Bangun UI Fokus Produktivitas (Anti-Slop):**
   - Gunakan komponen shadcn/ui dan warna status semantik (`MS` emerald, `TMS` rose, `NEEDS_REVIEW` amber).
   - Pastikan tersedia state kosong (*empty state*), loading, dan pesan error berbahasa Indonesia yang jelas.
5. **Quality Gate Cepat (Wajib sebelum lanjut sprint berikutnya):**
   - Jalankan typecheck (`npm run typecheck`) dan pastikan 0 error.
   - Uji build lokal (`npm run build`) agar kompatibilitas `@cloudflare/vite-plugin` selalu terjaga sejak Sprint 0.
   - Cek ulang diff: tidak ada secret bocor ke `src/client/`, tidak ada dead code atau boilerplate berlebihan.
