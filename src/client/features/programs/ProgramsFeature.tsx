import { useEffect, useState } from "react";
import { Check, Copy, FolderPlus, Loader2, Plus, Settings2, Users } from "lucide-react";
import { api } from "@/client/lib/api";
import { useI18n } from "@/client/lib/i18n";
import { useToast } from "@/client/lib/toast";
import { PROGRAM_PRESETS } from "@/shared/presets";
import { PRESET_KEYS, type PresetKey } from "@/shared/schemas";
import { ApplicantsPanel } from "@/client/features/applicants/ApplicantsPanel";
import { ProgramEditor } from "./ProgramEditor";
import {
  STATUS_LABELS,
  STATUS_STYLES,
  type ProgramDetail,
  type ProgramSummary,
} from "./types";

const PRESET_LABELS_EN: Record<PresetKey, { label: string; summary: string }> = {
  cpns: {
    label: "Civil Service / GovTech",
    summary:
      "National ID, Diploma, and Transcript. Checks min GPA 3.00, degree alignment, age limit, and name consistency.",
  },
  beasiswa: {
    label: "Scholarship Selection",
    summary:
      "Student ID, Transcript, and Recommendation Letter. Checks active enrollment, min GPA 3.25, and name consistency.",
  },
  custom: {
    label: "Custom Setup",
    summary:
      "Start with a single ID document slot, then add your own document types and verification rules.",
  },
};

export function ProgramsFeature() {
  const [view, setView] = useState<{
    programId: string;
    mode: "rules" | "applicants";
  } | null>(null);

  if (view?.mode === "rules") {
    return (
      <ProgramEditor
        programId={view.programId}
        onBack={() => setView(null)}
      />
    );
  }
  if (view?.mode === "applicants") {
    return (
      <ApplicantsPanel
        programId={view.programId}
        onBack={() => setView(null)}
        onOpenRules={() => setView({ programId: view.programId, mode: "rules" })}
      />
    );
  }
  return (
    <ProgramList
      onOpenRules={(id) => setView({ programId: id, mode: "rules" })}
      onOpenApplicants={(id) => setView({ programId: id, mode: "applicants" })}
    />
  );
}

