# Technical Architecture — VerifDok AI

Dokumen ini merinci arsitektur teknis 1-repositori **React (Vite) + Hono** di **Cloudflare Workers**, integrasi **Neon DB (Drizzle ORM)**, **Better Auth**, **Supabase Storage (Adapter)**, dan **Gemini 2.5 Flash**.

---

## 1. Struktur 1-Repositori (Monolith Ringan Cloudflare Workers)

```text
verif-dokumen/
├── .agents/
│   └── skills/                 # AI Skills (ponytail, anti-slop, cloudflare, hono, neon, dll.)
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── RAPID_PROTOTYPE_PLAN.md
│   └── SKILLS_CATALOG.md
├── src/
│   ├── client/                 # Frontend React + Vite + Tailwind + shadcn/ui
│   │   ├── components/         # UI components (shadcn + custom domain components)
│   │   ├── features/           # Feature modules (auth, programs, applicants, review, apply)
│   │   ├── lib/                # API client (hono/client RPC), auth client, image compressor
│   │   ├── pages/              # Route pages
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── server/                 # Backend Hono (Cloudflare Worker entry)
│   │   ├── db/                 # Drizzle schema, Neon connection factory, seeders
│   │   ├── lib/                # Better Auth config, StorageService adapter, Gemini service
│   │   ├── middleware/         # Auth guard, org tenant isolation, rate limiter
│   │   ├── routes/             # Hono route modules (programs, applicants, verify, public)
│   │   └── index.ts            # Hono app export (Workers entrypoint)
│   └── shared/                 # Kode & schema Zod yang dipakai bersama client & server
│       ├── schemas.ts          # Zod schemas untuk rules, AI verdict, request/response
│       └── presets.ts          # Preset template CPNS, Beasiswa, Custom
├── drizzle/                    # Generated SQL migrations
├── AGENTS.md
├── drizzle.config.ts
├── package.json
├── tsconfig.json
├── vite.config.ts              # Menggunakan @cloudflare/vite-plugin
└── wrangler.jsonc              # Konfigurasi Cloudflare Workers + Static Assets
```

---

## 2. Routing & Deployment Cloudflare Workers

Menggunakan **`@cloudflare/vite-plugin`** dan **Cloudflare Workers Static Assets**:
- `wrangler.jsonc` menetapkan `main: "./src/server/index.ts"` dan `assets: { not_found_handling: "single-page-application" }`.
- Semua path `/api/*` ditangani langsung oleh **Hono**.
- Path lain (`/`, `/login`, `/dashboard`, `/programs/*`, `/apply/*`) otomatis disajikan sebagai aset statis SPA.
- **Keuntungan:**
  - 1 domain, 1 deploy (`npx wrangler deploy`), 0 konfigurasi CORS.
  - Type-safety penuh client-server via Hono RPC (`hc<AppType>('/api')`) atau skema Zod di `src/shared/`.

---

## 3. Skema Database Neon DB (PostgreSQL + Drizzle ORM)

### Koneksi Edge-Safe
Gunakan `@neondatabase/serverless` (`neon(env.DATABASE_URL)` + `drizzle-orm/neon-http`) agar koneksi stateless dan cepat di Cloudflare Workers tanpa masalah TCP connection pooling.

> [!IMPORTANT]
> Di Cloudflare Workers, **jangan** menginisialisasi koneksi DB/Auth dengan `process.env` di level global modul. Selalu inisialisasi per request menggunakan `c.env` (atau helper `getDb(c.env.DATABASE_URL)`).

### Tabel Inti

1. **Tabel Better Auth (otomatis via CLI/schema Better Auth + plugin `organization`):**
   - `user`, `session`, `account`, `verification`
   - `organization` (`id`, `name`, `slug`, `logo`, `createdAt`, `metadata`)
   - `member` (`id`, `organizationId`, `userId`, `role`, `createdAt`)
   - `invitation`

