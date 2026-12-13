# AGENTS.md — VerifDok AI

Panduan wajib untuk seluruh AI agent dan developer yang bekerja di repositori **VerifDok AI** (Platform Multi-Tenant AI Verifikasi Dokumen untuk Hackathon & Instansi).

Baca juga dokumen referensi proyek sebelum membuat keputusan besar:
- [docs/PRD.md](./docs/PRD.md) — Kebutuhan produk, skenario demo, dan kontrak output AI.
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Struktur 1-repo, skema DB, API, Storage Adapter, dan pipeline Gemini.
- [docs/RAPID_PROTOTYPE_PLAN.md](./docs/RAPID_PROTOTYPE_PLAN.md) — Urutan sprint *Rapid Prototyping* berbasis *vertical slice*.
- [docs/SKILLS_CATALOG.md](./docs/SKILLS_CATALOG.md) — Daftar skill AI yang tersedia di `.agents/skills/`.

---

## 1. Stack Terkunci (Jangan Mengganti Tanpa Persetujuan User)

- **Runtime & Hosting:** Cloudflare Workers + Workers Static Assets (`@cloudflare/vite-plugin`, `wrangler.jsonc`) — **1 repo, 1 deploy**.
- **Frontend (`src/client/`):** React + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui + Lucide Icons.
- **Backend (`src/server/`):** Hono (TypeScript) di path `/api/*`.
- **Shared (`src/shared/`):** Skema validasi **Zod**, tipe data, dan preset template (CPNS/Beasiswa).
- **Database:** Neon DB (Serverless PostgreSQL) + **Drizzle ORM** (`@neondatabase/serverless`, driver `neon-http`).
- **Auth & Multi-Tenant:** **Better Auth** dengan plugin `organization`.
- **Storage:** **Supabase Storage** (bucket private via REST `fetch()`) dibungkus interface `StorageService` di `src/server/lib/storage.ts` agar siap pindah ke Cloudflare R2 kapan saja.
- **AI Engine:** **Gemini 2.5 Flash** via REST API / `@google/genai` dengan *Structured JSON Output* (`responseSchema`).

---

## 2. Aturan Wajib Cloudflare Workers & Keamanan

1. **Edge-Safe Code Only:**
   - Dilarang memakai API khusus Node.js (`fs`, `path`, `crypto.createHash` non-WebCrypto) di `src/server/` kecuali yang didukung `nodejs_compat`. Utamakan Web Standard API (`fetch`, `crypto.randomUUID`, `FormData`, `ArrayBuffer`).
   - **Jangan pernah** membaca secret lewat `process.env` di level global modul. Selalu ambil environment binding dari Hono context (`c.env`).
2. **Isolasi Multi-Tenant Ketat:**
   - Setiap endpoint terproteksi WAJIB melewati middleware auth & resolusi `activeOrganizationId`.
   - Setiap query Drizzle (`select`, `update`, `delete`) pada tabel bisnis WAJIB memfilter `eq(table.organizationId, orgId)`.
   - Jangan pernah menerbitkan Signed URL dokumen tanpa memverifikasi bahwa `applicantDocuments.organizationId === orgId`.
