import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Menu,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { AttestraLogo } from "@/client/components/AttestraLogo";
import { LanguageToggle, useI18n } from "@/client/lib/i18n";
import { ThemeToggle } from "@/client/lib/theme";
import { DocumentMeshCanvas } from "./DocumentMeshCanvas";
import {
  BatchFolderVisual,
  DossierScanGraphic,
  InteractiveThresholdWidget,
  type ScenarioId,
} from "./LandingVisuals";

const COPY = {
  en: {
    nav: {
      demo: "Live Verdict Demo",
      workbench: "How It Helps",
      playbooks: "Use Cases",
      privacy: "Privacy & Trust",
      signIn: "Sign In",
      openWorkspace: "Create Workspace",
      mobileMenuLabel: "Toggle navigation menu",
    },
    hero: {
      kicker: "FOR SELECTION COMMITTEES, ADMISSIONS & HR TEAMS",
      title:
        "Stop checking thousands of PDFs by hand. Review only the files that need human judgment.",
      subtitle:
        "Upload applicant folders or share a public submission link. Attestra reads IDs, diplomas, and transcripts together, checks every eligibility rule you write, and flags spelling mismatches or blurry scans for your reviewers.",
      ctaPrimary: "Create Committee Workspace",
      ctaSecondary: "Try Interactive Verdict Demo",
      proofs: [
        "Reads native PDFs & camera scans",
        "Matches names & GPAs across files",
        "Quotes exact text for every ruling",
        "Keeps final authority with your team",
      ],
      stageTitle: "3D Dossier Cross-Check Preview",
      stageMeta: "ID Card + Diploma + Transcript",
      stageChips: [
        { label: "Identity Match", status: "Verified" },
        { label: "Degree Major", status: "Eligible" },
        { label: "Transcript GPA", status: "3.62 / 4.00" },
      ],
    },
    anatomy: {
      heading: "Turn weeks of repetitive file opening into a structured review queue",
      sub: "Instead of opening 3 to 5 PDFs per applicant just to verify basic numbers, your committee focuses its energy where human discretion actually matters.",
      manualTitle: "Without Attestra: Manual File Checking",
      manualPoints: [
        "Reviewers open hundreds of separate PDF tabs to hunt for GPA and graduation dates",
        "Subtle 1-letter name differences between ID cards and diplomas slip through after hours of fatigue",
        "Rejected applicants file appeals, forcing staff to re-open dossiers to find why they failed",
      ],
      engineTitle: "Attestra Verification Filter",
      engineSteps: [
        "Reads all documents in one pass",
        "Compares names, dates & grades",
        "Applies your confidence threshold",
      ],
      outcomeTitle: "Your Committee's Clean Queue",
      outcomes: [
        {
          badge: "PASS / MS",
          desc: "Clear, consistent dossiers ready for final sign-off and CSV export.",
          tone: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
        },
        {
          badge: "NEEDS REVIEW",
          desc: "Minor typos or blurry scans isolated for side-by-side human decision.",
          tone: "bg-amber-500/20 text-amber-200 border-amber-400/30",
        },
        {
          badge: "FAIL / TMS",
          desc: "Clear rule violations backed by quoted text to answer any appeal.",
          tone: "bg-rose-500/20 text-rose-200 border-rose-400/30",
        },
      ],
    },
    inspector: {
      title: "Inspect real document bounding boxes and test a human override",
      subtitle:
        "Select any applicant scenario below. See what gets highlighted on the scanned documents, read the quoted evidence, and test how a reviewer resolves a flagged typo.",
      evidenceLabel: "Quoted Document Text",
      crossLabel: "Cross-Document Comparison",
      auditLabel: "Decision & Audit Trail",
      overrideBtn: "Simulate Human Override: Approve as PASS",
      resetOverrideBtn: "Reset to Flagged State",
      overrideNote:
        "Audit Log #2: Approved by Senior Reviewer. Note: Verified middle-vowel spelling against birth certificate attachment.",
      tabs: [
        {
          id: "review" as ScenarioId,
          label: "NEEDS REVIEW",
          score: "64% Confidence",
          tone: "amber" as const,
          applicant: "Jordan Mercer",
          regNo: "REG-2026-003",
          summary:
            "GPA 3.45 meets the requirement, but a 1-letter spelling difference was found between the National ID ('JORDAN') and Diploma ('JORDEN'). Routed to a human reviewer instead of rejecting automatically.",
          rules: [
            {
              title: "Minimum GPA >= 3.00",
              status: "PASS",
              evidence: "Cumulative GPA: 3.45 / 4.00",
              reason: "3.45 exceeds the required 3.00 minimum.",
            },
            {
              title: "Official Seal & Signature",
              status: "PASS",
              evidence: "University registrar stamp and signature detected",
              reason: "Scan is legible and properly signed.",
            },
          ],
          crossCheck: {
            name: "National ID vs. Diploma Name Spelling",
            status: "REVIEW",
            reason:
              "ID states 'JORDAN MERCER' while Diploma states 'JORDEN MERCER'. Held for human confirmation.",
          },
          auditDefault:
            "Audit Log #1: Flagged for human review (64% confidence) due to 1-letter name discrepancy.",
        },
        {
          id: "ms" as ScenarioId,
          label: "PASS / MS",
          score: "96% Confidence",
          tone: "emerald" as const,
          applicant: "Elena Vance",
          regNo: "REG-2026-001",
          summary:
            "National ID, Bachelor Diploma, and Academic Transcript are clear, consistent, and meet every eligibility rule.",
          rules: [
            {
              title: "Minimum GPA >= 3.00",
              status: "PASS",
              evidence: "Cumulative GPA: 3.62 (Scale 4.00)",
              reason: "3.62 satisfies the 3.00 threshold.",
            },
            {
              title: "Eligible Degree Major",
              status: "PASS",
              evidence: "Bachelor of Science in Computer Science",
              reason: "Matches accepted degree programs.",
            },
          ],
          crossCheck: {
            name: "Cross-Document Identity Match",
            status: "PASS",
            reason:
              "Full name matches across all three documents (academic title B.Sc. normalized).",
          },
          auditDefault:
            "Audit Log #1: Marked PASS (96% confidence). All mandatory rules satisfied.",
        },
        {
          id: "tms" as ScenarioId,
          label: "FAIL / TMS",
          score: "94% Confidence",
          tone: "rose" as const,
          applicant: "Marcus Chen",
          regNo: "REG-2026-002",
          summary:
            "Does not meet program criteria: Cumulative GPA printed on the official transcript (2.65) is below the required 3.00 minimum.",
          rules: [
            {
              title: "Minimum GPA >= 3.00",
              status: "FAIL",
              evidence: "Cumulative GPA: 2.65",
              reason: "2.65 falls below the mandatory 3.00 cutoff.",
            },
            {
              title: "Eligible Degree Major",
              status: "PASS",
              evidence: "Major: Information Systems",
              reason: "Degree major is eligible for this track.",
            },
          ],
          crossCheck: {
            name: "Cross-Document Identity Match",
            status: "PASS",
            reason: "Applicant name is consistent across uploaded files.",
          },
          auditDefault:
            "Audit Log #1: Marked FAIL (94% confidence). Quoted transcript GPA 2.65 < 3.00.",
        },
      ],
    },
    workbench: {
      title: "Built around how real committees collect and screen applications",
      subtitle:
        "Test the confidence slider below or see how bulk applicant folders turn into a clean spreadsheet report.",
      mod1Tag: "Customizable Rules & Guardrails",
      mod1Title:
        "Write your own eligibility rules in plain sentences and control when humans step in",
      mod1Desc:
        "Start from ready-made Civil Service or Scholarship templates, edit criteria in everyday language, and set the exact confidence score required for automatic qualification.",
      mod1Points: [
        "Set rules per document (GPA, major, stamps) and across documents (name & age consistency)",
        "Share a dedicated public upload link (/apply/your-program) that you can open or close in one click",
        "Any file below your confidence threshold is automatically held for human inspection",
      ],
      mod2Tag: "Per-Applicant Bulk Upload & Queue",
      mod2Title:
        "Drop an entire batch folder of applicants and process them in an orderly queue",
      mod2Desc:
        "Already downloaded applicant files from an external portal? Upload a parent folder where each subfolder belongs to one applicant. Attestra groups their ID, diploma, and transcript automatically.",
      mod2Points: [
        "Auto-matches filenames (ID, Diploma, Transcript) to the right document slots",
        "Select specific applicants or verify all pending dossiers in a sequential queue",
        "Download a clean UTF-8 CSV report with final statuses, scores, and decision summaries",
      ],
    },
    playbooks: {
      title: "Ready for high-stakes selection across sectors",
      subtitle:
        "Choose your screening context to see the documents verified and the practical outcome for your team.",
      docsLabel: "Documents Screened",
      checksLabel: "Automated Cross-Checks",
      benefitLabel: "Committee Outcome",
      items: [
        {
          id: "gov",
          tab: "Civil Service (CPNS)",
          headline: "Public-Sector & Civil Service Recruitment",
          docs: ["National ID Card", "Bachelor / Master Diploma", "Academic Transcript", "Accreditation Proof"],
          checks: [
            "Degree linearity against position requirements",
            "Age calculation from ID birth date up to closing date",
            "Exact name consistency across ID and academic records",
          ],
          benefit:
            "Respond to formal applicant appeals in seconds with quoted evidence and a complete reviewer audit log.",
        },
        {
          id: "scholarship",
          tab: "Scholarship Boards",
          headline: "Regional & National Scholarship Foundations",
          docs: ["Student ID Card", "Latest Grade Transcript", "Signed Recommendation Letter", "Enrollment Certificate"],
          checks: [
            "Minimum cumulative GPA (e.g. >= 3.25) normalized across 4.00 scales",
            "Presence of faculty signature and institutional stamp on recommendations",
            "Active student enrollment status verification",
          ],
          benefit:
            "Screen thousands of fellowship applications before committee interviews without adding temporary staff.",
        },
        {
          id: "university",
          tab: "University Admissions",
          headline: "Graduate & Transfer Admissions Offices",
          docs: ["Prior Degree Certificate", "Full Course Transcript", "Language Proficiency Score", "Passport / National ID"],
          checks: [
            "Minimum language certificate score & validity period",
            "Graduation year and degree level confirmation",
            "Cross-check between passport/ID spelling and academic transcripts",
          ],
          benefit:
            "Give admissions officers a single side-by-side screen instead of juggling downloaded PDF attachments.",
        },
        {
          id: "hr",
          tab: "Enterprise HR",
          headline: "Regulated Onboarding & Credential Compliance",
          docs: ["Government ID", "Professional License / Certification", "Degree Proof", "Training Certificates"],
          checks: [
            "License expiration date and holder name match",
            "Mandatory certification presence per job role",
            "Flagging low-resolution or cropped camera photos immediately",
          ],
          benefit:
            "Shorten candidate onboarding turnaround while keeping a clear compliance trail for internal audits.",
        },
      ],
    },
    privacy: {
      title: "Applicant privacy and institutional accountability come first",
      subtitle:
        "Sensitive identity cards and academic records deserve strict boundaries, clear ownership, and full transparency.",
      cards: [
        {
          title: "Isolated Workspace Per Organization",
          desc: "Every agency, university, or department works inside its own isolated workspace. Programs, rules, and applicant files never mix across organizations.",
        },
        {
          title: "Expiring 15-Minute Preview Links",
          desc: "Uploaded documents are never placed on public web URLs. Reviewers view files through temporary 15-minute access links.",
        },
        {
          title: "One-Click Physical File Deletion",
          desc: "Once screening finishes, purge raw ID and diploma files in one click to protect personal data while keeping the written verification record.",
        },
        {
          title: "Complete Reviewer Audit History",
          desc: "Every automated check, human override, mandatory justification note, and file purge is logged with who did it and when.",
        },
      ],
    },
    cta: {
      title: "Screen your next applicant batch with clarity and confidence",
      subtitle:
        "Open your organization workspace in under a minute, load the 3-scenario demo kit, or test with your own PDF and image dossiers.",
      primary: "Create Committee Workspace",
      secondary: "Sign In to Existing Workspace",
    },
    footer: {
      tagline:
        "Document verification workbench that helps selection committees screen faster while keeping humans in charge of every edge case.",
      benefitsTitle: "What You Gain",
      benefits: [
        "Cut hours of manual PDF tab-switching",
        "Catch cross-document typos without auto-rejecting",
        "Answer applicant appeals with quoted evidence",
        "Purge sensitive identity files after review",
      ],
      exploreTitle: "On This Page",
      accessTitle: "Workspace & Preferences",
      rights: "Designed for transparent, human-in-the-loop document screening.",
    },
  },
  id: {
    nav: {
      demo: "Simulasi Verifikasi",
      workbench: "Manfaat Utama",
      playbooks: "Sektor Pengguna",
      privacy: "Privasi & Akuntabilitas",
      signIn: "Masuk",
      openWorkspace: "Buat Workspace",
      mobileMenuLabel: "Buka menu navigasi",
    },
    hero: {
      kicker: "UNTUK PANITIA SELEKSI INSTANSI, BEASISWA & TIM REKRUTMEN",
      title:
        "Berhenti membuka ribuan PDF satu per satu. Fokuskan verifikator hanya pada berkas yang meragukan.",
      subtitle:
        "Unggah folder berkas pelamar sekaligus atau bagikan tautan pendaftaran publik. Attestra membaca KTP, ijazah, dan transkrip secara bersamaan, memeriksa setiap syarat yang Anda tulis, serta menandai salah ketik nama atau scan buram untuk ditinjau manusia.",
      ctaPrimary: "Buat Workspace Panitia",
      ctaSecondary: "Coba Simulasi Dokumen",
      proofs: [
        "Membaca PDF asli & foto kamera",
        "Mencocokkan nama & IPK antar berkas",
        "Mengutip teks bukti di tiap keputusan",
        "Keputusan akhir tetap di tangan panitia",
      ],
      stageTitle: "Pratinjau Pemindaian Berkas 3D",
      stageMeta: "KTP + Ijazah + Transkrip",
      stageChips: [
        { label: "Kecocokan Nama", status: "Terverifikasi" },
        { label: "Program Studi", status: "Sesuai Syarat" },
        { label: "IPK Transkrip", status: "3,62 / 4,00" },
      ],
    },
    anatomy: {
      heading: "Ubah berminggu-minggu pengecekan manual menjadi antrean kerja yang rapi",
      sub: "Daripada membuka 3 sampai 5 PDF per pelamar hanya untuk mencari angka IPK, tim verifikator cukup memeriksa berkas yang benar-benar butuh pertimbangan manusia.",
      manualTitle: "Tanpa Attestra: Cek Berkas Manual",
      manualPoints: [
        "Verifikator membuka ratusan tab PDF terpisah untuk mencari IPK dan tahun lulus",
        "Perbedaan 1 huruf nama antara KTP dan Ijazah rawan terlewat saat mata lelah",
        "Saat masa sanggah tiba, panitia harus membongkar ulang berkas untuk mencari alasan TMS",
      ],
      engineTitle: "Penyaring Verifikasi Attestra",
      engineSteps: [
        "Membaca seluruh berkas sekaligus",
        "Membandingkan nama, usia & nilai",
        "Menerapkan ambang batas keyakinan",
      ],
      outcomeTitle: "Antrean Bersih untuk Panitia",
      outcomes: [
        {
          badge: "MS (MEMENUHI SYARAT)",
          desc: "Berkas jelas dan konsisten, siap disahkan dan diunduh ke laporan CSV.",
          tone: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
        },
        {
          badge: "PERLU CEK KEMBALI",
          desc: "Beda ejaan tipis atau scan buram dipisahkan khusus untuk keputusan verifikator.",
          tone: "bg-amber-500/20 text-amber-200 border-amber-400/30",
        },
        {
          badge: "TMS (TIDAK MEMENUHI)",
          desc: "Pelanggaran syarat jelas beserta kutipan bukti untuk menjawab masa sanggah.",
          tone: "bg-rose-500/20 text-rose-200 border-rose-400/30",
        },
      ],
    },
    inspector: {
      title: "Lihat langsung penanda pada dokumen dan uji fitur Override Verifikator",
      subtitle:
        "Pilih salah satu skenario pelamar di bawah. Perhatikan bagian dokumen yang ditandai, baca kutipan buktinya, dan coba tombol Override pada kasus ejaan nama.",
      evidenceLabel: "Kutipan Teks Dokumen",
      crossLabel: "Perbandingan Lintas Dokumen",
      auditLabel: "Keputusan & Riwayat Audit",
      overrideBtn: "Simulasikan Override Manusia: Setujui sebagai MS",
      resetOverrideBtn: "Kembalikan ke Status Perlu Cek",
      overrideNote:
        "Audit Log #2: Disetujui oleh Verifikator Senior. Catatan: Ejaan nama telah dikonfirmasi sesuai akta kelahiran terlampir.",
      tabs: [
        {
          id: "review" as ScenarioId,
          label: "PERLU CEK KEMBALI",
          score: "Keyakinan 64%",
          tone: "amber" as const,
          applicant: "Fajar Pratama",
          regNo: "REG-2026-003",
          summary:
            "IPK 3,45 memenuhi syarat, namun ditemukan perbedaan ejaan antara KTP ('FAJAR') dan Ijazah ('FADJAR'). Sistem menahan penolakan otomatis dan menyerahkannya ke verifikator.",
          rules: [
            {
              title: "IPK Minimal >= 3,00",
              status: "PASS",
              evidence: "IPK Kumulatif: 3,45 / 4,00",
              reason: "3,45 melampaui batas minimal 3,00.",
            },
            {
              title: "Stempel & Tanda Tangan Resmi",
              status: "PASS",
              evidence: "Stempel basah dan tanda tangan pejabat terdeteksi",
              reason: "Scan terbaca jelas dan sah.",
            },
          ],
          crossCheck: {
            name: "Kesamaan Ejaan Nama KTP vs Ijazah",
            status: "REVIEW",
            reason:
              "KTP tertulis 'FAJAR PRATAMA' sedangkan Ijazah tertulis 'FADJAR PRATAMA'. Menunggu konfirmasi verifikator.",
          },
          auditDefault:
            "Audit Log #1: Ditandai Perlu Cek Kembali (keyakinan 64%) karena perbedaan ejaan nama.",
        },
        {
          id: "ms" as ScenarioId,
          label: "MS (MEMENUHI SYARAT)",
          score: "Keyakinan 96%",
          tone: "emerald" as const,
          applicant: "Elena Vance",
          regNo: "REG-2026-001",
          summary:
            "KTP, Ijazah Sarjana, dan Transkrip Nilai terbaca tajam, konsisten, serta memenuhi seluruh persyaratan program.",
          rules: [
            {
              title: "IPK Minimal >= 3,00",
              status: "PASS",
              evidence: "IPK Kumulatif: 3,62 (Skala 4,00)",
              reason: "3,62 memenuhi ambang minimal 3,00.",
            },
            {
              title: "Program Studi Sesuai Formasi",
              status: "PASS",
              evidence: "Sarjana Teknik Informatika",
              reason: "Sesuai dengan daftar program studi yang diterima.",
            },
          ],
          crossCheck: {
            name: "Konsistensi Identitas Lintas Dokumen",
            status: "PASS",
            reason:
              "Nama lengkap sama di ketiga dokumen (gelar akademik dinormalisasi otomatis).",
          },
          auditDefault:
            "Audit Log #1: Ditetapkan MS (keyakinan 96%). Seluruh syarat wajib terpenuhi.",
        },
        {
          id: "tms" as ScenarioId,
          label: "TMS (TIDAK MEMENUHI)",
          score: "Keyakinan 94%",
          tone: "rose" as const,
          applicant: "Marcus Chen",
          regNo: "REG-2026-002",
          summary:
            "Tidak memenuhi syarat administrasi: IPK kumulatif pada transkrip resmi (2,65) berada di bawah batas minimal 3,00.",
          rules: [
            {
              title: "IPK Minimal >= 3,00",
              status: "FAIL",
              evidence: "IPK Kumulatif: 2,65",
              reason: "2,65 lebih rendah dari syarat wajib 3,00.",
            },
            {
              title: "Program Studi Sesuai Formasi",
              status: "PASS",
              evidence: "Program Studi: Sistem Informasi",
              reason: "Program studi termasuk dalam kualifikasi yang diterima.",
            },
          ],
          crossCheck: {
            name: "Konsistensi Identitas Lintas Dokumen",
            status: "PASS",
            reason: "Nama pelamar konsisten di seluruh berkas.",
          },
          auditDefault:
            "Audit Log #1: Ditetapkan TMS (keyakinan 94%). Kutipan IPK transkrip 2,65 < 3,00.",
        },
      ],
    },
    workbench: {
      title: "Dirancang mengikuti cara kerja nyata panitia seleksi di lapangan",
      subtitle:
        "Geser simulator ambang keyakinan di bawah atau lihat bagaimana folder berkas pelamar berubah menjadi rekap CSV siap pakai.",
      mod1Tag: "Aturan Fleksibel Tanpa Kode",
      mod1Title:
        "Tulis syarat kelulusan dalam kalimat biasa dan kendalikan kapan manusia harus memeriksa",
      mod1Desc:
        "Mulai cepat dari template CPNS atau Beasiswa, ubah kriteria dengan bahasa sehari-hari, dan tentukan batas skor keyakinan untuk kelulusan otomatis.",
      mod1Points: [
        "Atur syarat per dokumen (IPK, prodi, stempel) maupun lintas dokumen (kesamaan nama & batas usia)",
        "Bagikan tautan unggah publik (/apply/program-anda) yang bisa dibuka atau ditutup kapan saja",
        "Setiap berkas di bawah ambang keyakinan otomatis ditahan ke antrean Perlu Cek Kembali",
      ],
      mod2Tag: "Unggah Folder Per Pelamar & Antrean",
      mod2Title:
        "Unggah satu folder berisi banyak pelamar dan proses rapi lewat antrean",
      mod2Desc:
        "Sudah mengunduh tumpukan berkas dari portal pendaftaran? Pilih satu folder utama yang berisi subfolder per pelamar. Attestra otomatis mengelompokkan KTP, ijazah, dan transkrip tiap orang.",
      mod2Points: [
        "Mencocokkan nama file (KTP, Ijazah, Transkrip) ke slot dokumen secara otomatis",
        "Pilih pelamar tertentu atau jalankan verifikasi untuk semua berkas pending secara berurutan",
        "Unduh laporan CSV rapi berisi status akhir, skor keyakinan, dan ringkasan alasan",
      ],
    },
    playbooks: {
      title: "Siap digunakan di berbagai sektor seleksi",
      subtitle:
        "Pilih jenis seleksi untuk melihat dokumen yang diperiksa serta manfaat langsungnya bagi tim Anda.",
      docsLabel: "Dokumen yang Diperiksa",
      checksLabel: "Pengecekan Silang Otomatis",
      benefitLabel: "Manfaat bagi Panitia",
      items: [
        {
          id: "gov",
          tab: "Seleksi CPNS & Instansi",
          headline: "Seleksi Administrasi CPNS, PPPK & Rekrutmen Publik",
          docs: ["KTP Elektronik", "Ijazah S1 / D4", "Transkrip Nilai", "Bukti Akreditasi"],
          checks: [
            "Kesesuaian linearitas program studi terhadap formasi jabatan",
            "Perhitungan usia dari tanggal lahir KTP terhadap batas penutupan",
            "Kecocokan ejaan nama antara KTP, ijazah, dan transkrip",
          ],
          benefit:
            "Jawab sanggahan pelamar dalam hitungan detik berkat kutipan bukti teks dan riwayat audit verifikator.",
        },
        {
          id: "scholarship",
          tab: "Panitia Beasiswa",
          headline: "Lembaga Beasiswa Daerah, Nasional & Yayasan",
          docs: ["Kartu Tanda Mahasiswa", "Transkrip Terakhir", "Surat Rekomendasi", "Surat Aktif Kuliah"],
          checks: [
            "Batas IPK minimal (mis. >= 3,25) yang dinormalisasi dari format koma atau titik",
            "Keberadaan tanda tangan dan stempel resmi pada surat rekomendasi",
            "Validasi status mahasiswa aktif sesuai periode pendaftaran",
          ],
          benefit:
            "Saring ribuan pendaftar beasiswa tepat waktu sebelum tahap wawancara tanpa perlu menambah staf sementara.",
        },
        {
          id: "university",
          tab: "Admisi Kampus",
          headline: "Penerimaan Mahasiswa Baru, Pascasarjana & Alih Jenjang",
          docs: ["Ijazah Pendidikan Sebelumnya", "Transkrip Lengkap", "Sertifikat Bahasa", "KTP / Paspor"],
          checks: [
            "Skor minimal sertifikat bahasa (TOEFL/IELTS) beserta masa berlakunya",
            "Konfirmasi jenjang kelulusan dan tahun terbit ijazah",
            "Pencocokan penulisan nama antara identitas resmi dan dokumen akademik",
          ],
          benefit:
            "Tim admisi cukup meninjau berkas dalam satu layar berdampingan tanpa berpindah-pindah aplikasi PDF.",
        },
        {
          id: "hr",
          tab: "HRD Perusahaan",
          headline: "Onboarding Karyawan & Kepatuhan Lisensi Profesi",
          docs: ["Kartu Identitas", "Sertifikat / STR Profesi", "Ijazah Terakhir", "Sertifikat Pelatihan"],
          checks: [
            "Masa berlaku lisensi profesi dan kecocokan nama pemegang sertifikat",
            "Kelengkapan dokumen wajib sesuai posisi pekerjaan",
            "Deteksi dini foto dokumen yang terpotong atau terlalu buram",
          ],
          benefit:
            "Percepat proses administrasi kandidat baru sekaligus menjaga jejak kepatuhan untuk audit internal.",
        },
      ],
    },
    privacy: {
      title: "Privasi data pelamar dan akuntabilitas keputusan sebagai prioritas",
      subtitle:
        "Dokumen sensitif seperti KTP dan ijazah dikelola dengan batas akses ketat serta jejak keputusan yang transparan.",
      cards: [
        {
          title: "Workspace Terpisah untuk Tiap Instansi",
          desc: "Setiap instansi, universitas, atau divisi bekerja di ruang kerja masing-masing. Data program, aturan, dan berkas pelamar tidak pernah tercampur.",
        },
        {
          title: "Tautan Pratinjau Sementara 15 Menit",
          desc: "Berkas pelamar tidak pernah dibuka sebagai tautan publik bebas. Verifikator mengakses pratinjau melalui tautan berbatas waktu 15 menit.",
        },
        {
          title: "Hapus Berkas Fisik Sekali Klik",
          desc: "Setelah seleksi selesai, hapus file KTP dan ijazah asli dalam satu klik demi perlindungan data pribadi, sementara catatan hasil verifikasi tetap aman.",
        },
        {
          title: "Riwayat Audit Lengkap & Terlacak",
          desc: "Setiap pemeriksaan otomatis, perubahan keputusan oleh manusia, alasan wajib, hingga penghapusan file tercatat jelas beserta waktu dan pelakunya.",
        },
      ],
    },
    cta: {
      title: "Selesaikan seleksi berkas berikutnya dengan cepat dan dapat dipertanggungjawabkan",
      subtitle:
        "Buat workspace panitia dalam semenit, coba 3 skenario demo siap pakai, atau langsung uji dengan berkas PDF dan scan milik Anda.",
      primary: "Buat Workspace Panitia",
      secondary: "Masuk ke Workspace",
    },
    footer: {
      tagline:
        "Meja kerja verifikasi dokumen yang membantu panitia menyaring berkas lebih cepat, dengan kendali akhir tetap di tangan manusia.",
      benefitsTitle: "Manfaat bagi Tim Anda",
      benefits: [
        "Hemat berjam-jam waktu membuka file PDF manual",
        "Tangkap salah ketik nama antar berkas tanpa salah tolak",
        "Hadapi masa sanggah dengan kutipan bukti nyata",
        "Hapus file identitas sensitif kapan saja setelah selesai",
      ],
      exploreTitle: "Navigasi Halaman",
      accessTitle: "Akses & Tampilan",
      rights:
        "Dirancang untuk seleksi administrasi yang transparan, cepat, dan akuntabel.",
    },
  },
} as const;

