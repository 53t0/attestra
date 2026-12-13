import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Download,
  Eye,
  FileUp,
  Layers,
  Loader2,
  Plus,
  Search,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { api } from "@/client/lib/api";
import { prepareDocumentFile } from "@/client/lib/compress";
import { useI18n } from "@/client/lib/i18n";
import { useToast } from "@/client/lib/toast";
import { SideBySideReview } from "./SideBySideReview";
import { StatusBadge } from "./StatusBadge";

interface RequirementSlot {
  id: string;
  docType: string;
  label: string;
  isRequired: boolean;
}

interface ApplicantRow {
  id: string;
  registrationNumber: string;
  fullName: string;
  email: string | null;
  source: string;
  aiStatus: string;
  aiConfidence: number | null;
  finalStatus: string;
  createdAt: string;
  documentCount: number;
}

interface ApplicantsPanelProps {
  programId: string;
  onBack: () => void;
  onOpenRules: () => void;
}

export function ApplicantsPanel({
  programId,
  onBack,
  onOpenRules,
}: ApplicantsPanelProps) {
  const { locale } = useI18n();
  const toast = useToast();
  const en = locale === "en";

  const filterTabs = [
    { key: "ALL", label: en ? "All" : "Semua" },
    { key: "NEEDS_REVIEW", label: en ? "Needs Review" : "Perlu Cek Kembali" },
    { key: "MS", label: en ? "PASS (MS)" : "MS" },
    { key: "TMS", label: en ? "FAIL (TMS)" : "TMS" },
    { key: "PENDING", label: en ? "Pending" : "Belum Diverifikasi" },
  ] as const;

  const [programTitle, setProgramTitle] = useState("");
  const [requirements, setRequirements] = useState<RequirementSlot[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [applicants, setApplicants] = useState<ApplicantRow[] | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [queueState, setQueueState] = useState<{
    ids: string[];
    currentIndex: number;
    currentId: string | null;
  } | null>(null);

  const loadList = useCallback(async () => {
    setError(null);
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (search.trim()) params.set("q", search.trim());
    const qs = params.toString();

    try {
      const data = await api<{
        program: { id: string; title: string };
        requirements: RequirementSlot[];
        counts: Record<string, number>;
        applicants: ApplicantRow[];
      }>(`/programs/${programId}/applicants${qs ? `?${qs}` : ""}`);
      setProgramTitle(data.program.title);
      setRequirements(data.requirements);
      setCounts(data.counts);
      setApplicants(data.applicants);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : en
            ? "Failed to load applicants."
            : "Gagal memuat pendaftar.",
      );
    }
  }, [programId, statusFilter, search, en]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const handleRunVerify = async (applicantId: string) => {
    setVerifyingId(applicantId);
    setError(null);
    try {
      await api(`/applicants/${applicantId}/verify`, { method: "POST" });
      await loadList();
      toast.success(
        en ? "AI verification complete." : "Verifikasi AI selesai.",
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : en
            ? "AI verification failed."
            : "Verifikasi AI gagal.";
      setError(msg);
      toast.error(msg);
    } finally {
      setVerifyingId(null);
    }
  };

  const runQueueVerification = async (targetIds: string[]) => {
    if (targetIds.length === 0 || queueState) return;
    let okCount = 0;
    let failCount = 0;

    setQueueState({
      ids: targetIds,
      currentIndex: 0,
      currentId: targetIds[0],
    });

    for (let i = 0; i < targetIds.length; i++) {
      const id = targetIds[i];
      setQueueState({ ids: targetIds, currentIndex: i, currentId: id });
      try {
        await api(`/applicants/${id}/verify`, { method: "POST" });
        okCount++;
      } catch {
        failCount++;
      }
      await loadList();
    }

    setQueueState(null);
    setSelectedIds(new Set());

    if (failCount === 0) {
      toast.success(
        en
          ? `Queue complete: ${okCount} applicant(s) verified.`
          : `Antrean selesai: ${okCount} pendaftar berhasil diverifikasi.`,
      );
    } else {
      toast.info(
        en
          ? `Queue complete: ${okCount} succeeded, ${failCount} failed.`
          : `Antrean selesai: ${okCount} berhasil, ${failCount} gagal.`,
      );
    }
  };

  const handleSeedDemo = async () => {
    setSeedingDemo(true);
    setError(null);
    try {
      await api(`/programs/${programId}/seed-demo`, { method: "POST" });
      await loadList();
      toast.success(
        en
          ? "Loaded 3 demo scenarios (PASS, FAIL, Needs Review)."
          : "3 skenario demo berhasil dimuat (MS, TMS, Perlu Cek Kembali).",
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : en
            ? "Failed to load demo data."
            : "Gagal memuat data demo.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSeedingDemo(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const verifiableVisible = (applicants ?? []).filter(
    (a) => a.documentCount > 0,
  );
  const pendingVerifiable = verifiableVisible.filter(
    (a) => a.aiStatus === "PENDING",
  );
  const allVisibleSelected =
    verifiableVisible.length > 0 &&
    verifiableVisible.every((a) => selectedIds.has(a.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(verifiableVisible.map((a) => a.id)));
    }
  };

  const verifiedTotal =
    (counts.MS ?? 0) + (counts.TMS ?? 0) + (counts.NEEDS_REVIEW ?? 0);
  const minutesSaved = verifiedTotal * 5;

  if (detailId) {
    return (
      <SideBySideReview
        applicantId={detailId}
        onBack={() => {
          setDetailId(null);
          void loadList();
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {en ? "All programs" : "Semua program"}
        </button>

        <button
          type="button"
          onClick={onOpenRules}
          className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {en ? "Configure Rules & Documents" : "Atur Syarat & Aturan Program"}
        </button>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            {en ? "Applicants" : "Pendaftar"}: {programTitle || "..."}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {en
              ? "Upload single or bulk dossiers, then run queued AI verification."
              : "Unggah berkas satuan atau massal (bulk), lalu jalankan verifikasi AI secara antrean."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={seedingDemo}
            onClick={handleSeedDemo}
            className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 hover:bg-teal-100 disabled:opacity-60 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
          >
            {seedingDemo ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {en ? "Load Demo (3)" : "Muat Demo (3)"}
          </button>
          <a
            href={`/api/programs/${programId}/export.csv`}
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </a>
          <button
            type="button"
            onClick={() => setShowBulkModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <UploadCloud className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
            {en ? "Bulk Upload" : "Unggah Massal"}
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800"
          >
            <Plus className="h-3.5 w-3.5" />
            {en ? "Add Applicant" : "Tambah Pendaftar"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {en ? "Total Applicants" : "Total Pendaftar"}
          </div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {counts.ALL ?? 0}
          </div>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50/50 px-4 py-3 dark:border-amber-800/60 dark:bg-amber-950/30">
          <div className="text-xs font-medium text-amber-800 dark:text-amber-300">
            {en ? "Needs Review" : "Perlu Cek Kembali"}
          </div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-amber-900 dark:text-amber-200">
            {counts.NEEDS_REVIEW ?? 0}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {en ? "PASS / FAIL" : "MS / TMS"}
          </div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
            <span className="text-emerald-700 dark:text-emerald-400">
              {counts.MS ?? 0}
            </span>
            <span className="mx-1 text-slate-300 dark:text-slate-600">/</span>
            <span className="text-rose-700 dark:text-rose-400">
              {counts.TMS ?? 0}
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {en ? "Est. Time Saved" : "Estimasi Waktu Dihemat"}
          </div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-teal-800 dark:text-teal-400">
            {minutesSaved} {en ? "min" : "menit"}
          </div>
        </div>
      </div>

      {/* Animated Queue Progress Banner */}
      {queueState && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 dark:border-teal-800 dark:bg-teal-950/60">
          <div className="flex items-center justify-between text-xs font-medium text-teal-900 dark:text-teal-200">
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-400" />
              {en
                ? `AI Verification Queue: processing ${queueState.currentIndex + 1} of ${queueState.ids.length}...`
                : `Antrean Verifikasi AI: memproses ${queueState.currentIndex + 1} dari ${queueState.ids.length}...`}
            </span>
            <span className="tabular-nums font-mono">
              {Math.round(
                ((queueState.currentIndex + 1) / queueState.ids.length) * 100,
              )}
              %
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-teal-200 dark:bg-teal-900">
            <div
              className="h-full rounded-full bg-teal-700 transition-all duration-300 dark:bg-teal-400"
              style={{
                width: `${((queueState.currentIndex + 1) / queueState.ids.length) * 100}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Batch Queue Action Bar */}
      {!queueState && (selectedIds.size > 0 || pendingVerifiable.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Layers className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            {selectedIds.size > 0 ? (
              <span>
                {en
                  ? `${selectedIds.size} applicant(s) selected`
                  : `${selectedIds.size} pendaftar dipilih`}
              </span>
            ) : (
              <span>
                {en
                  ? `${pendingVerifiable.length} pending applicant(s) ready for AI verification`
                  : `${pendingVerifiable.length} pendaftar menunggu verifikasi AI`}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.size > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="rounded px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {en ? "Clear" : "Batal Pilih"}
                </button>
                <button
                  type="button"
                  onClick={() => void runQueueVerification([...selectedIds])}
                  className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {en
                    ? `Verify Selected (${selectedIds.size})`
                    : `Verifikasi Terpilih (${selectedIds.size})`}
                </button>
              </>
            )}
            {pendingVerifiable.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  void runQueueVerification(pendingVerifiable.map((a) => a.id))
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {en
                  ? `Verify All Pending (${pendingVerifiable.length})`
                  : `Verifikasi Semua Pending (${pendingVerifiable.length})`}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.key;
            const count = counts[tab.key] ?? 0;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-teal-700 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums rounded px-1.5 py-0.2 ${
                    active
                      ? "bg-teal-800 text-teal-50"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              en ? "Search name or reg no..." : "Cari nama atau no. reg..."
            }
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {!applicants ? (
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-400" />
          {en ? "Loading applicants..." : "Memuat daftar pendaftar..."}
        </div>
      ) : applicants.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <FileUp className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-100">
            {en
              ? "No applicants match this filter"
              : "Belum ada pendaftar di filter ini"}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {en
              ? "Add an applicant, use Bulk Upload, or load the 3-scenario demo kit."
              : "Tambahkan pendaftar, gunakan Unggah Massal, atau muat data demo 3 skenario."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="w-10 px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    aria-label={en ? "Select all" : "Pilih semua"}
                    className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                  />
                </th>
                <th className="px-4 py-2.5">
                  {en ? "Applicant" : "Pendaftar"}
                </th>
                <th className="px-4 py-2.5">
                  {en ? "Documents" : "Dokumen"}
                </th>
                <th className="px-4 py-2.5">
                  {en ? "Verification Status" : "Status Verifikasi"}
                </th>
                <th className="px-4 py-2.5 text-right">
                  {en ? "Actions" : "Aksi"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {applicants.map((a) => {
                const isRunningInQueue = queueState?.currentId === a.id;
                const queueIdx = queueState?.ids.indexOf(a.id) ?? -1;
                const isQueued =
                  queueState !== null &&
                  queueIdx > queueState.currentIndex;
                const isVerifying =
                  verifyingId === a.id ||
                  a.aiStatus === "PROCESSING" ||
                  isRunningInQueue;

                return (
                  <tr
                    key={a.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        disabled={a.documentCount === 0 || Boolean(queueState)}
                        checked={selectedIds.has(a.id)}
                        onChange={() => toggleSelect(a.id)}
                        aria-label={`Select ${a.fullName}`}
                        className="h-4 w-4 rounded border-slate-300 accent-teal-700 disabled:opacity-40"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {a.fullName}
                      </div>
                      <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {a.registrationNumber}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-700 dark:text-slate-300">
                      {a.documentCount} / {requirements.length}{" "}
                      {en ? "files" : "berkas"}
                    </td>
                    <td className="px-4 py-3">
                      {isRunningInQueue ? (
                        <span className="inline-flex items-center gap-1.5 rounded bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-inset ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          {en ? "Processing AI..." : "Memproses AI..."}
                        </span>
                      ) : isQueued ? (
                        <span className="inline-flex items-center gap-1.5 rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200 animate-pulse dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800">
                          {en ? "Queued" : "Dalam Antrean"}
                        </span>
                      ) : (
                        <StatusBadge
                          status={a.finalStatus}
                          confidence={a.aiConfidence}
                        />
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={
                            isVerifying ||
                            a.documentCount === 0 ||
                            Boolean(queueState)
                          }
                          onClick={() => handleRunVerify(a.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 disabled:opacity-50 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                        >
                          {isVerifying ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          {isVerifying
                            ? en
                              ? "Running..."
                              : "Memproses..."
                            : en
                              ? "Verify AI"
                              : "Verifikasi AI"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailId(a.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {en ? "Review" : "Detail"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showAddModal && (
        <AddApplicantModal
          programId={programId}
          requirements={requirements}
          onClose={() => setShowAddModal(false)}
          onDone={async () => {
            setShowAddModal(false);
            await loadList();
          }}
        />
      )}

      {showBulkModal && (
        <BulkUploadModal
          programId={programId}
          requirements={requirements}
          onClose={() => setShowBulkModal(false)}
          onDone={async (uploadedCount) => {
            setShowBulkModal(false);
            await loadList();
            toast.success(
              en
                ? `Uploaded ${uploadedCount} applicant(s). Select rows or click Verify All Pending.`
                : `${uploadedCount} pendaftar berhasil diunggah. Pilih baris atau klik Verifikasi Semua Pending.`,
            );
          }}
        />
      )}
    </div>
  );
}

function inferSlotId(
  fileName: string,
  requirements: RequirementSlot[],
): string {
  const lower = fileName.toLowerCase();
  const hints: Array<{ keywords: string[]; docTypes: string[] }> = [
    { keywords: ["ktp", "nik", "id_card", "idcard", "identitas"], docTypes: ["ktp"] },
    { keywords: ["ktm", "student"], docTypes: ["ktm"] },
    { keywords: ["ijazah", "diploma", "certificate_grad", "skl"], docTypes: ["ijazah"] },
    { keywords: ["transkrip", "transcript", "nilai", "grades"], docTypes: ["transkrip"] },
    { keywords: ["rekomendasi", "recommend", "surat"], docTypes: ["surat_rekomendasi"] },
    { keywords: ["sertifikat", "cert", "toefl", "ielts"], docTypes: ["sertifikat"] },
  ];

  for (const h of hints) {
    if (h.keywords.some((kw) => lower.includes(kw))) {
      const match = requirements.find((r) => h.docTypes.includes(r.docType));
      if (match) return match.id;
    }
  }
  return requirements[0]?.id ?? "";
}

interface BulkGroup {
  key: string;
  applicantName: string;
  files: Array<{ id: string; file: File; requirementId: string }>;
}

function BulkUploadModal({
  programId,
  requirements,
  onClose,
  onDone,
}: {
  programId: string;
  requirements: RequirementSlot[];
  onClose: () => void;
  onDone: (count: number) => Promise<void>;
}) {
  const { locale } = useI18n();
  const toast = useToast();
  const en = locale === "en";

  const [groups, setGroups] = useState<BulkGroup[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
    label: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const buildGroups = (fileList: FileList | null, mode: "folder" | "flat") => {
    if (!fileList) return;
    setError(null);
    const validExts = /\.(pdf|jpe?g|png|webp)$/i;
    const rawFiles = Array.from(fileList).filter((f) => validExts.test(f.name));
    if (rawFiles.length === 0) {
      setError(
        en
          ? "No supported files found (PDF, JPG, PNG, WebP)."
          : "Tidak ada berkas yang didukung (PDF, JPG, PNG, WebP).",
      );
      return;
    }

    const map = new Map<string, BulkGroup>();
    for (const file of rawFiles.slice(0, 60)) {
      let groupKey = "Applicant";
      if (mode === "folder") {
        const parts = (file.webkitRelativePath || file.name).split("/");
        // e.g. BatchFolder/Elena_Vance/ktp.jpg -> parts[parts.length - 2]
        groupKey =
          parts.length >= 3
            ? parts[parts.length - 2]
            : parts.length === 2
              ? parts[0]
              : file.name.replace(/\.[^.]+$/, "");
      } else {
        // Group flat files by prefix before first "_" or "-" (e.g. ElenaVance_KTP.jpg)
        const base = file.name.replace(/\.[^.]+$/, "");
        const sepIdx = base.search(/[_-]/);
        groupKey = sepIdx > 1 ? base.slice(0, sepIdx) : base;
      }

      const cleanName =
        groupKey.replace(/[_-]+/g, " ").trim().slice(0, 80) || "Applicant";

      if (!map.has(cleanName)) {
        map.set(cleanName, {
          key: cleanName,
          applicantName: cleanName,
          files: [],
        });
      }

      map.get(cleanName)!.files.push({
        id: crypto.randomUUID(),
        file,
        requirementId: inferSlotId(file.name, requirements),
      });
    }

    setGroups(Array.from(map.values()).slice(0, 20));
  };

  const updateFileSlot = (groupKey: string, fileId: string, reqId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.key !== groupKey
          ? g
          : {
              ...g,
              files: g.files.map((f) =>
                f.id === fileId ? { ...f, requirementId: reqId } : f,
              ),
            },
      ),
    );
  };

  const totalFiles = groups.reduce((acc, g) => acc + g.files.length, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (groups.length === 0) return;

    setUploading(true);
    setError(null);
    let uploadedApplicants = 0;
    let doneFiles = 0;

    for (let gi = 0; gi < groups.length; gi++) {
      const group = groups[gi];
      const regNo = `BULK-${Date.now().toString(36).slice(-4).toUpperCase()}-${String(gi + 1).padStart(2, "0")}`;

      try {
        const { applicant } = await api<{ applicant: { id: string } }>(
          `/programs/${programId}/applicants`,
          {
            method: "POST",
            body: JSON.stringify({
              fullName: group.applicantName,
              registrationNumber: regNo,
              email: "",
            }),
          },
        );

        let groupHasFile = false;
        for (const item of group.files) {
          setProgress({
            done: doneFiles,
            total: totalFiles,
            label: `${group.applicantName} — ${item.file.name}`,
          });
          try {
            const prepared = await prepareDocumentFile(item.file);
            const fd = new FormData();
            fd.append("requirementId", item.requirementId);
            fd.append("file", prepared);
            const res = await fetch(
              `/api/applicants/${applicant.id}/documents`,
              {
                method: "POST",
                body: fd,
              },
            );
            if (!res.ok) {
              const data = (await res.json().catch(() => ({}))) as {
                error?: string;
              };
              throw new Error(data.error ?? "Upload failed");
            }
            groupHasFile = true;
          } catch (err) {
            toast.error(
              `${group.applicantName} (${item.file.name}): ${
                err instanceof Error ? err.message : "Failed"
              }`,
            );
          }
          doneFiles++;
        }

        if (groupHasFile) uploadedApplicants++;
      } catch (err) {
        toast.error(
          `${group.applicantName}: ${err instanceof Error ? err.message : "Failed"}`,
        );
        doneFiles += group.files.length;
      }
    }

    setUploading(false);
    setProgress(null);

    if (uploadedApplicants > 0) {
      await onDone(uploadedApplicants);
    } else {
      setError(
        en
          ? "No applicants could be uploaded. Check file formats and 2 MB limit."
          : "Tidak ada pendaftar yang berhasil diunggah. Periksa format & batas 2 MB.",
      );
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {en
              ? "Bulk Upload Dossiers (Grouped Per Applicant)"
              : "Unggah Massal Berkas (Dikelompokkan Per Orang)"}
          </h2>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {en
              ? "Choose a parent folder where each subfolder is one applicant (containing their ID, diploma, transcript), or choose multiple files prefixed by applicant name (e.g. ElenaVance_KTP.jpg, ElenaVance_Diploma.pdf)."
              : "Pilih folder utama yang berisi subfolder per pelamar (masing-masing berisi KTP, Ijazah, Transkrip), atau pilih banyak file sekaligus dengan awalan nama pelamar (mis. Fajar_KTP.jpg, Fajar_Ijazah.pdf)."}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-teal-300 bg-teal-50/40 px-4 py-5 text-center hover:border-teal-700 dark:border-teal-800 dark:bg-teal-950/30">
              <UploadCloud className="h-6 w-6 text-teal-700 dark:text-teal-400" />
              <span className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                {en
                  ? "Select Folder (1 Subfolder = 1 Applicant)"
                  : "Pilih Folder (1 Subfolder = 1 Pelamar)"}
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {en ? "Recommended for dossiers" : "Direkomendasikan"}
              </span>
              <input
                type="file"
                webkitdirectory=""
                multiple
                className="sr-only"
                onChange={(e) => buildGroups(e.target.files, "folder")}
              />
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center hover:border-teal-700 dark:border-slate-700 dark:bg-slate-800/50">
              <FileUp className="h-6 w-6 text-slate-600 dark:text-slate-300" />
              <span className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                {en
                  ? "Select Multiple Files (Group by Prefix)"
                  : "Pilih Banyak File (Gabung per Awalan Nama)"}
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                e.g. Name_KTP.jpg, Name_Diploma.pdf
              </span>
              <input
                type="file"
                multiple
                accept=".pdf,image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => buildGroups(e.target.files, "flat")}
              />
            </label>
          </div>

          {groups.length > 0 && !uploading && (
            <div className="max-h-60 overflow-y-auto space-y-2.5 rounded-md border border-slate-200 p-3 dark:border-slate-700">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {en
                  ? `Detected ${groups.length} applicant(s), ${totalFiles} file(s):`
                  : `Terdeteksi ${groups.length} pendaftar, ${totalFiles} berkas:`}
              </div>
              {groups.map((g) => (
                <div
                  key={g.key}
                  className="rounded border border-slate-200 bg-slate-50/70 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <div className="font-semibold text-slate-900 dark:text-white mb-1.5">
                    {g.applicantName}{" "}
                    <span className="font-normal text-slate-500 dark:text-slate-400">
                      ({g.files.length} {en ? "files" : "berkas"})
                    </span>
                  </div>
                  <div className="space-y-1">
                    {g.files.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-slate-600 dark:text-slate-300">
                          {item.file.name}
                        </span>
                        <select
                          value={item.requirementId}
                          onChange={(e) =>
                            updateFileSlot(g.key, item.id, e.target.value)
                          }
                          aria-label={`Slot for ${item.file.name}`}
                          className="shrink-0 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                        >
                          {requirements.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {progress && (
            <div className="rounded-md border border-teal-200 bg-teal-50 p-3 dark:border-teal-800 dark:bg-teal-950/50">
              <div className="flex items-center justify-between text-xs font-medium text-teal-900 dark:text-teal-200">
                <span className="flex items-center gap-2 truncate">
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                  {en ? "Uploading" : "Mengunggah"} ({progress.done + 1}/
                  {progress.total}): {progress.label}
                </span>
                <span className="tabular-nums ml-2">
                  {Math.round(((progress.done + 1) / progress.total) * 100)}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-teal-200 dark:bg-teal-900">
                <div
                  className="h-full rounded-full bg-teal-700 transition-all duration-300 dark:bg-teal-400"
                  style={{
                    width: `${((progress.done + 1) / progress.total) * 100}%`,
                  }}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={uploading}
              onClick={onClose}
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {en ? "Cancel" : "Batal"}
            </button>
            <button
              type="submit"
              disabled={uploading || groups.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
              {en
                ? `Upload ${groups.length || ""} Applicant(s)`
                : `Unggah ${groups.length || ""} Pendaftar`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddApplicantModal({
  programId,
  requirements,
  onClose,
  onDone,
}: {
  programId: string;
  requirements: RequirementSlot[];
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const { locale } = useI18n();
  const toast = useToast();
  const en = locale === "en";

  const [fullName, setFullName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [email, setEmail] = useState("");
  const [files, setFiles] = useState<Record<string, File>>({});
  const [runAiNow, setRunAiNow] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFilePick = async (reqId: string, picked: File | null) => {
    if (!picked) return;
    setError(null);
    try {
      const prepared = await prepareDocumentFile(picked);
      setFiles((prev) => ({ ...prev, [reqId]: prepared }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : en
            ? "Invalid file."
            : "Berkas tidak valid.",
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      setStatusMsg(
        en ? "Saving applicant record..." : "Menyimpan data pendaftar...",
      );
      const { applicant } = await api<{ applicant: { id: string } }>(
        `/programs/${programId}/applicants`,
        {
          method: "POST",
          body: JSON.stringify({ fullName, registrationNumber, email }),
        },
      );

      const entries = Object.entries(files);
      for (let i = 0; i < entries.length; i++) {
        const [reqId, file] = entries[i];
        setStatusMsg(
          en
            ? `Uploading document (${i + 1}/${entries.length})...`
            : `Mengunggah dokumen (${i + 1}/${entries.length})...`,
        );
        const fd = new FormData();
        fd.append("requirementId", reqId);
        fd.append("file", file);
        const res = await fetch(`/api/applicants/${applicant.id}/documents`, {
          method: "POST",
          body: fd,
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(
            data.error ??
              (en ? "Failed to upload document." : "Gagal mengunggah dokumen."),
          );
        }
      }

      if (runAiNow && entries.length > 0) {
        setStatusMsg(
          en
            ? "Running AI verification with Gemini..."
            : "Menjalankan verifikasi AI Gemini...",
        );
        await api(`/applicants/${applicant.id}/verify`, { method: "POST" });
      }

      toast.success(
        en
          ? "Applicant saved and verified!"
          : "Pendaftar berhasil disimpan!",
      );
      await onDone();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : en
            ? "Failed to process applicant."
            : "Gagal memproses pendaftar.";
      setError(msg);
      toast.error(msg);
      setSubmitting(false);
      setStatusMsg(null);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {en
              ? "Add Applicant & Upload Documents"
              : "Tambah Pendaftar & Unggah Dokumen"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">
                {en ? "Full Name" : "Nama Lengkap"}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={en ? "e.g. Jordan Mercer" : "Contoh: Fajar Pratama"}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">
                {en ? "Registration Number" : "Nomor Registrasi"}
              </label>
              <input
                type="text"
                required
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="REG-2026-001"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">
              {en ? "Email (optional)" : "Email (opsional)"}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="applicant@example.org"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200">
              {en
                ? "Required Documents (PDF / JPG / PNG, max 2 MB)"
                : "Dokumen Persyaratan (PDF / JPG / PNG, maks 2 MB)"}
            </div>
            {requirements.map((req) => {
              const picked = files[req.id];
              return (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2 dark:border-slate-700"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
                      {req.label}
                      {req.isRequired && (
                        <span className="ml-1 text-rose-600">*</span>
                      )}
                    </div>
                    <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {picked
                        ? `${picked.name} (${Math.round(picked.size / 1024)} KB)`
                        : en
                          ? "No file selected"
                          : "Belum dipilih"}
                    </div>
                  </div>
                  <label className="shrink-0 cursor-pointer rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                    {en ? "Choose File" : "Pilih File"}
                    <input
                      type="file"
                      accept=".pdf,image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) =>
                        void handleFilePick(req.id, e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                </div>
              );
            })}
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={runAiNow}
              onChange={(e) => setRunAiNow(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-700"
            />
            {en
              ? "Run AI verification immediately after upload"
              : "Langsung verifikasi dengan AI setelah unggah selesai"}
          </label>

          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          {statusMsg && (
            <div className="flex items-center gap-2 text-xs text-teal-800 dark:text-teal-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {statusMsg}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {en ? "Cancel" : "Batal"}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {en ? "Save Applicant" : "Simpan Pendaftar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
