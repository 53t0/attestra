# Katalog AI Skills — VerifDok AI (25 Skill Terpasang)

Seluruh skill di bawah ini sudah terpasang di `.agents/skills/` agar otomatis ditemukan oleh Antigravity dan siap dipakai sejak Sprint 0.

---

## 1. Kualitas Kode & Rapid Prototyping (5 Skill)

| Folder Skill (`.agents/skills/`) | Sumber | Fungsi Utama |
| :--- | :--- | :--- |
| `ponytail` | [`DietrichGebert/ponytail`](https://github.com/DietrichGebert/ponytail) | Mode *lazy senior dev* (YAGNI) — mencegah *over-engineering* & kode bertele-tele saat Rapid Prototyping. |
| `ponytail-review` | `DietrichGebert/ponytail` | Review kualitas diff: keamanan, performa, dan memangkas kode yang tidak perlu. |
| `ponytail-audit` | `DietrichGebert/ponytail` | Audit menyeluruh satu repositori menjelang rilis/demo hackathon. |
| `ponytail-debt` | `DietrichGebert/ponytail` | Melacak komentar `shortcut:` sebagai ledger utang teknis yang sengaja ditunda. |
| `rapid-prototype-loop` | Custom Proyek | Prosedur eksekusi *vertical slice* (Zod -> Hono -> React -> Typecheck/Build) khusus VerifDok AI. |

---

## 2. Kualitas UI/UX, Copywriting & Testing (7 Skill)

| Folder Skill (`.agents/skills/`) | Sumber | Fungsi Utama |
| :--- | :--- | :--- |
| `antislop` | [`miqdadbadjuber/anti-slop`](https://github.com/miqdadbadjuber/anti-slop) | Aturan inti penangkal "AI slop" sebelum UI/copy/kode dikirim. |
| `antislop-ui` | `miqdadbadjuber/anti-slop` | Audit visual, warna, komponen, dan tata letak agar tidak terlihat generik. |
| `antislop-copywriting` | `miqdadbadjuber/anti-slop` | Menghapus jargon marketing klise dan menjaga copy Bahasa Indonesia tetap tajam & natural. |
| `antislop-layoutmobile` | `miqdadbadjuber/anti-slop` | Memastikan layout responsif rapi dari desktop (side-by-side verifikator) hingga layar ponsel (public apply portal). |
| `antislop-code` | `miqdadbadjuber/anti-slop` | Menjaga kebersihan komentar kode (hapus komentar repetitif buatan AI). |
| `frontend-design` | [`anthropics/skills`](https://github.com/anthropics/skills) | Panduan estetika intentional, tipografi, dan hierarki visual tingkat produksi. |
| `webapp-testing` | `anthropics/skills` | Panduan pengujian interaktif UI dan verifikasi alur aplikasi lokal. |

---

## 3. Stack Cloudflare Workers + Hono + Neon DB (7 Skill)

| Folder Skill (`.agents/skills/`) | Sumber | Fungsi Utama |
| :--- | :--- | :--- |
| `cloudflare` | [`cloudflare/skills`](https://github.com/cloudflare/skills) | Arsitektur & pemilihan produk Cloudflare serta troubleshooting kode error. |
| `frameworks-on-cloudflare` | `cloudflare/skills` | Pola resmi menjalankan Vite SPA + Hono dalam 1 Worker di Cloudflare. |
| `workers-best-practices` | `cloudflare/skills` | Best practice produksi Cloudflare Workers (bindings, edge runtime, keamanan). |
| `workers-development` | `cloudflare/skills` | Alur dev lokal (`wrangler dev`, `@cloudflare/vite-plugin`), debugging, dan log. |
| `wrangler` | `cloudflare/skills` | Konfigurasi `wrangler.jsonc`, secrets, preview, dan deploy ke Cloudflare. |
| `hono` | [`honojs/skills`](https://github.com/honojs/skills) | Routing, middleware, validasi Zod, error handling, dan RPC client Hono. |
| `neon-postgres` | [`neondatabase/agent-skills`](https://github.com/neondatabase/agent-skills) | Koneksi serverless Postgres (`@neondatabase/serverless`), migrasi Drizzle, dan optimasi Neon. |

---

## 4. Autentikasi & Multi-Tenant Better Auth (5 Skill)

| Folder Skill (`.agents/skills/`) | Sumber | Fungsi Utama |
| :--- | :--- | :--- |
| `better-auth-best-practices` | [`better-auth/skills`](https://github.com/better-auth/skills) | Setup server/client Better Auth, adapter Drizzle, dan manajemen sesi. |
| `better-auth-create-auth` | `better-auth/skills` | Scaffolding autentikasi lengkap di aplikasi TypeScript. |
| `better-auth-email-password` | `better-auth/skills` | Konfigurasi login/register email-password dan keamanan hashing. |
| `better-auth-organization` | `better-auth/skills` | Setup plugin `organization` (multi-tenant instansi, member, role, active org). |
| `better-auth-security` | `better-auth/skills` | Hardening keamanan cookie, CSRF, trusted origins, rate limiting, dan audit auth. |

---

## 5. Domain Khusus Verifikasi Dokumen AI (1 Skill)

| Folder Skill (`.agents/skills/`) | Sumber | Fungsi Utama |
| :--- | :--- | :--- |
| `doc-verification-ai` | Custom Proyek | Prompt engineering anti-halusinasi Gemini 2.5 Flash untuk dokumen Indonesia (KTP, Ijazah, Transkrip), *Structured Output*, cross-document check, dan threshold guardrail `MS`/`TMS`/`NEEDS_REVIEW`. |