function ProgramList({
  onOpenRules,
  onOpenApplicants,
}: {
  onOpenRules: (id: string) => void;
  onOpenApplicants: (id: string) => void;
}) {
  const { locale } = useI18n();
  const toast = useToast();
  const en = locale === "en";
  const dateFormat = new Intl.DateTimeFormat(en ? "en-US" : "id-ID", {
    dateStyle: "medium",
  });

  const [programs, setPrograms] = useState<ProgramSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadPrograms = () => {
    api<{ programs: ProgramSummary[] }>("/programs")
      .then((d) => setPrograms(d.programs))
      .catch((e: Error) => setError(e.message));
  };

  useEffect(() => {
    loadPrograms();
  }, []);

  const handleCopyApplyLink = async (p: ProgramSummary) => {
    const url = `${window.location.origin}/apply/${p.slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 2000);
    if (p.status !== "open") {
      toast.info(
        en
          ? "Link copied. Set program status to Open so applicants can submit."
          : "Tautan disalin. Ubah status program ke Dibuka agar pelamar bisa mengisi.",
      );
    } else {
      toast.success(en ? "Apply link copied!" : "Tautan pendaftaran disalin!");
    }
  };

  const handleStatusChange = async (
    p: ProgramSummary,
    nextStatus: "draft" | "open" | "closed",
  ) => {
    try {
      await api(`/programs/${p.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setPrograms((prev) =>
        prev
          ? prev.map((row) =>
              row.id === p.id ? { ...row, status: nextStatus } : row,
            )
          : prev,
      );
      toast.success(
        en ? "Program status updated." : "Status program diperbarui.",
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : en
            ? "Failed to update status."
            : "Gagal memperbarui status.",
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            {en ? "Selection Programs" : "Program Seleksi"}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {en
              ? "Each program defines its own required documents and AI verification rules."
              : "Setiap program punya daftar dokumen dan aturan verifikasi sendiri."}
          </p>
        </div>
        {!creating && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            {en ? "New Program" : "Buat Program"}
          </button>
        )}
      </div>

      {creating && (
        <CreateProgramForm
          onCancel={() => setCreating(false)}
          onCreated={onOpenRules}
        />
      )}

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {!programs && !error && (
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-400" />
          {en ? "Loading programs..." : "Memuat program..."}
        </div>
      )}

      {programs?.length === 0 && !creating && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <FolderPlus className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-100">
            {en ? "No selection programs yet" : "Belum ada program seleksi"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {en
              ? "Create your first program using a preset to get pre-configured document slots and verification rules."
              : "Buat program pertama dengan preset untuk langsung mendapat daftar dokumen dan aturan yang umum dipakai."}
          </p>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            {en ? "New Program" : "Buat Program"}
          </button>
        </div>
      )}

      {programs && programs.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5">
                  {en ? "Program name" : "Nama program"}
                </th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">
                  {en ? "Required docs" : "Dokumen diminta"}
                </th>
                <th className="px-4 py-2.5">{en ? "Created" : "Dibuat"}</th>
                <th className="px-4 py-2.5 text-right">
                  {en ? "Actions" : "Aksi"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {programs.map((p) => (
                <tr
                  key={p.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onOpenApplicants(p.id)}
                      className="text-left font-medium text-slate-900 hover:text-teal-800 hover:underline dark:text-white dark:hover:text-teal-400"
                    >
                      {p.title}
                    </button>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-400">
                        /apply/{p.slug}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyApplyLink(p)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/60"
                        title={en ? "Copy public apply link" : "Salin tautan pendaftaran"}
                      >
                        {copiedId === p.id ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedId === p.id
                          ? en
                            ? "Copied"
                            : "Disalin"
                          : en
                            ? "Copy link"
                            : "Salin"}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={en ? "Program status" : "Status program"}
                      value={p.status}
                      onChange={(e) =>
                        void handleStatusChange(
                          p,
                          e.target.value as "draft" | "open" | "closed",
                        )
                      }
                      className={`rounded px-2 py-1 text-xs font-medium cursor-pointer border-0 focus:ring-1 focus:ring-teal-700 ${STATUS_STYLES[p.status]}`}
                    >
                      <option value="open">{en ? "Open" : STATUS_LABELS.open}</option>
                      <option value="draft">{en ? "Draft" : STATUS_LABELS.draft}</option>
                      <option value="closed">{en ? "Closed" : STATUS_LABELS.closed}</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-700 dark:text-slate-300">
                    {p.requirementCount}
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                    {dateFormat.format(new Date(p.createdAt))}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenApplicants(p.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
                      >
                        <Users className="h-3.5 w-3.5" />
                        {en ? "Applicants" : "Pendaftar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRules(p.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Settings2 className="h-3.5 w-3.5" />
                        {en ? "Rules" : "Aturan"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CreateProgramForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (id: string) => void;
}) {
  const { locale } = useI18n();
  const en = locale === "en";

  const [title, setTitle] = useState("");
  const [preset, setPreset] = useState<PresetKey>("cpns");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { program } = await api<{ program: ProgramDetail }>("/programs", {
        method: "POST",
        body: JSON.stringify({ title, preset }),
      });
      onCreated(program.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : en
            ? "Failed to create program."
            : "Gagal membuat program.",
      );
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
        {en ? "New selection program" : "Program baru"}
      </h2>

      <label
        htmlFor="program-title"
        className="mt-4 block text-sm font-medium text-slate-700 dark:text-slate-200"
      >
        {en ? "Program title" : "Nama program"}
      </label>
      <input
        id="program-title"
        type="text"
        required
        minLength={3}
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={
          en
            ? "e.g. 2026 Data Analyst Civil Service Cohort"
            : "Contoh: Seleksi Analis Data 2026"
        }
        className="mt-1 w-full max-w-xl rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
      />

      <fieldset className="mt-5">
        <legend className="text-sm font-medium text-slate-700 dark:text-slate-200">
          {en ? "Start from template" : "Mulai dari"}
        </legend>
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          {PRESET_KEYS.map((key) => {
            const p = en ? PRESET_LABELS_EN[key] : PROGRAM_PRESETS[key];
            const active = preset === key;
            return (
              <label
                key={key}
                className={`cursor-pointer rounded-md border p-3 transition-colors ${
                  active
                    ? "border-teal-700 bg-teal-50/60 ring-1 ring-teal-700 dark:bg-teal-950/50 dark:border-teal-500"
                    : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"
                }`}
              >
                <input
                  type="radio"
                  name="preset"
                  value={key}
                  checked={active}
                  onChange={() => setPreset(key)}
                  className="sr-only"
                />
                <span className="block text-sm font-medium text-slate-900 dark:text-white">
                  {p.label}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {p.summary}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {error && (
        <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="mt-5 flex items-center gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {en ? "Create & configure rules" : "Buat dan atur aturan"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {en ? "Cancel" : "Batal"}
        </button>
      </div>
    </form>
  );
}