2. **Tabel Bisnis VerifDok AI:**
   - `programs`:
     - `id` (text/uuid PK)
     - `organizationId` (text FK -> `organization.id`, indexed)
     - `title` (text)
     - `slug` (text, unique)
     - `description` (text)
     - `status` (text: `draft` | `open` | `closed`)
     - `globalRules` (jsonb: array aturan lintas dokumen)
     - `aiConfig` (jsonb: `autoApproveThreshold` default `85`, `autoRejectThreshold` default `85`, `customInstructions`)
     - `createdAt`, `updatedAt`
   - `documentRequirements`:
     - `id` (text/uuid PK)
     - `programId` (text FK -> `programs.id` onDelete cascade)
     - `docType` (text: `ktp` | `ijazah` | `transkrip` | `sertifikat` | `lainnya`)
     - `label` (text)
     - `isRequired` (boolean)
     - `rules` (jsonb: array aturan khusus dokumen ini)
     - `sortOrder` (integer)
   - `applicants`:
     - `id` (text/uuid PK)
     - `organizationId` (text FK -> `organization.id`, indexed)
     - `programId` (text FK -> `programs.id` onDelete cascade, indexed)
     - `registrationNumber` (text)
     - `fullName` (text)
     - `email` (text, nullable)
     - `source` (text: `admin` | `public_portal` | `demo`)
     - `aiStatus` (text: `PENDING` | `PROCESSING` | `MS` | `TMS` | `NEEDS_REVIEW` | `ERROR`)
     - `aiConfidence` (integer, nullable)
     - `finalStatus` (text: `PENDING` | `MS` | `TMS` | `NEEDS_REVIEW`)
     - `createdAt`, `updatedAt`
   - `applicantDocuments`:
     - `id` (text/uuid PK)
     - `organizationId` (text FK -> `organization.id`, indexed)
     - `applicantId` (text FK -> `applicants.id` onDelete cascade, indexed)
     - `requirementId` (text FK -> `documentRequirements.id`)
     - `docType` (text)
     - `fileName` (text)
     - `mimeType` (text)
     - `fileSizeBytes` (integer)
     - `storageProvider` (text: `supabase` | `r2` | `inline_demo`)
     - `storageKey` (text)
     - `expiresAt` (timestamp, nullable — untuk auto-cleanup dokumen demo)
     - `createdAt`
   - `verificationResults`:
     - `id` (text/uuid PK)
     - `organizationId` (text FK -> `organization.id`, indexed)
     - `applicantId` (text FK -> `applicants.id` onDelete cascade, unique per latest run / indexed)
     - `modelName` (text, mis. `gemini-2.5-flash`)
     - `aiStatus` (text: `MS` | `TMS` | `NEEDS_REVIEW`)
     - `confidenceScore` (integer)
     - `summary` (text)
     - `extractedData` (jsonb)
     - `ruleEvaluations` (jsonb)
     - `crossDocumentChecks` (jsonb)
     - `qualityWarnings` (jsonb)
     - `processingMs` (integer)
     - `createdAt`
   - `auditLogs`:
     - `id` (text/uuid PK)
     - `organizationId` (text FK -> `organization.id`, indexed)
     - `applicantId` (text FK -> `applicants.id` onDelete cascade)
     - `actorUserId` (text FK -> `user.id`, nullable untuk aksi sistem/AI)
     - `action` (text: `AI_VERIFIED` | `HUMAN_OVERRIDE` | `HUMAN_APPROVED` | `DOCUMENT_PURGED`)
     - `previousStatus` (text)
     - `newStatus` (text)
     - `note` (text)
     - `createdAt`
   - `usageQuotas`:
     - `id` (text PK, mis. `${organizationId}:${YYYY-MM-DD}`)
     - `organizationId` (text, indexed)
     - `dateKey` (text)
     - `aiCallsCount` (integer)
     - `uploadsCount` (integer)

---

## 4. StorageService Adapter (Supabase Storage -> Siap Pindah ke R2)

Agar bebas kartu kredit & anti-tagihan namun tetap bersih secara arsitektur, semua akses file melewati satu interface di `src/server/lib/storage.ts`:

```ts
export interface StorageService {
  upload(params: {
    key: string;
    body: ArrayBuffer | Uint8Array;
    contentType: string;
  }): Promise<{ key: string }>;
  getSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;
  downloadBytes(key: string): Promise<{ data: ArrayBuffer; contentType: string }>;
  remove(keys: string[]): Promise<void>;
}
```

