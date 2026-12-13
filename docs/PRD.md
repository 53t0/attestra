# Product Requirements Document (PRD) — VerifDok AI

**Versi:** 1.0 (Pre-Implementation / Rapid Prototype)  
**Target:** Kompetisi Hackathon & Prototipe Siap Pakai Instansi (CPNS/PPPK, Beasiswa, HRD, PPDB)  
**Metodologi:** Rapid Prototyping (Vertical Slices)

---

## 1. Latar Belakang & Masalah

Instansi pemerintah (seperti panitia seleksi administrasi CPNS/PPPK), lembaga beasiswa, universitas, dan tim HRD menerima ratusan hingga puluhan ribu berkas pendaftar (KTP, Ijazah, Transkrip Nilai, Sertifikat, Surat Lamaran) dalam rentang waktu singkat.

**Masalah utama saat ini:**
1. **Beban kerja manual ekstrem:** Verifikator harus membuka satu per satu file PDF/JPG, mencocokkan IPK, prodi, tanggal lulus, serta konsistensi nama antar-dokumen.
2. **Rentan human error & inkonsistensi:** Kelelahan verifikator menyebabkan kesalahan penetapan *Memenuhi Syarat (MS)* atau *Tidak Memenuhi Syarat (TMS)*.
3. **Solusi AI generik tidak dipercaya sektor publik:** Sistem AI "kotak hitam" yang langsung memvonis lulus/gugur tanpa penjelasan dan tanpa campur tangan manusia berisiko tinggi menimbulkan sanggahan hukum/administratif.

---

## 2. Solusi & Proposisi Nilai

**VerifDok AI** adalah platform **Multi-Tenant AI Document Verification Co-Pilot** yang:
- Memungkinkan setiap instansi membuat **Program Seleksi** dan **Aturan Verifikasi Dinamis (No-Code Rules)** tanpa menulis kode.
- Mengekstrak dan memverifikasi dokumen pendaftar (PDF/JPG/PNG) menggunakan AI Multimodal (**Gemini 2.5 Flash**) sekaligus memeriksa **konsistensi lintas dokumen** (mis. Nama KTP vs Ijazah vs Transkrip).
- Mengklasifikasikan pendaftar ke dalam **3 status jelas**:
  - `MS` (**Memenuhi Syarat**): Confidence $\ge 85\%$ dan seluruh aturan terpenuhi.
  - `TMS` (**Tidak Memenuhi Syarat**): Pelanggaran aturan objektif dengan confidence tinggi.
  - `NEEDS_REVIEW` (**Perlu Cek Kembali / Human-in-the-Loop**): AI ragu (confidence $< 85\%$), scan buram/miring, perbedaan ejaan minor, atau kasus tepi yang membutuhkan keputusan manusia.
- Menyediakan **Explainable AI + Audit Trail**: setiap keputusan disertai alasan per kriteria, hasil ekstraksi terstruktur, tampilan review dokumen *side-by-side*, serta riwayat override verifikator.

---

## 3. Persona Pengguna

| Persona | Deskripsi | Kebutuhan Utama |
| :--- | :--- | :--- |
| **Admin Instansi** | Kepala panitia seleksi / HR Manager di suatu organisasi | Membuat workspace instansi, membuat program/lowongan, menyusun syarat dokumen & aturan verifikasi, mengundang tim verifikator, export hasil akhir. |
| **Verifikator** | Staf pemeriksa berkas (mis. panitia CPNS) | Melihat daftar pendaftar, memfilter prioritas **Perlu Cek Kembali**, memeriksa dokumen asli berdampingan dengan analisis AI, melakukan Approve/Reject/Override dengan catatan. |
| **Pendaftar (Public)** | Pelamar CPNS / Beasiswa / Lowongan | Mengunggah dokumen melalui tautan publik `/apply/[slug]` tanpa login rumit dan mendapatkan konfirmasi pengiriman. |

---

## 4. Ruang Lingkup Fitur

### A. MVP Hackathon (Wajib Selesai — P0)

#### 1. Multi-Tenant Auth & Workspace
- Registrasi & Login (Email/Password) menggunakan **Better Auth**.
- Buat & ganti **Organization / Instansi** (Workspace Switcher) untuk membuktikan isolasi multi-tenant.
- Role dasar: `owner`/`admin` dan `member` (verifikator).