function PrivacyIllustration({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="4" y="6" width="14" height="28" rx="3" className="fill-teal-700/15 stroke-teal-700 dark:stroke-teal-400" strokeWidth="1.8" />
        <rect x="22" y="6" width="14" height="28" rx="3" className="fill-slate-200/70 stroke-slate-500 dark:fill-slate-800 dark:stroke-slate-400" strokeWidth="1.8" />
        <line x1="20" y1="4" x2="20" y2="36" className="stroke-teal-700 dark:stroke-teal-400" strokeWidth="1.5" strokeDasharray="3 2" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <circle cx="20" cy="20" r="14" className="fill-teal-700/15 stroke-teal-700 dark:stroke-teal-400" strokeWidth="1.8" />
        <path d="M20 12V20L25 23" className="stroke-teal-700 dark:stroke-teal-400" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (index === 2) {
    return (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="9" y="7" width="22" height="26" rx="3" className="fill-teal-700/15 stroke-teal-700 dark:stroke-teal-400" strokeWidth="1.8" />
        <path d="M15 17H25M15 22H21" className="stroke-teal-700 dark:stroke-teal-400" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="28" cy="28" r="6" className="fill-emerald-600" />
        <path d="M25.8 28L27.3 29.5L30.4 26.5" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="7" y="8" width="26" height="24" rx="3" className="fill-teal-700/15 stroke-teal-700 dark:stroke-teal-400" strokeWidth="1.8" />
      <circle cx="14" cy="16" r="2" className="fill-teal-700 dark:fill-teal-400" />
      <circle cx="14" cy="24" r="2" className="fill-teal-700 dark:fill-teal-400" />
      <path d="M19 16H28M19 24H26" className="stroke-teal-700 dark:stroke-teal-400" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function LandingPage({ onOpenAuth }: { onOpenAuth: () => void }) {
  const { locale } = useI18n();
  const t = COPY[locale];

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeTabId, setActiveTabId] = useState<ScenarioId>("review");
  const [reviewOverridden, setReviewOverridden] = useState(false);
  const [activePlaybookId, setActivePlaybookId] = useState<string>("gov");

  const activeCase =
    t.inspector.tabs.find((tab) => tab.id === activeTabId) ??
    t.inspector.tabs[0];

  const isOverriddenNow = activeCase.id === "review" && reviewOverridden;

  const activePlaybook =
    t.playbooks.items.find((p) => p.id === activePlaybookId) ??
    t.playbooks.items[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Sticky Navbar with Working Mobile Drawer */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#top" className="flex items-center">
            <AttestraLogo size={30} />
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href="#verdict-demo"
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {t.nav.demo}
            </a>
            <a
              href="#workbench"
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {t.nav.workbench}
            </a>
            <a
              href="#playbooks"
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {t.nav.playbooks}
            </a>
            <a
              href="#privacy"
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {t.nav.privacy}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageToggle />
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden sm:inline-flex items-center rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              {t.nav.signIn}
            </button>
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden sm:inline-flex items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors"
            >
              {t.nav.openWorkspace}
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-expanded={mobileNavOpen}
              aria-label={t.nav.mobileMenuLabel}
              className="inline-flex md:hidden min-h-[44px] items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {mobileNavOpen ? (
                <X aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Menu aria-hidden="true" className="h-4 w-4" />
              )}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <div className="flex flex-col space-y-1 text-sm font-medium text-slate-700 dark:text-slate-200">
              <a
                href="#verdict-demo"
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center rounded px-2.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {t.nav.demo}
              </a>
              <a
                href="#workbench"
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center rounded px-2.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {t.nav.workbench}
              </a>
              <a
                href="#playbooks"
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center rounded px-2.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {t.nav.playbooks}
              </a>
              <a
                href="#privacy"
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center rounded px-2.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {t.nav.privacy}
              </a>
            </div>
            <div className="flex gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex-1 min-h-[44px] rounded-md border border-slate-300 py-2 text-sm font-medium text-slate-800 dark:border-slate-700 dark:text-slate-200"
              >
                {t.nav.signIn}
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex-1 min-h-[44px] rounded-md bg-teal-700 py-2 text-sm font-semibold text-white"
              >
                {t.nav.openWorkspace}
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="top">
        {/* Section 1: Editorial Hero + Realistic 3D Dossier Scanner */}
        <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold tracking-wider text-teal-800 dark:text-teal-400">
                {t.hero.kicker}
              </p>

              <h1 className="font-editorial text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-[46px] lg:leading-[1.12]">
                {t.hero.title}
              </h1>

              <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                {t.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors"
                >
                  {t.hero.ctaPrimary}
                </button>
                <a
                  href="#verdict-demo"
                  className="inline-flex min-h-[44px] items-center rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  {t.hero.ctaSecondary}
                </a>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
                {t.hero.proofs.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm dark:border-slate-800 dark:bg-slate-950">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <span className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2 w-2 rounded-full bg-emerald-500"
                    />
                    {t.hero.stageTitle}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {t.hero.stageMeta}
                  </span>
                </div>

                <div className="px-2 pt-2">
                  <DocumentMeshCanvas />
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  {t.hero.stageChips.map((chip) => (
                    <div
                      key={chip.label}
                      className="rounded-md border border-slate-100 bg-slate-50 px-2.5 py-2 dark:border-slate-800 dark:bg-slate-800/70"
                    >
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {chip.label}
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 truncate">
                        {chip.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: High-Contrast Dark Teal Visual Pipeline Transformation */}
        <section className="bg-teal-950 text-white py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="font-editorial text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {t.anatomy.heading}
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-teal-100/85">
                {t.anatomy.sub}
              </p>
            </div>

            <div className="mt-10 grid items-stretch gap-6 md:grid-cols-2 lg:grid-cols-12">
              {/* Left: Manual Pain */}
              <div className="lg:col-span-4 rounded-xl border border-teal-800/80 bg-teal-900/40 p-5 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                    {t.anatomy.manualTitle}
                  </div>
                  <ul className="mt-4 space-y-3 text-sm text-teal-50/90">
                    {t.anatomy.manualPoints.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5">
                        <X
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-rose-400 mt-0.5"
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Center: Visual Filter Engine Node */}
              <div className="lg:col-span-3 rounded-xl border border-teal-500/40 bg-teal-900/80 p-5 flex flex-col justify-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-500/20 border border-teal-400/40">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 6H20M7 12H17M10 18H14"
                      stroke="#5EEAD4"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <div className="mt-3 text-center text-sm font-semibold text-white">
                  {t.anatomy.engineTitle}
                </div>
                <ol className="mt-4 space-y-2 text-xs text-teal-100/90">
                  {t.anatomy.engineSteps.map((st, idx) => (
                    <li
                      key={st}
                      className="rounded-md bg-teal-950/70 border border-teal-800 px-3 py-2 flex items-center gap-2"
                    >
                      <span className="font-mono font-bold text-teal-300">
                        {idx + 1}.
                      </span>
                      <span>{st}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Right: 3 Structured Verdict Lanes */}
              <div className="md:col-span-2 lg:col-span-5 rounded-xl border border-teal-800/80 bg-teal-900/40 p-5 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-teal-200">
                  {t.anatomy.outcomeTitle}
                </div>
                {t.anatomy.outcomes.map((out) => (
                  <div
                    key={out.badge}
                    className={`rounded-lg border p-3.5 ${out.tone}`}
                  >
                    <div className="font-mono text-xs font-bold">
                      {out.badge}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-white/90">
                      {out.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Interactive Document Bounding-Box & Human Override Demo */}
        <section
          id="verdict-demo"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24"
        >
          <div className="max-w-2xl">
            <h2 className="font-editorial text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t.inspector.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {t.inspector.subtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={t.nav.demo}
            className="mt-8 flex flex-wrap gap-2.5"
          >
            {t.inspector.tabs.map((tab) => {
              const selected = tab.id === activeCase.id;
              const activeStyle =
                tab.tone === "emerald"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200"
                  : tab.tone === "amber"
                    ? "border-amber-600 bg-amber-50 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200"
                    : "border-rose-600 bg-rose-50 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200";

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveTabId(tab.id);
                    setReviewOverridden(false);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? activeStyle
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono font-normal opacity-80">
                    ({tab.score})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 grid gap-6 rounded-2xl border border-slate-200 bg-slate-100/80 p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900/70 lg:grid-cols-12">
            {/* Left Column: Visual Simulated Document Scans with Bounding Boxes */}
            <div className="lg:col-span-5">
              <DossierScanGraphic
                scenario={activeCase.id}
                overridden={isOverriddenNow}
              />
            </div>

            {/* Right Column: Evidence Quotes + Live Human Override Action */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                  <div>
                    <div className="text-base font-semibold text-slate-900 dark:text-white">
                      {activeCase.applicant}
                    </div>
                    <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {activeCase.regNo}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold ${
                      isOverriddenNow || activeCase.tone === "emerald"
                        ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                        : activeCase.tone === "amber"
                          ? "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-300"
                    }`}
                  >
                    {isOverriddenNow || activeCase.tone === "emerald" ? (
                      <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                    ) : activeCase.tone === "amber" ? (
                      <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle aria-hidden="true" className="h-3.5 w-3.5" />
                    )}
                    {isOverriddenNow ? "PASS (HUMAN OVERRIDE)" : activeCase.label}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {activeCase.summary}
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  {activeCase.rules.map((rule) => (
                    <div
                      key={rule.title}
                      className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {rule.title}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-semibold ${
                            rule.status === "PASS"
                              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                          }`}
                        >
                          {rule.status}
                        </span>
                      </div>
                      <p className="mt-1.5 text-slate-600 dark:text-slate-300">
                        {rule.reason}
                      </p>
                      <div className="mt-2 rounded bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {t.inspector.evidenceLabel}: &ldquo;{rule.evidence}&rdquo;
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {t.inspector.crossLabel}: {activeCase.crossCheck.name}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-semibold ${
                        activeCase.crossCheck.status === "PASS" || isOverriddenNow
                          ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {isOverriddenNow ? "RESOLVED" : activeCase.crossCheck.status}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {activeCase.crossCheck.reason}
                  </p>
                </div>
              </div>

              {/* Audit Trail & Interactive Override Button */}
              <div className="rounded-lg border border-teal-200 bg-white p-4 dark:border-teal-900 dark:bg-slate-900 space-y-2.5">
                <div className="text-xs font-semibold text-teal-900 dark:text-teal-300">
                  {t.inspector.auditLabel}
                </div>
                <div className="space-y-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  <div>{activeCase.auditDefault}</div>
                  {isOverriddenNow && (
                    <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {t.inspector.overrideNote}
                    </div>
                  )}
                </div>

                {activeCase.id === "review" && (
                  <div className="pt-1">
                    {!reviewOverridden ? (
                      <button
                        type="button"
                        onClick={() => setReviewOverridden(true)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors"
                      >
                        <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                        {t.inspector.overrideBtn}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReviewOverridden(false)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <RotateCcw aria-hidden="true" className="h-3 w-3" />
                        {t.inspector.resetOverrideBtn}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Two Alternating Interactive Workbench Showcases */}
        <section
          id="workbench"
          className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900 lg:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-16">
            <div className="max-w-2xl">
              <h2 className="font-editorial text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {t.workbench.title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t.workbench.subtitle}
              </p>
            </div>

            {/* Module 1: Text Left + Interactive Threshold Slider Right */}
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-4">
                <span className="inline-block rounded bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  {t.workbench.mod1Tag}
                </span>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white sm:text-2xl">
                  {t.workbench.mod1Title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {t.workbench.mod1Desc}
                </p>
                <ul className="space-y-2.5 pt-1 text-sm text-slate-700 dark:text-slate-200">
                  {t.workbench.mod1Points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5">
                      <Check
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400 mt-0.5"
                      />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-6">
                <InteractiveThresholdWidget />
              </div>
            </div>

            {/* Module 2: Batch Folder Visual Left + Text Right */}
            <div className="grid items-center gap-10 border-t border-slate-100 pt-14 dark:border-slate-800 lg:grid-cols-12">
              <div className="order-2 lg:order-1 lg:col-span-6">
                <BatchFolderVisual />
              </div>

              <div className="order-1 lg:order-2 lg:col-span-6 space-y-4">
                <span className="inline-block rounded bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  {t.workbench.mod2Tag}
                </span>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white sm:text-2xl">
                  {t.workbench.mod2Title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {t.workbench.mod2Desc}
                </p>
                <ul className="space-y-2.5 pt-1 text-sm text-slate-700 dark:text-slate-200">
                  {t.workbench.mod2Points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5">
                      <Check
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400 mt-0.5"
                      />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Interactive Sector Playbook Switcher */}
        <section
          id="playbooks"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24"
        >
          <div className="max-w-2xl">
            <h2 className="font-editorial text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {t.playbooks.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {t.playbooks.subtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={t.nav.playbooks}
            className="mt-8 flex flex-wrap gap-2"
          >
            {t.playbooks.items.map((item) => {
              const active = item.id === activePlaybook.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActivePlaybookId(item.id)}
                  className={`min-h-[44px] rounded-md px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-teal-700 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {item.tab}
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              {activePlaybook.headline}
            </h3>

            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.playbooks.docsLabel}
                </div>
                <div className="flex flex-wrap gap-2">
                  {activePlaybook.docs.map((doc) => (
                    <span
                      key={doc}
                      className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {doc}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.playbooks.checksLabel}
                </div>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
                  {activePlaybook.checks.map((ck) => (
                    <li key={ck} className="flex items-start gap-2">
                      <Check
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400 mt-0.5"
                      />
                      <span>{ck}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="md:col-span-2 lg:col-span-3 rounded-xl border border-teal-200 bg-teal-50/60 p-4 dark:border-teal-900 dark:bg-teal-950/40">
                <div className="text-xs font-semibold uppercase tracking-wider text-teal-900 dark:text-teal-300">
                  {t.playbooks.benefitLabel}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {activePlaybook.benefit}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: Privacy & Institutional Accountability (Custom SVG Emblems, Zero Tech Jargon) */}
        <section
          id="privacy"
          className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900 lg:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="font-editorial text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {t.privacy.title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t.privacy.subtitle}
              </p>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {t.privacy.cards.map((card, idx) => (
                <div
                  key={card.title}
                  className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="shrink-0">
                    <PrivacyIllustration index={idx} />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {card.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 7: Closing Conversion Callout */}
        <section className="bg-teal-900 text-white py-14">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="font-editorial text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {t.cta.title}
              </h2>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-teal-100/90">
                {t.cta.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex min-h-[44px] items-center rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-teal-950 hover:bg-teal-50 transition-colors"
              >
                {t.cta.primary}
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex min-h-[44px] items-center rounded-md border border-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 transition-colors"
              >
                {t.cta.secondary}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Benefit-Driven 3-Column Asymmetric Footer (Zero Tech Stack Jargon) */}
      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
            <div className="md:col-span-2 lg:col-span-5 space-y-3">
              <AttestraLogo size={28} />
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-sm">
                {t.footer.tagline}
              </p>
            </div>

            <div className="lg:col-span-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
                {t.footer.benefitsTitle}
              </div>
              <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                {t.footer.benefits.map((b) => (
                  <li key={b} className="flex items-center gap-2">
                    <Check
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400"
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
                  {t.footer.exploreTitle}
                </div>
                <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                  <li>
                    <a
                      href="#verdict-demo"
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      {t.nav.demo}
                    </a>
                  </li>
                  <li>
                    <a
                      href="#workbench"
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      {t.nav.workbench}
                    </a>
                  </li>
                  <li>
                    <a
                      href="#playbooks"
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      {t.nav.playbooks}
                    </a>
                  </li>
                  <li>
                    <a
                      href="#privacy"
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      {t.nav.privacy}
                    </a>
                  </li>
                </ul>
              </div>

              <div className="pt-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
                  {t.footer.accessTitle}
                </div>
                <div className="flex items-center gap-2">
                  <ThemeToggle />
                  <LanguageToggle />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-slate-100 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>&copy; 2026 Attestra</span>
            <span>{t.footer.rights}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