- **Implementasi MVP:** `SupabaseStorageService` menggunakan **Supabase Storage REST API langsung via `fetch()`** (tanpa perlu SDK berat di Cloudflare Workers, 100% Web Standard!) memakai `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan private bucket `documents`.
- **Guardrail Storage:**
  - Bucket bersifat **private** (bukan public URL permanen) — dokumen hanya diakses lewat **Signed URL berdurasi singkat (15 menit)** yang diverifikasi izin `organizationId`-nya terlebih dahulu di backend Hono.
  - Maks ukuran file **2 MB** per berkas.
  - Hard-cap total penyimpanan yang tercatat di DB (mis. blokir upload baru jika total > **800 MB** dari kuota gratis 1 GB Supabase).
  - Fitur tombol **"Hapus File Asli (Jaga Privasi)"** & pembersihan berkas demo yang kedaluwarsa.

---

## 5. Pipeline AI Verification (Gemini 2.5 Flash)

1. Backend Hono mengambil seluruh `applicantDocuments` milik `applicantId` (tervalidasi `organizationId`), lalu mengunduh byte file dari `StorageService`.
2. Konversi byte ke base64 inline data (aman untuk 1–5 file berukuran $\le 2\text{ MB}$ di Workers) dan kirim ke **Gemini 2.5 Flash REST API** (`generateContent`) dengan:
   - `systemInstruction` ketat: bertindak sebagai verifikator administrasi yang objektif, teliti, berbasis bukti (*evidence-first*), tidak boleh mengarang isi dokumen yang buram/tidak terbaca, dan wajib memilih `NEEDS_REVIEW` bila ada keraguan atau perbedaan ejaan minor.
   - `responseMimeType: "application/json"` + `responseSchema` terstruktur sesuai kontrak PRD.
3. Server melakukan **post-validation dengan Zod** dan menerapkan guardrail threshold:
   - Jika ada `rule_evaluations` atau `cross_document_checks` berstatus `REVIEW`, atau `confidence_score < program.aiConfig.autoApproveThreshold`, maka server memaksa status menjadi `NEEDS_REVIEW` (defense-in-depth, tidak semata percaya klasifikasi LLM).
4. Simpan hasil ke `verificationResults`, update status di `applicants`, tulis `auditLogs`, dan increment `usageQuotas`.

---

## 6. Daftar API Endpoints Hono (`/api/*`)

### Auth & Tenant
- `ALL /api/auth/*` — Better Auth handler (sign-up, sign-in, sign-out, session, organization CRUD & active org switcher).

### Programs & Rules (Authenticated + Active Org Required)
- `GET /api/programs` — Daftar program milik org aktif + ringkasan hitungan status pendaftar.
- `POST /api/programs` — Buat program baru (mendukung `preset: 'cpns' | 'beasiswa' | 'custom'`).
- `GET /api/programs/:id` — Detail program + `documentRequirements`.
- `PATCH /api/programs/:id` — Update info program, global rules, dan document requirements.
- `DELETE /api/programs/:id` — Hapus program beserta file terkait.
- `POST /api/programs/:id/seed-demo` — Buat 3 pendaftar demo skenario (`MS`, `TMS`, `NEEDS_REVIEW`) untuk uji cepat.

### Applicants & Documents (Authenticated + Active Org Required)
- `GET /api/programs/:programId/applicants` — Daftar pendaftar dengan filter `?status=&q=`.
- `POST /api/programs/:programId/applicants` — Tambah pendaftar (multipart upload atau JSON + upload dokumen).
- `GET /api/applicants/:id` — Detail pendaftar, daftar dokumen (dengan signed preview URL 15 menit), hasil evaluasi AI terbaru, dan audit log.
- `POST /api/applicants/:id/documents` — Upload dokumen ke Supabase Storage.
- `POST /api/applicants/:id/verify` — Jalankan verifikasi AI Gemini 2.5 Flash.
- `POST /api/applicants/:id/review` — Keputusan/override manusia (`finalStatus`, `note`) + tulis `auditLogs`.
- `DELETE /api/applicants/:id/documents` — Purge file fisik dari storage (Privacy Mode / bersih-bersih kuota).
- `GET /api/programs/:programId/export.csv` — Download CSV rekap verifikasi.

### Public Apply Portal (Unauthenticated — Rate Limited)
- `GET /api/public/programs/:slug` — Info publik program (hanya jika `status === 'open'`) + daftar dokumen wajib.
- `POST /api/public/programs/:slug/apply` — Pendaftaran + upload dokumen pendaftar dari link publik.

---

## 7. Variabel Environment (`wrangler.jsonc` / `.dev.vars`)

```env
DATABASE_URL=postgresql://...           # Neon DB pooled connection string
BETTER_AUTH_SECRET=...                  # Random 32+ char secret
BETTER_AUTH_URL=http://localhost:5173   # URL aplikasi saat dev/prod
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...           # Hanya di server Worker, JANGAN pernah ke client!
SUPABASE_STORAGE_BUCKET=documents
GEMINI_API_KEY=...                      # Google AI Studio Free Tier key
MAX_DAILY_AI_VERIFICATIONS=20           # Guardrail kuota per organisasi per hari
MAX_STORAGE_TOTAL_MB=800                # Rem darurat di bawah 1 GB Supabase Free
```