#### 2. Program Seleksi & Dynamic Rule Builder
- CRUD **Program / Batch Seleksi** (judul, deskripsi, slug publik, status `draft` / `open` / `closed`).
- **Preset Template Cepat (1-Klik):**
  - *Preset Seleksi CPNS/PPPK* (KTP, Ijazah, Transkrip Nilai + aturan IPK min 3.00, kesesuaian prodi, konsistensi nama KTP–Ijazah–Transkrip).
  - *Preset Seleksi Beasiswa* (KTP/KTM, Transkrip, Surat Rekomendasi + aturan IPK min 3.25).
  - *Custom* (bebas tambah dokumen & aturan sendiri).
- Konfigurasi **Document Requirements** (jenis dokumen, wajib/opsional, aturan khusus per dokumen) + **Global Cross-Document Rules** (aturan lintas dokumen).

#### 3. Dual Mode Input Dokumen
- **Mode Admin Upload:** Panitia menambahkan pendaftar baru & mengunggah berkas PDF/JPG/PNG dari dashboard (simulasi berkas hasil unduhan SSCASN).
- **Mode Public Apply Portal (`/apply/[slug]`):** Formulir publik ringan berbasis slug program agar pelamar dapat mengisi nama, nomor registrasi/email, dan mengunggah dokumen yang diminta.
- Validasi & kompresi sisi klien (maks 2 MB/file; format PDF, JPG, PNG, WebP).

#### 4. AI Verification Engine (Gemini 2.5 Flash)
- Trigger verifikasi 1 klik ("Verifikasi dengan AI") atau otomatis setelah upload selesai.
- Mengirim seluruh berkas pendaftar beserta definisi aturan program ke Gemini 2.5 Flash dengan **Structured Output (JSON Schema)**.
- Menghasilkan:
  - `ai_status`: `MS` | `TMS` | `NEEDS_REVIEW`
  - `confidence_score`: `0`–`100`
  - `summary`: ringkasan eksekutif dalam Bahasa Indonesia yang jelas dan objektif
  - `extracted_data`: field penting per dokumen (Nama, NIK/NIM, Prodi, IPK, Tahun Lulus, Universitas, dll.)
  - `rule_evaluations[]`: daftar evaluasi per aturan (`PASS` | `FAIL` | `REVIEW`, skor confidence, bukti/alasan spesifik)
  - `cross_document_checks[]`: hasil pencocokan antar dokumen.

#### 5. Verifikator Side-by-Side Review Workspace (HITL)
- Layout dua kolom responsif:
  - **Kiri:** Document Viewer (tab per dokumen: KTP, Ijazah, Transkrip) dengan preview gambar/PDF, zoom, dan link buka tab baru.
  - **Kanan:** Ringkasan status AI + skor confidence, daftar checklist per aturan (badge hijau/merah/kuning), data terekstrak, dan panel **Keputusan Verifikator**.
- Aksi Verifikator:
  - **Setujui sebagai MS** / **Tetapkan TMS** / **Tandai Perlu Cek Kembali**
  - Kolom catatan wajib saat melakukan *override* keputusan AI.
  - Riwayat **Audit Log** (siapa mengubah apa, dari status apa ke apa, kapan, dan alasannya).

#### 6. Dashboard Analitik & Export Hasil
- Kartu metrik per program: Total Pendaftar, MS, TMS, Perlu Cek Kembali, dan **Estimasi Waktu Verifikasi yang Dihemat** (asumsi manual 5 menit/berkas vs AI).
- Filter cepat berdasarkan status (`ALL`, `NEEDS_REVIEW`, `MS`, `TMS`, `PENDING`) dan pencarian nama/nomor registrasi.
- **Export CSV** berisi rekap nomor registrasi, nama, status AI, confidence, status final verifikator, dan ringkasan alasan.

#### 7. Demo Mode & Zero-Billing Guardrails
- Tombol **"Muat Data Demo (3 Skenario CPNS)"** untuk instansi baru agar juri dapat langsung mencoba skenario `MS`, `TMS`, dan `NEEDS_REVIEW` dalam hitungan detik.
- Rate limit harian per organisasi untuk pemanggilan API AI dan tombol pembersihan file demo.

