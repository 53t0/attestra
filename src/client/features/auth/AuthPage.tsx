import { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { AttestraLogo } from "@/client/components/AttestraLogo";
import { authClient } from "@/client/lib/auth-client";
import { LanguageToggle, useI18n } from "@/client/lib/i18n";
import { ThemeToggle } from "@/client/lib/theme";

const AUTH_COPY = {
  en: {
    headline:
      "Verify applicant dossiers faster, consistently, and with full auditability.",
    sub: "Built for civil service selection, scholarship committees, and institutional hiring. AI reads documents, checks rule compliance, and routes ambiguous files to human reviewers.",
    passLabel: "PASS (MS) — All criteria met with high confidence",
    reviewLabel:
      "Needs Review — Blurry scans or minor discrepancies escalated to reviewers",
    failLabel: "FAIL (TMS) — Objective rule violations backed by document evidence",
    tabLogin: "Sign In",
    tabRegister: "Create Account",
    titleLogin: "Sign in to Workspace",
    titleRegister: "Create Reviewer Account",
    subLogin: "Enter your institutional email and password.",
    subRegister: "After signing up, create or join an organization workspace.",
    nameLabel: "Full Name",
    namePlaceholder: "e.g. Sarah Johnson",
    emailLabel: "Email",
    emailPlaceholder: "name@institution.org",
    passField: "Password",
    passPlaceholder: "Minimum 8 characters",
    submitLogin: "Sign In",
    submitRegister: "Create Account",
    backHome: "Back to home",
    errLogin: "Invalid email or password.",
    errRegister: "Registration failed. Please check your details.",
    errNet: "Network error. Please try again.",
  },
  id: {
    headline:
      "Verifikasi berkas pendaftar lebih cepat, terukur, dan dapat diaudit.",
    sub: "Asisten verifikasi untuk panitia seleksi CPNS, beasiswa, dan rekrutmen instansi. AI membaca dokumen, memeriksa kesesuaian syarat, dan menandai berkas yang perlu dicek ulang oleh verifikator.",
    passLabel:
      "MS (Memenuhi Syarat) — Seluruh kriteria lolos dengan keyakinan tinggi",
    reviewLabel:
      "Perlu Cek Kembali — Scan kurang jelas atau ada perbedaan minor untuk ditinjau manusia",
    failLabel:
      "TMS (Tidak Memenuhi Syarat) — Pelanggaran syarat objektif beserta bukti dokumen",
    tabLogin: "Masuk",
    tabRegister: "Daftar Akun Instansi",
    titleLogin: "Masuk ke Workspace",
    titleRegister: "Buat Akun Verifikator",
    subLogin: "Gunakan email dan kata sandi akun instansi Anda.",
    subRegister:
      "Setelah mendaftar, Anda dapat membuat atau bergabung ke instansi.",
    nameLabel: "Nama Lengkap",
    namePlaceholder: "Contoh: Dina Kusuma",
    emailLabel: "Email",
    emailPlaceholder: "nama@instansi.go.id",
    passField: "Kata Sandi",
    passPlaceholder: "Minimal 8 karakter",
    submitLogin: "Masuk",
    submitRegister: "Buat Akun",
    backHome: "Kembali ke beranda",
    errLogin: "Email atau kata sandi tidak sesuai.",
    errRegister: "Pendaftaran gagal. Periksa data Anda.",
    errNet: "Terjadi kesalahan jaringan.",
  },
} as const;

export function AuthPage({ onBackHome }: { onBackHome?: () => void }) {
  const { locale } = useI18n();
  const t = AUTH_COPY[locale];

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === "login") {
        const res = await authClient.signIn.email({ email, password });
        if (res.error) {
          setError(res.error.message || t.errLogin);
        }
      } else {
        const res = await authClient.signUp.email({
          name: name.trim(),
          email,
          password,
        });
        if (res.error) {
          setError(res.error.message || t.errRegister);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errNet);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      <section className="lg:w-5/12 bg-teal-900 text-white px-8 py-12 lg:px-12 lg:py-16 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <AttestraLogo size={30} inverted />
            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-100 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t.backHome}
              </button>
            )}
          </div>

          <h1 className="mt-10 text-2xl lg:text-3xl font-semibold leading-tight text-white">
            {t.headline}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-teal-100/90 max-w-md">
            {t.sub}
          </p>
        </div>

        <div className="mt-10 border-t border-teal-800 pt-6 space-y-3 text-xs text-teal-100/90">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400" />
            <span>{t.passLabel}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400" />
            <span>{t.reviewLabel}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400" />
            <span>{t.failLabel}</span>
          </div>
        </div>
      </section>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 relative dark:bg-slate-950">
        <div className="absolute right-6 top-6 flex items-center gap-2">
          <ThemeToggle />
          <LanguageToggle />
        </div>

        <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex border-b border-slate-200 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`pb-3 px-1 mr-6 text-sm font-medium border-b-2 transition-colors ${
                mode === "login"
                  ? "border-teal-700 text-teal-800"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.tabLogin}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
                mode === "register"
                  ? "border-teal-700 text-teal-800"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.tabRegister}
            </button>
          </div>

          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {mode === "login" ? t.titleLogin : t.titleRegister}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {mode === "login" ? t.subLogin : t.subRegister}
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "register" && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  {t.nameLabel}
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.namePlaceholder}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                {t.emailLabel}
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                {t.passField}
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.passPlaceholder}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700"
              />
            </div>

            {error && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-teal-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 transition-colors"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "login" ? t.submitLogin : t.submitRegister}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
