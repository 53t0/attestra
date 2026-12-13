import { useState } from "react";
import { Building2, Loader2, LogOut } from "lucide-react";
import { authClient } from "@/client/lib/auth-client";
import { LanguageToggle, useI18n } from "@/client/lib/i18n";
import { ThemeToggle } from "@/client/lib/theme";

interface OnboardingOrgPageProps {
  userName: string;
  onCreated: () => Promise<void>;
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function OnboardingOrgPage({
  userName,
  onCreated,
}: OnboardingOrgPageProps) {
  const { locale } = useI18n();
  const en = locale === "en";

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugEdited) {
      setSlug(toSlug(val));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const cleanSlug = toSlug(slug || name);
      if (!cleanSlug) {
        setError(
          en
            ? "Organization slug is required (letters/numbers)."
            : "Slug instansi wajib diisi (huruf/angka).",
        );
        setSubmitting(false);
        return;
      }

      const res = await authClient.organization.create({
        name: name.trim(),
        slug: cleanSlug,
      });

      if (res.error) {
        setError(
          res.error.message ||
            (en
              ? "Failed to create organization workspace."
              : "Gagal membuat workspace instansi."),
        );
        setSubmitting(false);
        return;
      }

      if (res.data?.id) {
        await authClient.organization.setActive({
          organizationId: res.data.id,
        });
      }

      await onCreated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : en
            ? "An error occurred while creating the organization."
            : "Terjadi kesalahan saat membuat instansi.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto mb-3 flex w-full max-w-lg justify-end gap-2">
        <ThemeToggle />
        <LanguageToggle />
      </div>

      <div className="mx-auto w-full max-w-lg bg-white border border-slate-200 rounded-lg p-7 dark:bg-slate-900 dark:border-slate-800">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-700 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-slate-900 dark:text-white">
                {en
                  ? "Create Organization Workspace"
                  : "Buat Workspace Instansi"}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {en ? `Signed in as ${userName}` : `Masuk sebagai ${userName}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => authClient.signOut()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            {en ? "Sign Out" : "Keluar"}
          </button>
        </div>

        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          {en
            ? "Each organization maintains strictly isolated selection programs, applicants, and verification rules."
            : "Setiap instansi atau organisasi memiliki data program, pelamar, dan aturan verifikasi yang terpisah secara ketat."}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="org-name"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1"
            >
              {en ? "Organization Name" : "Nama Instansi / Organisasi"}
            </label>
            <input
              id="org-name"
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={
                en ? "e.g. Civic Screening Board" : "Contoh: Panitia Seleksi Pusat"
              }
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="org-slug"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1"
            >
              {en ? "Organization Slug" : "Identifier / Slug Instansi"}
            </label>
            <input
              id="org-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(toSlug(e.target.value));
              }}
              placeholder={en ? "civic-screening-board" : "panitia-seleksi-pusat"}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono text-slate-800 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 transition-colors"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {en ? "Create Workspace & Continue" : "Buat Workspace & Lanjutkan"}
          </button>
        </form>
      </div>
    </div>
  );
}