---

### B. Fitur Lanjutan (P1 — Jika Waktu Memungkinkan)
- **Bulk Upload Multi-Pendaftar** (upload banyak folder/ZIP sekaligus dengan antrean).
- **Export Berita Acara Verifikasi (PDF)** resmi berlogo instansi.
- **Notifikasi Email/Webhook** otomatis ke pendaftar saat status final ditetapkan.
- **Switch Storage ke Cloudflare R2** lewat konfigurasi environment untuk skala produksi.

---

## 5. Kontrak Output AI (JSON Schema)

```json
{
  "overall_status": "MS | TMS | NEEDS_REVIEW",
  "confidence_score": 0,
  "summary": "Ringkasan singkat dan jelas dalam Bahasa Indonesia.",
  "extracted_data": {
    "applicant_name_sources": [
      { "doc_type": "ktp", "value": "MUHAMMAD SYARIF" },
      { "doc_type": "ijazah", "value": "MOHAMMAD SYARIF" }
    ],
    "fields": {
      "nik": "3271xxxxxxxxxxxx",
      "program_studi": "Teknik Informatika",
      "universitas": "Universitas Contoh",
      "ipk": 3.45,
      "tahun_lulus": 2024
    }
  },
  "rule_evaluations": [
    {
      "rule_id": "rule_ipk",
      "rule_title": "IPK Minimal 3.00",
      "doc_type": "transkrip",
      "status": "PASS",
      "confidence": 97,
      "evidence": "Tertulis IPK: 3,45 pada bagian akhir transkrip.",
      "reason": "IPK 3.45 memenuhi batas minimal 3.00."
    }
  ],
  "cross_document_checks": [
    {
      "check_name": "Kesamaan Nama KTP vs Ijazah",
      "status": "REVIEW",
      "confidence": 62,
      "reason": "Perbedaan 1 huruf pada nama depan ('MUHAMMAD' di KTP vs 'MOHAMMAD' di Ijazah)."
    }
  ],
  "quality_warnings": [
    "Scan ijazah sedikit miring namun teks masih dapat dibaca."
  ]
}
```

---

## 6. Skenario Demo Hackathon (3–5 Menit)

1. **Opening (30 detik):** Tunjukkan dashboard Multi-Tenant (Instansi: *BKPSDM Kota Contoh*, Program: *CPNS 2026 - Analis Sistem Informasi*) lengkap dengan Dynamic Rules.
2. **Alur Pelamar / Upload (45 detik):** Buka `/apply/cpns-2026-analis` atau tambah pelamar dari admin, unggah dokumen dummy (KTP, Ijazah, Transkrip), lalu jalankan verifikasi AI.
3. **3 Hasil Nyata (2 menit):**
   - **Pelamar 1 (MS — Hijau, 96%):** Semua kriteria lolos, data terekstrak rapi.
   - **Pelamar 2 (TMS — Merah, 94%):** IPK 2.65 di bawah syarat 3.00 -> alasan langsung terdeteksi otomatis.
   - **Pelamar 3 (Perlu Cek Kembali — Kuning, 64%):** Nama beda 1 huruf antara KTP & Ijazah -> Verifikator buka **Side-by-Side Viewer**, cek dokumen asli, lakukan **Override ke MS** dengan catatan -> masuk **Audit Log**.
4. **Penutup (45 detik):** Tunjukkan statistik waktu yang dihemat, export CSV siap unggah, serta arsitektur hemat biaya (Cloudflare + Neon + Storage Adapter) yang aman untuk dipakai luas.

---

## 7. Kriteria Keberhasilan Prototipe (Definition of Done)

- [ ] Deploy aktif di URL publik Cloudflare Workers (`*.workers.dev`).
- [ ] Alur end-to-end berjalan tanpa error: Register -> Buat Instansi -> Buat Program -> Upload Dokumen -> Verifikasi Gemini AI -> Review Side-by-Side -> Override + Audit Log -> Export CSV.
- [ ] Isolasi multi-tenant teruji (Instansi A tidak bisa mengakses program/pendaftar Instansi B).
- [ ] Seluruh layanan berada pada free tier tanpa kartu kredit (Cloudflare Workers Free, Neon Free, Supabase Storage Free, Gemini Free Tier).
