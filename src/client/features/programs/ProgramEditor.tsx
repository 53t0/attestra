import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { api } from "@/client/lib/api";
import { useI18n } from "@/client/lib/i18n";
import { useToast } from "@/client/lib/toast";
import {
  DOC_TYPES,
  DOC_TYPE_LABELS,
  PROGRAM_STATUSES,
  type DocType,
} from "@/shared/schemas";
import { RuleListEditor } from "./RuleListEditor";
import { STATUS_LABELS, type ProgramDetail, type Requirement } from "./types";

const inputClass =
  "w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t border-slate-200 py-6 dark:border-slate-800 lg:grid-cols-[16rem_1fr]">
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function ProgramEditor({
  programId,
  onBack,
}: {
  programId: string;
  onBack: () => void;
}) {
  const { locale } = useI18n();
  const toast = useToast();
  const en = locale === "en";

  const [draft, setDraft] = useState<ProgramDetail | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api<{ program: ProgramDetail }>(`/programs/${programId}`)
      .then((d) => setDraft(d.program))
      .catch((e: Error) => setError(e.message));
  }, [programId]);

  if (!draft) {
    return (
      <div className="space-y-3">
        <BackButton onBack={onBack} en={en} />
        {error ? (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-400" />
            {en ? "Loading program..." : "Memuat program..."}
          </div>
        )}
      </div>
    );
  }

  const patch = (partial: Partial<ProgramDetail>) => {
    setDraft({ ...draft, ...partial });
    setDirty(true);
    setSavedAt(null);
  };

  const updateRequirement = (id: string, partial: Partial<Requirement>) =>
    patch({
      requirements: draft.requirements.map((r) =>
        r.id === id ? { ...r, ...partial } : r,
      ),
    });

  const publicUrl = `${window.location.origin}/apply/${draft.slug}`;

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const { program } = await api<{ program: ProgramDetail }>(
        `/programs/${draft.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            title: draft.title,
            description: draft.description,
            status: draft.status,
            slug: draft.slug,
            globalRules: draft.globalRules,
            aiConfig: draft.aiConfig,
            requirements: draft.requirements.map(
              ({ id, docType, label, isRequired, rules }) => ({
                id,
                docType,
                label,
                isRequired,
                rules,
              }),
            ),
          }),
        },
      );
      setDraft(program);
      setDirty(false);
      setSavedAt(new Date());
      toast.success(en ? "Program saved!" : "Perubahan program tersimpan!");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : en
            ? "Failed to save program."
            : "Gagal menyimpan program.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const confirmMsg = en
      ? `Delete program "${draft.title}"? This action cannot be undone.`
      : `Hapus program "${draft.title}"? Tindakan ini tidak bisa dibatalkan.`;
    if (!window.confirm(confirmMsg)) {
      return;
    }
    try {
      await api(`/programs/${draft.id}`, { method: "DELETE" });
      onBack();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : en
            ? "Failed to delete program."
            : "Gagal menghapus program.",
      );
    }
  };

  return (
    <div>
      <BackButton onBack={onBack} en={en} />

      <div className="sticky top-14 z-10 -mx-4 mt-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/95 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/95 sm:-mx-6 sm:px-6">
        <input
          type="text"
          aria-label={en ? "Program name" : "Nama program"}
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
          className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-xl font-semibold text-slate-900 hover:border-slate-300 focus:border-teal-700 focus:bg-white focus:outline-none dark:text-white dark:focus:bg-slate-900"
        />
        <div className="flex items-center gap-3">
          <span
            className="text-xs text-slate-500 dark:text-slate-400"
            aria-live="polite"
          >
            {dirty
              ? en
                ? "Unsaved changes"
                : "Ada perubahan belum disimpan"
              : savedAt
                ? en
                  ? "Saved"
                  : "Perubahan tersimpan"
                : ""}
          </span>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {en ? "Save changes" : "Simpan perubahan"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="mt-2">
        <Section
          title={en ? "Application status" : "Status pendaftaran"}
          hint={
            en
              ? "Public apply links only accept submissions when status is Open."
              : "Tautan publik hanya menerima berkas saat status Dibuka."
          }
        >
          <div
            className="inline-flex rounded-md border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
            role="radiogroup"
          >
            {PROGRAM_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={draft.status === s}
                onClick={() => patch({ status: s })}
                className={`rounded px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  draft.status === s
                    ? "bg-teal-700 text-white"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {en
                  ? s === "open"
                    ? "Open"
                    : s === "closed"
                      ? "Closed"
                      : "Draft"
                  : STATUS_LABELS[s]}
              </button>
            ))}
          </div>

          <label
            htmlFor="program-desc"
            className="mt-5 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            {en ? "Applicant description" : "Deskripsi untuk pelamar"}
          </label>
          <textarea
            id="program-desc"
            rows={3}
            value={draft.description}
            onChange={(e) => patch({ description: e.target.value })}
            placeholder={
              en
                ? "Eligibility summary, required qualifications, and submission deadline."
                : "Formasi, kualifikasi singkat, dan batas waktu pendaftaran."
            }
            className={`mt-1 max-w-2xl resize-y ${inputClass}`}
          />
        </Section>

        <Section
          title={en ? "Public apply link" : "Tautan pendaftaran"}
          hint={
            en
              ? "Share this URL so applicants can upload documents directly."
              : "Bagikan ke pelamar agar mereka mengunggah berkas sendiri."
          }
        >
          <div className="flex max-w-2xl items-stretch overflow-hidden rounded-md border border-slate-300 bg-white focus-within:border-teal-700 focus-within:ring-1 focus-within:ring-teal-700 dark:border-slate-700 dark:bg-slate-800">
            <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
              /apply/
            </span>
            <input
              type="text"
              aria-label="Slug"
              value={draft.slug}
              onChange={(e) =>
                patch({
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
                })
              }
              className="min-w-0 flex-1 bg-transparent px-3 py-2 font-mono text-sm text-slate-800 focus:outline-none dark:text-slate-100"
            />
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(publicUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
                toast.success(
                  en ? "Apply link copied!" : "Tautan pendaftaran disalin!",
                );
              }}
              className="inline-flex items-center gap-1.5 border-l border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied
                ? en
                  ? "Copied"
                  : "Tersalin"
                : en
                  ? "Copy link"
                  : "Salin tautan"}
            </button>
          </div>
          {dirty && (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {en
                ? "Save changes before sharing this link."
                : "Simpan perubahan dulu sebelum membagikan tautan."}
            </p>
          )}
        </Section>

        <Section
          title={en ? "Required documents" : "Dokumen yang diminta"}
          hint={
            en
              ? "Write rules in plain language. AI uses these instructions to evaluate each file."
              : "Tulis aturan per dokumen dalam kalimat biasa. AI membaca instruksi ini saat memeriksa berkas."
          }
        >
          <div className="space-y-4">
            {draft.requirements.map((req, index) => (
              <div
                key={req.id}
                className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-end gap-3">
                  <div className="w-8 pb-2 text-sm font-medium tabular-nums text-slate-400">
                    {index + 1}.
                  </div>
                  <div className="min-w-48 flex-1">
                    <label
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400"
                      htmlFor={`label-${req.id}`}
                    >
                      {en ? "Document name" : "Nama dokumen"}
                    </label>
                    <input
                      id={`label-${req.id}`}
                      type="text"
                      value={req.label}
                      onChange={(e) =>
                        updateRequirement(req.id, { label: e.target.value })
                      }
                      className={`mt-1 ${inputClass}`}
                    />
                  </div>
                  <div className="w-48">
                    <label
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400"
                      htmlFor={`type-${req.id}`}
                    >
                      {en ? "Type" : "Jenis"}
                    </label>
                    <select
                      id={`type-${req.id}`}
                      value={req.docType}
                      onChange={(e) =>
                        updateRequirement(req.id, {
                          docType: e.target.value as DocType,
                        })
                      }
                      className={`mt-1 ${inputClass}`}
                    >
                      {DOC_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {DOC_TYPE_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="flex items-center gap-2 pb-2 text-sm text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={req.isRequired}
                      onChange={(e) =>
                        updateRequirement(req.id, {
                          isRequired: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                    />
                    {en ? "Required" : "Wajib"}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        requirements: draft.requirements.filter(
                          (r) => r.id !== req.id,
                        ),
                      })
                    }
                    disabled={draft.requirements.length === 1}
                    aria-label={`Delete document ${req.label}`}
                    className="mb-1 rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 disabled:pointer-events-none disabled:opacity-40 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 pl-11">
                  <RuleListEditor
                    rules={req.rules}
                    onChange={(rules) => updateRequirement(req.id, { rules })}
                    emptyText={
                      en
                        ? "No specific rules yet. AI will verify the document type matches."
                        : "Belum ada aturan. AI hanya memastikan jenis dokumen sesuai."
                    }
                    addLabel={en ? "Add rule" : "Tambah aturan"}
                  />
                </div>
              </div>
            ))}

            {draft.requirements.length < 10 && (
              <button
                type="button"
                onClick={() =>
                  patch({
                    requirements: [
                      ...draft.requirements,
                      {
                        id: `new-${crypto.randomUUID()}`,
                        docType: "lainnya",
                        label: "",
                        isRequired: true,
                        rules: [],
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:border-teal-700 hover:text-teal-800 dark:border-slate-700 dark:text-slate-300 dark:hover:border-teal-500"
              >
                <Plus className="h-4 w-4" />
                {en ? "Add document" : "Tambah dokumen"}
              </button>
            )}
          </div>
        </Section>

        <Section
          title={en ? "Cross-document rules" : "Aturan lintas dokumen"}
          hint={
            en
              ? "Checked across multiple uploaded files simultaneously, such as name consistency or age calculation."
              : "Diperiksa dengan membandingkan beberapa dokumen sekaligus, misalnya kesamaan nama atau usia dari tanggal lahir."
          }
        >
          <RuleListEditor
            rules={draft.globalRules}
            onChange={(globalRules) => patch({ globalRules })}
            emptyText={
              en
                ? "No cross-document rules yet."
                : "Belum ada aturan lintas dokumen."
            }
            addLabel={
              en ? "Add cross-document rule" : "Tambah aturan lintas dokumen"
            }
          />
        </Section>

        <Section
          title={en ? "AI confidence threshold" : "Ambang keyakinan AI"}
          hint={
            en
              ? "Evaluations below this score always route to Needs Review, even if rules appear to pass."
              : "Hasil dengan keyakinan di bawah nilai ini selalu masuk antrean Perlu Cek Kembali, walaupun semua aturan terlihat lolos."
          }
        >
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={50}
              max={99}
              value={draft.aiConfig.autoApproveThreshold}
              onChange={(e) =>
                patch({
                  aiConfig: {
                    ...draft.aiConfig,
                    autoApproveThreshold: Number(e.target.value),
                  },
                })
              }
              aria-label="AI confidence threshold"
              className="w-64 accent-teal-700"
            />
            <span className="w-12 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
              {draft.aiConfig.autoApproveThreshold}%
            </span>
          </div>

          <label
            htmlFor="ai-notes"
            className="mt-5 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            {en ? "Additional AI instructions" : "Catatan tambahan untuk AI"}
          </label>
          <textarea
            id="ai-notes"
            rows={3}
            value={draft.aiConfig.customInstructions}
            onChange={(e) =>
              patch({
                aiConfig: {
                  ...draft.aiConfig,
                  customInstructions: e.target.value,
                },
              })
            }
            placeholder={
              en
                ? "Optional. e.g. Foreign diplomas require an equivalency certificate."
                : "Opsional. Contoh: ijazah luar negeri wajib disertai surat penyetaraan."
            }
            className={`mt-1 max-w-2xl resize-y ${inputClass}`}
          />
        </Section>

        <Section
          title={en ? "Delete program" : "Hapus program"}
          hint={
            en
              ? "All rules and applicant records in this program will be deleted."
              : "Seluruh aturan dan berkas pelamar program ini ikut terhapus."
          }
        >
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-4 w-4" />
            {en ? "Delete program" : "Hapus program"}
          </button>
        </Section>
      </div>
    </div>
  );
}

function BackButton({ onBack, en }: { onBack: () => void; en: boolean }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
    >
      <ArrowLeft className="h-4 w-4" />
      {en ? "All programs" : "Semua program"}
    </button>
  );
}
