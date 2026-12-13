# Rapid Prototyping Plan — VerifDok AI

Rencana eksekusi berbasis **Rapid Prototyping (Vertical Slices)**. Setiap sprint menghasilkan aplikasi yang **bisa langsung dijalankan dan diuji end-to-end**, sehingga progres cepat terlihat dan risiko macet di akhir hackathon minimal.

---

## Prinsip Eksekusi

1. **Jangan menunggu seluruh backend sempurna baru membuat UI** — bangun fitur per jalur vertikal (*DB -> API -> UI -> Tes*).
2. **Kunci nilai "WOW" hackathon lebih awal** — di Sprint 3, AI Verification + Review Side-by-Side sudah harus berjalan nyata dengan dokumen asli/dummy.
3. **Verifikasi di setiap akhir sprint** — jalankan typecheck, uji alur di browser lokal (`npm run dev`), dan lakukan audit cepat dengan `ponytail` & `antislop`.

---

## Sprint 0 — Fondasi 1-Repo & Koneksi Infrastruktur
**Tujuan:** Proyek 1-repo React (Vite) + Hono jalan lokal dan terkoneksi ke Neon DB & Supabase Storage.

- [x] Inisialisasi proyek Vite + React + TypeScript + `@cloudflare/vite-plugin` + Hono + Tailwind CSS v4 + shadcn/ui.
- [x] Konfigurasi `wrangler.jsonc` (Workers + Static Assets SPA fallback) dan `.dev.vars.example`.
- [x] Setup Drizzle ORM + `@neondatabase/serverless` (`src/server/db/`).
- [x] Implementasi `StorageService` adapter (`src/server/lib/storage.ts`) untuk Supabase Storage private bucket.
- [x] Endpoint health check `GET /api/health` (verifikasi koneksi DB + konfigurasi env).

**Checkpoint:** `npm run dev` menampilkan halaman awal React dan `GET /api/health` merespons `200 OK` dari Hono.

---

## Sprint 1 — Multi-Tenant Auth & Workspace Instansi
**Tujuan:** User dapat mendaftar, login, membuat instansi/organisasi, dan berpindah tenant.

- [x] Setup **Better Auth** + plugin `organization` pada Drizzle/Neon (`ALL /api/auth/*`).
- [x] Push skema tabel Auth & bisnis awal ke Neon DB (`npx drizzle-kit push`).
- [x] Buat middleware Hono `requireAuth` & `requireOrg` (wajib cek `activeOrganizationId`).
- [x] Buat halaman `/login`, `/register`, onboarding buat Instansi pertama, dan **App Shell** (sidebar/topbar + Workspace Switcher + tombol logout).

**Checkpoint:** Dua akun/instansi berbeda dapat login dan melihat workspace terisolasi.

---

## Sprint 2 — Program Seleksi, Preset CPNS & Dynamic Rule Builder
**Tujuan:** Admin dapat membuat program seleksi dan mengatur dokumen wajib serta kriteria verifikasi tanpa kode.

- [x] Buat preset template di `src/shared/presets.ts`: **CPNS/PPPK**, **Beasiswa**, dan **Custom**.
- [x] API CRUD `/api/programs` (termasuk `documentRequirements` & `globalRules`).
- [x] UI daftar program, form **Buat Program (dengan 1-klik Preset)**, dan **Rule Builder** sederhana (tambah/hapus syarat dokumen & aturan lintas dokumen).
- [x] Tampilkan tombol salin link publik `/apply/[slug]` beserta status buka/tutup pendaftaran.

**Checkpoint:** Admin bisa membuat program "CPNS 2026 - Analis Data" dalam < 15 detik memakai preset dan mengubah syarat IPK/Prodi.

---

## Sprint 3 — Upload Dokumen + Gemini 2.5 Flash AI Engine (Core Value)
**Tujuan:** Dokumen benar-benar terunggah ke Supabase Storage dan diverifikasi oleh Gemini 2.5 Flash menghasilkan JSON terstruktur (`MS` / `TMS` / `NEEDS_REVIEW`).

- [x] Utility kompresi gambar di browser (`src/client/lib/compress.ts`) + validasi $\le 2\text{ MB}$.
- [x] API tambah pendaftar + upload dokumen ke Supabase Storage (`POST /api/programs/:id/applicants` & `/documents`) + guardrail hard-cap storage.
- [x] Implementasi layanan Gemini 2.5 Flash (`src/server/lib/gemini.ts`) dengan `responseSchema` ketat, prompt anti-halusinasi, cross-document check, dan threshold guardrail server.
- [x] API `POST /api/applicants/:id/verify` + tracking `usageQuotas` harian.
- [x] UI daftar pendaftar per program + modal tambah pendaftar & upload berkas + tombol **"Verifikasi AI"**.

**Checkpoint:** Upload KTP + Ijazah + Transkrip -> klik Verifikasi AI -> status, skor confidence, dan alasan per kriteria tersimpan nyata di Neon DB.

---

## Sprint 4 — Side-by-Side Verifikator Workspace (HITL), Audit Log & Public Apply Portal
**Tujuan:** Pengalaman kerja verifikator terasa profesional, akuntabel, dan pelamar bisa mendaftar lewat link publik.

- [x] API detail pendaftar (dengan Signed URL preview 15 menit), `POST /api/applicants/:id/review` (Approve/Reject/Override + `auditLogs`), dan `GET /api/programs/:id/export.csv`.
- [x] **Side-by-Side Review Workspace:** Panel kiri viewer PDF/Gambar dengan tab dokumen & zoom; panel kanan breakdown AI per aturan, cross-document check, panel Override Verifikator, dan timeline Audit Log.
- [x] **Public Apply Portal (`/apply/[slug]`):** Halaman publik bersih untuk pelamar unggah dokumen langsung ke program yang dibuka.
- [x] Tombol **"Hapus File Asli (Privacy Purge)"** untuk mematuhi UU PDP sekaligus menjaga kuota storage.

**Checkpoint:** Verifikator dapat memfilter status `NEEDS_REVIEW`, mengecek berkas berdampingan, melakukan override ke `MS` dengan catatan, dan mengunduh CSV.

---

## Sprint 5 — Demo Kit, Polishing Anti-Slop & Deploy Cloudflare
**Tujuan:** Aplikasi siap dipresentasikan di panggung hackathon dalam kondisi prima.

- [x] Tombol **"Muat Data Demo (3 Skenario CPNS)"** (`MS`, `TMS`, `NEEDS_REVIEW`) agar juri/penguji bisa langsung eksplorasi tanpa harus menyiapkan berkas sendiri.
- [x] Dashboard analitik per program (jumlah MS/TMS/Perlu Cek Kembali + estimasi jam kerja yang dihemat).
- [x] Audit kode (`ponytail-review`) & audit UI/copy (`antislop-ui`, `antislop-copywriting`) — tipe & build bersih tanpa AI slop.
- [x] Deploy produksi ke **Cloudflare Workers** (`npx wrangler deploy`) + set secrets (`wrangler secret put`) + uji end-to-end di URL live.

**Checkpoint:** URL publik Cloudflare Workers live, seluruh 3 skenario demo berjalan mulus, dan seluruh layanan tetap di free tier (\$0).
