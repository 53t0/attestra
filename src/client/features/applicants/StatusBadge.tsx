import { useI18n } from "@/client/lib/i18n";

interface StatusBadgeProps {
  status: string;
  confidence?: number | null;
}

const STATUS_STYLES: Record<string, string> = {
  MS: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800",
  TMS: "bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800",
  NEEDS_REVIEW:
    "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800",
  PROCESSING:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  ERROR:
    "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800",
  PENDING: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

const STATUS_LABELS = {
  en: {
    MS: "PASS (MS)",
    TMS: "FAIL (TMS)",
    NEEDS_REVIEW: "Needs Review",
    PROCESSING: "Processing AI...",
    ERROR: "AI Error",
    PENDING: "Pending",
  },
  id: {
    MS: "MS (Memenuhi Syarat)",
    TMS: "TMS (Tidak Memenuhi Syarat)",
    NEEDS_REVIEW: "Perlu Cek Kembali",
    PROCESSING: "Memproses AI...",
    ERROR: "Gagal Proses AI",
    PENDING: "Belum Diverifikasi",
  },
} as const;

export function StatusBadge({ status, confidence }: StatusBadgeProps) {
  const { locale } = useI18n();
  const labels = STATUS_LABELS[locale];
  const label =
    labels[status as keyof typeof labels] ?? labels.PENDING;
  const className = STATUS_STYLES[status] ?? STATUS_STYLES.PENDING;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium ${className}`}
    >
      <span>{label}</span>
      {typeof confidence === "number" && (
        <span className="tabular-nums opacity-75">({confidence}%)</span>
      )}
    </span>
  );
}
