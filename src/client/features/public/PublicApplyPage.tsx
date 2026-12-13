import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Upload,
} from "lucide-react";
import { AttestraLogo } from "@/client/components/AttestraLogo";
import { prepareDocumentFile } from "@/client/lib/compress";
import { LanguageToggle, useI18n } from "@/client/lib/i18n";
import { ThemeToggle } from "@/client/lib/theme";

interface PublicProgramInfo {
  program: {
    id: string;
    title: string;
    slug: string;
    description: string;
    organizationName: string;
  };
  requirements: Array<{
    id: string;
    docType: string;
    label: string;
    isRequired: boolean;
  }>;
}

export function PublicApplyPage({ slug }: { slug: string }) {
  const { locale } = useI18n();
  const en = locale === "en";

  const [info, setInfo] = useState<PublicProgramInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [email, setEmail] = useState("");
  const [files, setFiles] = useState<Record<string, File>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{
    registrationNumber: string;
    fullName: string;
    uploadedCount: number;
  } | null>(null);

  useEffect(() => {
    fetch(`/api/public/programs/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as PublicProgramInfo & {
          error?: string;
        };
        if (!res.ok) {
          throw new Error(
            data.error ??
              (en ? "Program unavailable." : "Program tidak tersedia."),
          );
        }
        setInfo(data);
      })
      .catch((err: Error) => setLoadError(err.message));
  }, [slug, en]);

  const handleFilePick = async (reqId: string, picked: File | null) => {
    if (!picked) return;
    setSubmitError(null);
    try {
      const prepared = await prepareDocumentFile(picked);
      setFiles((prev) => ({ ...prev, [reqId]: prepared }));
    } catch (err) {
      setSubmitError(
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
    if (!info) return;
    setSubmitError(null);

    for (const req of info.requirements) {
      if (req.isRequired && !files[req.id]) {
        setSubmitError(
          en
            ? `Required document "${req.label}" is missing.`
            : `Dokumen wajib "${req.label}" belum dilampirkan.`,
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("fullName", fullName.trim());
      fd.append("registrationNumber", registrationNumber.trim());
      fd.append("email", email.trim());
      for (const [reqId, file] of Object.entries(files)) {
        fd.append(`file_${reqId}`, file);
      }

      const res = await fetch(
        `/api/public/programs/${encodeURIComponent(slug)}/apply`,
        {
          method: "POST",
          body: fd,
        },
      );
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        registrationNumber?: string;
        fullName?: string;
        uploadedCount?: number;
      };
      if (!res.ok) {
        throw new Error(
          data.error ??
            (en ? "Submission failed." : "Pendaftaran gagal dikirim."),
        );
      }

      setSubmitted({
        registrationNumber: data.registrationNumber ?? registrationNumber,
        fullName: data.fullName ?? fullName,
        uploadedCount: data.uploadedCount ?? Object.keys(files).length,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : en
            ? "Failed to submit documents."
            : "Gagal mengirim berkas.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="flex items-center justify-between">
          <AttestraLogo size={26} />
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <LanguageToggle />
            <a
              href="/"
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              {en ? "Reviewer Sign In" : "Login Panitia"}
            </a>
          </div>
        </header>

        {loadError && (
          <div className="rounded-lg border border-rose-200 bg-white p-6 text-center space-y-2 dark:border-rose-900/50 dark:bg-slate-900">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
            <h1 className="text-base font-semibold text-slate-900 dark:text-white">
              {en ? "Portal Unavailable" : "Portal Tidak Tersedia"}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {loadError}
            </p>
          </div>
        )}

        {!info && !loadError && (
          <div className="rounded-lg border border-slate-200 bg-white p-8 flex items-center justify-center gap-2 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-400" />
            {en ? "Loading program details..." : "Memuat informasi program..."}
          </div>
        )}

        {info && submitted && (
          <div className="rounded-lg border border-emerald-200 bg-white p-7 space-y-4 dark:border-emerald-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {en ? "Dossier Submitted" : "Berkas Berhasil Dikirim"}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {info.program.organizationName} &mdash; {info.program.title}
                </p>
              </div>
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-sm space-y-1 dark:border-slate-800 dark:bg-slate-800">
              <div>
                {en ? "Applicant Name:" : "Nama Pelamar:"}{" "}
                <strong>{submitted.fullName}</strong>
              </div>
              <div>
                {en ? "Registration Number:" : "Nomor Registrasi:"}{" "}
                <strong className="font-mono">
                  {submitted.registrationNumber}
                </strong>
              </div>
              <div>
                {en ? "Files Received:" : "Total Berkas Diterima:"}{" "}
                <strong>
                  {submitted.uploadedCount}{" "}
                  {en ? "documents" : "dokumen"}
                </strong>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              {en
                ? `Your documents will be reviewed by ${info.program.organizationName}. Keep your registration number above as proof of submission.`
                : `Berkas Anda akan diperiksa oleh tim verifikator ${info.program.organizationName}. Simpan nomor registrasi di atas sebagai bukti pengiriman.`}
            </p>
          </div>
        )}

        {info && !submitted && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-7 space-y-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="text-xs font-medium text-teal-800 dark:text-teal-400">
                {info.program.organizationName}
              </div>
              <h1 className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">
                {info.program.title}
              </h1>
              {info.program.description && (
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">
                  {info.program.description}
                </p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                    {en ? "Full Name" : "Nama Lengkap"}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={en ? "As shown on ID" : "Sesuai KTP"}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                    {en ? "Registration / ID Number" : "Nomor Registrasi / NIK"}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="REG-2026-001"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                  {en ? "Email (optional)" : "Email (opsional)"}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="applicant@example.org"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  {en ? "Upload Required Documents" : "Unggah Dokumen Persyaratan"}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {en
                    ? "PDF, JPG, PNG, or WebP (max 2 MB per file)."
                    : "Format PDF, JPG, PNG, atau WebP (maksimal 2 MB per berkas)."}
                </p>

                {info.requirements.map((req) => {
                  const picked = files[req.id];
                  return (
                    <div
                      key={req.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border border-slate-200 p-3.5 dark:border-slate-700"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          {req.label}
                          {req.isRequired && (
                            <span className="ml-1 text-rose-600">*</span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          {picked ? (
                            <>
                              <FileCheck2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate text-emerald-800 dark:text-emerald-400 font-medium">
                                {picked.name} ({Math.round(picked.size / 1024)} KB)
                              </span>
                            </>
                          ) : (
                            <span>
                              {en ? "No file selected" : "Belum ada berkas dipilih"}
                            </span>
                          )}
                        </div>
                      </div>

                      <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                        <Upload className="h-3.5 w-3.5" />
                        {picked
                          ? en
                            ? "Replace File"
                            : "Ganti File"
                          : en
                            ? "Choose File"
                            : "Pilih File"}
                        <input
                          type="file"
                          accept=".pdf,image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) =>
                            void handleFilePick(
                              req.id,
                              e.target.files?.[0] ?? null,
                            )
                          }
                        />
                      </label>
                    </div>
                  );
                })}
              </div>

              {submitError && (
                <div className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {en ? "Submit Application" : "Kirim Berkas Pendaftaran"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
