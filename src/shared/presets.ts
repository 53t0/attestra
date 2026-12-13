import type { AiConfig, DocType, PresetKey } from "./schemas";

interface PresetRule {
  title: string;
  description: string;
}

export interface ProgramPreset {
  label: string;
  summary: string;
  requirements: {
    docType: DocType;
    label: string;
    isRequired: boolean;
    rules: PresetRule[];
  }[];
  globalRules: PresetRule[];
  aiConfig: AiConfig;
}

const NAME_CONSISTENCY: PresetRule = {
  title: "Nama konsisten di semua dokumen",
  description:
    "Nama pada setiap dokumen harus sama. Abaikan gelar akademik. Perbedaan ejaan atau satu huruf ditandai Perlu Cek Kembali, bukan TMS.",
};

export const PROGRAM_PRESETS: Record<PresetKey, ProgramPreset> = {
  cpns: {
    label: "Seleksi CPNS / PPPK",
    summary:
      "KTP, ijazah, dan transkrip. Memeriksa IPK minimal 3,00, kesesuaian program studi, usia, dan konsistensi nama.",
    requirements: [
      {
        docType: "ktp",
        label: "KTP Elektronik",
        isRequired: true,
        rules: [
          {
            title: "Dokumen adalah KTP-el yang terbaca",
            description:
              "Dokumen harus KTP elektronik Republik Indonesia dengan NIK 16 digit, nama, dan tanggal lahir terbaca jelas.",
          },
        ],
      },
      {
        docType: "ijazah",
        label: "Ijazah S1/D4",
        isRequired: true,
        rules: [
          {
            title: "Jenjang pendidikan minimal S1/D4",
            description:
              "Ijazah menunjukkan kelulusan jenjang Sarjana (S1) atau Diploma IV.",
          },
          {
            title: "Program studi sesuai formasi",
            description:
              "Program studi harus Teknik Informatika, Sistem Informasi, atau Ilmu Komputer.",
          },
          {
            title: "Ijazah bertanda tangan dan berstempel",
            description:
              "Terdapat tanda tangan pejabat berwenang dan cap/stempel institusi.",
          },
        ],
      },
      {
        docType: "transkrip",
        label: "Transkrip Nilai",
        isRequired: true,
        rules: [
          {
            title: "IPK minimal 3,00",
            description:
              "IPK kumulatif pada transkrip minimal 3,00 dari skala 4,00.",
          },
        ],
      },
    ],
    globalRules: [
      NAME_CONSISTENCY,
      {
        title: "Usia maksimal 35 tahun",
        description:
          "Berdasarkan tanggal lahir pada KTP, usia pelamar tidak lebih dari 35 tahun pada tanggal penutupan pendaftaran.",
      },
    ],
    aiConfig: { autoApproveThreshold: 85, customInstructions: "" },
  },
  beasiswa: {
    label: "Seleksi Beasiswa",
    summary:
      "KTM, transkrip, dan surat rekomendasi. Memeriksa status mahasiswa aktif, IPK minimal 3,25, dan konsistensi nama.",
    requirements: [
      {
        docType: "ktm",
        label: "Kartu Tanda Mahasiswa",
        isRequired: true,
        rules: [
          {
            title: "Kartu mahasiswa masih berlaku",
            description:
              "KTM mencantumkan nama, NIM, dan program studi. Masa berlaku belum lewat jika tercantum.",
          },
        ],
      },
      {
        docType: "transkrip",
        label: "Transkrip Nilai Terakhir",
        isRequired: true,
        rules: [
          {
            title: "IPK minimal 3,25",
            description:
              "IPK kumulatif pada transkrip minimal 3,25 dari skala 4,00.",
          },
        ],
      },
      {
        docType: "surat_rekomendasi",
        label: "Surat Rekomendasi",
        isRequired: true,
        rules: [
          {
            title: "Ditandatangani dosen atau pimpinan fakultas",
            description:
              "Surat memuat nama penanda tangan, jabatan, dan tanda tangan.",
          },
        ],
      },
    ],
    globalRules: [NAME_CONSISTENCY],
    aiConfig: { autoApproveThreshold: 85, customInstructions: "" },
  },
  custom: {
    label: "Atur sendiri",
    summary: "Mulai dari satu dokumen KTP, lalu tambahkan dokumen dan aturan sesuai kebutuhan.",
    requirements: [
      {
        docType: "ktp",
        label: "KTP Elektronik",
        isRequired: true,
        rules: [],
      },
    ],
    globalRules: [],
    aiConfig: { autoApproveThreshold: 85, customInstructions: "" },
  },
};
