import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  History,
  Loader2,
  ShieldAlert,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { api } from "@/client/lib/api";
import { useI18n } from "@/client/lib/i18n";
import { useToast } from "@/client/lib/toast";
import type { AiVerificationResult, VerdictStatus } from "@/shared/schemas";
import { StatusBadge } from "./StatusBadge";

interface ApplicantDetailResponse {
  applicant: {
    id: string;
    registrationNumber: string;
    fullName: string;
    email: string | null;
    source: string;
    aiStatus: string;
    aiConfidence: number | null;
    finalStatus: string;
  };
  documents: Array<{
    id: string;
    docType: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    previewUrl: string | null;
  }>;
  verification: {
    id: string;
    aiStatus: string;
    confidenceScore: number;
    summary: string;
    extractedData: AiVerificationResult["extracted_data"];
    ruleEvaluations: AiVerificationResult["rule_evaluations"];
    crossDocumentChecks: AiVerificationResult["cross_document_checks"];
    qualityWarnings: string[];
    processingMs: number;
  } | null;
  auditLogs: Array<{
    id: string;
    action: string;
    previousStatus: string;
    newStatus: string;
    note: string;
    createdAt: string;
  }>;
}

export function SideBySideReview({
  applicantId,
  onBack,
}: {
  applicantId: string;
  onBack: () => void;
}) {
  const { locale } = useI18n();
  const toast = useToast();
  const en = locale === "en";
  const dateTimeFmt = new Intl.DateTimeFormat(en ? "en-US" : "id-ID", {
    dateStyle: "short",
    timeStyle: "short",
  });

  const [data, setData] = useState<ApplicantDetailResponse | null>(null);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);
  const [decision, setDecision] = useState<VerdictStatus>("MS");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [purging, setPurging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setError(null);
    try {
      const res = await api<ApplicantDetailResponse>(`/applicants/${applicantId}`);
      setData(res);
      if (res.documents.length > 0) {
        setActiveDocId((prev) =>
          prev && res.documents.some((d) => d.id === prev)
            ? prev
            : res.documents[0].id,
        );
      } else {
        setActiveDocId(null);
      }
      if (
        res.applicant.finalStatus === "MS" ||
        res.applicant.finalStatus === "TMS" ||
        res.applicant.finalStatus === "NEEDS_REVIEW"
      ) {
        setDecision(res.applicant.finalStatus);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : en
            ? "Failed to load applicant details."
            : "Gagal memuat detail.",
      );
    }
  }, [applicantId, en]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleSaveDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await api(`/applicants/${applicantId}/review`, {
        method: "POST",
        body: JSON.stringify({ finalStatus: decision, note }),
      });
      setNote("");
      const msg = en
        ? "Reviewer decision recorded in audit log."
        : "Keputusan verifikator tersimpan ke audit log.";
      setFeedback(msg);
      toast.success(msg);
      await loadDetail();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : en
            ? "Failed to save decision."
            : "Gagal menyimpan keputusan.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleRunAi = async () => {
    setVerifying(true);
    setError(null);
    setFeedback(null);
    try {
      await api(`/applicants/${applicantId}/verify`, { method: "POST" });
      setFeedback(
        en ? "AI re-verification completed." : "Verifikasi ulang AI selesai.",
      );
      await loadDetail();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : en
            ? "AI verification failed."
            : "Verifikasi AI gagal.",
      );
    } finally {
      setVerifying(false);
    }
  };

  const handlePurgeDocs = async () => {
    const confirmMsg = en
      ? "Delete all physical document files from storage? Verification results and audit logs remain preserved."
      : "Hapus seluruh file fisik dokumen pendaftar ini dari penyimpanan? Riwayat hasil verifikasi tetap tersimpan.";
    if (!window.confirm(confirmMsg)) return;
    setPurging(true);
    setError(null);
    setFeedback(null);
    try {
      await api(`/applicants/${applicantId}/documents`, { method: "DELETE" });
      setFeedback(
        en
          ? "Physical files purged (Privacy Protection)."
          : "Berkas fisik berhasil dihapus (Perlindungan Privasi).",
      );
      await loadDetail();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : en
            ? "Failed to delete files."
            : "Gagal menghapus berkas.",
      );
    } finally {
      setPurging(false);
    }
  };

  if (!data && !error) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 py-8">
        <Loader2 className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-400" />
        {en ? "Loading reviewer workspace..." : "Memuat ruang kerja verifikator..."}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {en ? "Back to applicants" : "Kembali ke daftar pendaftar"}
        </button>
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      </div>
    );
  }

  const activeDoc =
    data.documents.find((d) => d.id === activeDocId) ?? data.documents[0] ?? null;

  const isOverride =
    data.applicant.aiStatus !== "PENDING" &&
    data.applicant.aiStatus !== "ERROR" &&
    decision !== data.applicant.aiStatus;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {en ? "Back to applicants" : "Kembali ke daftar pendaftar"}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={verifying || data.documents.length === 0}
            onClick={handleRunAi}
            className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 disabled:opacity-50 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
          >
            {verifying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {verifying
              ? en
                ? "Running AI..."
                : "Memproses AI..."
              : en
                ? "Re-run AI"
                : "Jalankan Ulang AI"}
          </button>

          {data.documents.length > 0 && (
            <button
              type="button"
              disabled={purging}
              onClick={handlePurgeDocs}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900/50 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {en ? "Purge Files (Privacy)" : "Hapus File Asli (Privasi)"}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-3 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
            {data.applicant.fullName}
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">{data.applicant.registrationNumber}</span>
            {data.applicant.email && <span>{data.applicant.email}</span>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {en ? "Final Status:" : "Status Final:"}
          </span>
          <StatusBadge
            status={data.applicant.finalStatus}
            confidence={data.applicant.aiConfidence}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {feedback && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Pane: Document Viewer */}
        <section className="lg:col-span-6 flex flex-col rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex flex-wrap gap-1">
              {data.documents.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    setActiveDocId(doc.id);
                    setZoom(100);
                  }}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    activeDoc?.id === doc.id
                      ? "bg-teal-700 text-white"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {doc.docType.toUpperCase()}
                </button>
              ))}
            </div>

            {activeDoc?.previewUrl && (
              <div className="flex items-center gap-1.5">
                {activeDoc.mimeType.startsWith("image/") && (
                  <>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(75, z - 25))}
                      className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      title={en ? "Zoom out" : "Perkecil"}
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-10 text-center text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                      {zoom}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(200, z + 25))}
                      className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      title={en ? "Zoom in" : "Perbesar"}
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                <a
                  href={activeDoc.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-teal-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-400"
                >
                  <ExternalLink className="h-3 w-3" />
                  {en ? "New Tab" : "Tab Baru"}
                </a>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-[420px] max-h-[72vh] overflow-auto bg-slate-100 p-3 flex items-center justify-center dark:bg-slate-950">
            {!activeDoc ? (
              <div className="text-center text-sm text-slate-500 dark:text-slate-400 px-4">
                {en
                  ? "No physical files stored (not uploaded or purged for privacy)."
                  : "Tidak ada berkas fisik tersimpan (belum diunggah atau sudah dihapus untuk privasi)."}
              </div>
            ) : !activeDoc.previewUrl ? (
              <div className="text-center text-sm text-slate-500 dark:text-slate-400 px-4">
                {en
                  ? `Preview unavailable for ${activeDoc.fileName}.`
                  : `Pratinjau tidak tersedia untuk berkas ${activeDoc.fileName}.`}
              </div>
            ) : activeDoc.mimeType === "application/pdf" ? (
              <iframe
                src={activeDoc.previewUrl}
                title={activeDoc.fileName}
                className="h-[65vh] w-full rounded border border-slate-200 bg-white dark:border-slate-800"
              />
            ) : (
              <img
                src={activeDoc.previewUrl}
                alt={activeDoc.fileName}
                style={{ width: `${zoom}%` }}
                className="max-w-none rounded border border-slate-200 bg-white shadow-xs dark:border-slate-800"
              />
            )}
          </div>
        </section>

        {/* Right Pane: AI Checklist + Human-in-the-Loop Decision + Audit Log */}
        <section className="lg:col-span-6 space-y-4">
          <form
            onSubmit={handleSaveDecision}
            className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {en
                  ? "Reviewer Decision (Human-in-the-Loop)"
                  : "Keputusan Verifikator (Human-in-the-Loop)"}
              </h2>
              {isOverride && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800">
                  <ShieldAlert className="h-3 w-3" />
                  {en ? "Override AI" : "Override AI"}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    value: "MS",
                    label: en ? "Approve (PASS)" : "Setujui (MS)",
                    active:
                      "border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200",
                  },
                  {
                    value: "NEEDS_REVIEW",
                    label: en ? "Needs Review" : "Cek Kembali",
                    active:
                      "border-amber-600 bg-amber-50 text-amber-900 ring-1 ring-amber-600 dark:bg-amber-950/60 dark:text-amber-200",
                  },
                  {
                    value: "TMS",
                    label: en ? "Reject (FAIL)" : "Tolak (TMS)",
                    active:
                      "border-rose-600 bg-rose-50 text-rose-900 ring-1 ring-rose-600 dark:bg-rose-950/60 dark:text-rose-200",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDecision(opt.value)}
                  className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                    decision === opt.value
                      ? opt.active
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="review-note"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {en ? "Reviewer Note" : "Catatan Verifikator"}{" "}
                {isOverride && (
                  <span className="text-rose-600">
                    {en ? "(required for override)" : "(wajib untuk override)"}
                  </span>
                )}
              </label>
              <textarea
                id="review-note"
                rows={2}
                required={isOverride}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  en
                    ? "e.g. Verified spelling against supporting civil registry document."
                    : "Contoh: Nama sudah dicek sesuai dokumen pendukung yang sah."
                }
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {en ? "Save Decision" : "Simpan Keputusan"}
              </button>
            </div>
          </form>

          {data.verification && (
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {en ? "AI Analysis" : "Analisis AI"} (
                    {data.verification.confidenceScore}%)
                  </span>
                  <span className="tabular-nums">
                    {data.verification.processingMs} ms
                  </span>
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {data.verification.summary}
                </p>
              </div>

              {data.verification.qualityWarnings.length > 0 && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 space-y-1 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                  <div className="flex items-center gap-1.5 font-medium">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {en ? "Scan Quality Warnings" : "Peringatan Kualitas Scan"}
                  </div>
                  <ul className="list-disc pl-5">
                    {data.verification.qualityWarnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                  {en ? "Rule Checklist" : "Checklist Aturan"}
                </h3>
                <div className="divide-y divide-slate-100 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {data.verification.ruleEvaluations.map((ev, i) => (
                    <div key={i} className="p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 dark:text-white">
                          {ev.rule_title}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-medium ${
                            ev.status === "PASS"
                              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : ev.status === "FAIL"
                                ? "bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                                : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                        >
                          {ev.status} ({ev.confidence}%)
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600 dark:text-slate-300">
                        {ev.reason}
                      </p>
                      {ev.evidence && (
                        <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {en ? "Evidence" : "Bukti"}: &ldquo;{ev.evidence}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {data.verification.crossDocumentChecks.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                    {en ? "Cross-Document Checks" : "Cek Lintas Dokumen"}
                  </h3>
                  <div className="divide-y divide-slate-100 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                    {data.verification.crossDocumentChecks.map((ck, i) => (
                      <div key={i} className="p-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-900 dark:text-white">
                            {ck.check_name}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-medium ${
                              ck.status === "PASS"
                                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : ck.status === "FAIL"
                                  ? "bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                                  : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            }`}
                          >
                            {ck.status} ({ck.confidence}%)
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600 dark:text-slate-300">
                          {ck.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
              <History className="h-3.5 w-3.5" />
              Audit Log ({data.auditLogs.length})
            </div>
            {data.auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {en ? "No actions recorded yet." : "Belum ada riwayat aksi."}
              </p>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {data.auditLogs.map((log) => (
                  <li
                    key={log.id}
                    className="border-l-2 border-slate-200 pl-3 py-0.5 dark:border-slate-700"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-800 dark:text-slate-100">
                        {log.action} ({log.previousStatus} &rarr;{" "}
                        {log.newStatus})
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {dateTimeFmt.format(new Date(log.createdAt))}
                      </span>
                    </div>
                    {log.note && (
                      <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                        {log.note}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