3. **Zero-Billing & Secret Guardrails:**
   - `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `DATABASE_URL`, dan `BETTER_AUTH_SECRET` HANYA boleh berada di `src/server/` dan `.dev.vars` / Cloudflare Secrets. Jangan pernah menaruhnya di prefix `VITE_*`.
   - Wajib menerapkan batas ukuran file ($\le 2\text{ MB}$), hard-cap kuota storage DB, dan rate limit harian pemanggilan Gemini AI (`usageQuotas`).

---

## 3. Prinsip Kerja: Rapid Prototyping + Ponytail (YAGNI)

- **Vertical Slice First:** Bangun fitur tipis yang berjalan end-to-end (DB -> Hono API -> React UI) di setiap sprint, bukan membangun lapisan backend raksasa tanpa UI atau UI palsu tanpa API.
- **Ikuti Tangga Keputusan Ponytail:**
  1. Apakah fitur/abstraksi ini benar-benar dibutuhkan untuk demo MVP sekarang? Jika tidak, tunda ke P1.
  2. Bisa pakai fungsi/komponen yang sudah ada di repo? Pakai itu.
  3. Bisa pakai Web Standard API (`fetch`, `Intl`, `URLSearchParams`) daripada install library baru? Pilih Web Standard.
  4. Tulis kode sejelas dan sesingkat mungkin tanpa wrapper berlebihan.
- **Validasi Cepat Setiap Selesai Slice:**
  - Jalankan `npm run typecheck` (atau `tsc --noEmit`) dan cek build Vite/Wrangler sebelum menandai sprint selesai.

---

## 4. Arah Visual & Aturan Anti-Slop (UI/UX)

Aplikasi ini adalah **alat kerja verifikator instansi (Civic-Tech / GovTech & Enterprise SaaS)** — bukan landing page startup AI generik.

- **Wajib:**
  - Tampilan bersih, tajam, berorientasi produktivitas (*light mode* utama dengan kontras tinggi, tipografi rapi, kepadatan informasi ideal untuk tabel & review dokumen *side-by-side*).
  - Warna status semantik konsisten di seluruh aplikasi:
    - `MS (Memenuhi Syarat)` -> Emerald / Hijau tegas
    - `TMS (Tidak Memenuhi Syarat)` -> Rose / Merah tegas
    - `NEEDS_REVIEW (Perlu Cek Kembali)` -> Amber / Kuning tegas (prioritas visual utama verifikator)
    - `PENDING / PROCESSING` -> Slate / Netral
  - Gunakan Bahasa Indonesia yang formal, ringkas, dan natural untuk operasional instansi (hindari jargon marketing kosong).
- **Dilarang (Anti-Slop):**
  - Dilarang memakai gradasi ungu-biru neon klise, efek glassmorphism berlebihan, kartu metrik palsu tanpa data nyata, atau copywriting ala AI ("Revolusikan masa depan Anda dengan kekuatan AI...").
  - Jangan buat komentar kode yang mengulang hal yang sudah jelas dari nama fungsi/variabel.

---

## 5. Kapan Mengaktifkan AI Skills (`.agents/skills/`)

Sebelum memulai tugas di bawah ini, baca `SKILL.md` yang relevan di `.agents/skills/`:

| Situasi / Tugas | Skill yang Wajib Dibaca |
| :--- | :--- |
| Sebelum merancang atau menulis kode fitur baru (cegah *over-engineering*) | `ponytail`, `rapid-prototype-loop` |
| Sebelum review diff, audit repo, atau melacak utang teknis sebelum demo | `ponytail-review`, `ponytail-audit`, `ponytail-debt` |
| Sebelum membangun halaman UI, layout responsif, copywriting, atau merapikan komentar kode | `antislop`, `antislop-ui`, `antislop-copywriting`, `antislop-layoutmobile`, `antislop-code`, `frontend-design` |
| Saat pengujian fungsional UI di browser lokal | `webapp-testing` |
| Saat konfigurasi `wrangler.jsonc`, `@cloudflare/vite-plugin`, Workers Static Assets, atau deploy | `cloudflare`, `frameworks-on-cloudflare`, `workers-best-practices`, `workers-development`, `wrangler` |
| Saat membuat route, middleware, validasi, atau RPC Hono | `hono` |
| Saat konfigurasi Neon DB, Drizzle migrations, atau edge queries | `neon-postgres` |
| Saat setup Better Auth, email/password, multi-tenant `organization`, atau keamanan sesi | `better-auth-best-practices`, `better-auth-create-auth`, `better-auth-email-password`, `better-auth-organization`, `better-auth-security` |
| Saat menulis prompt, JSON schema, atau logika evaluasi Gemini 2.5 Flash | `doc-verification-ai` |
