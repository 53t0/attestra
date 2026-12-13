import { useState, type ReactNode } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  LogOut,
  Plus,
} from "lucide-react";
import { AttestraLogo } from "@/client/components/AttestraLogo";
import { authClient } from "@/client/lib/auth-client";
import { LanguageToggle, useI18n } from "@/client/lib/i18n";
import { ThemeToggle } from "@/client/lib/theme";

export interface OrgItem {
  id: string;
  name: string;
  slug: string;
}

interface AppShellProps {
  user: { id: string; name: string; email: string };
  organizations: OrgItem[];
  activeOrg: OrgItem;
  onSwitchOrg: (orgId: string) => Promise<void>;
  onCreateOrg: (name: string) => Promise<void>;
  children: ReactNode;
}

export function AppShell({
  user,
  organizations,
  activeOrg,
  onSwitchOrg,
  onCreateOrg,
  children,
}: AppShellProps) {
  const { locale } = useI18n();
  const en = locale === "en";

  const [menuOpen, setMenuOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newOrgName, setNewOrgName] = useState("");
  const [busy, setBusy] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    setBusy(true);
    try {
      await onCreateOrg(newOrgName.trim());
      setNewOrgName("");
      setCreating(false);
      setMenuOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-5">
            <AttestraLogo size={26} />

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Building2
                  aria-hidden="true"
                  className="h-4 w-4 text-teal-700 dark:text-teal-400"
                />
                <span className="max-w-[180px] truncate">{activeOrg.name}</span>
                <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 text-slate-500" />
              </button>

              {menuOpen && (
                <div className="absolute left-0 mt-1.5 w-72 rounded-md border border-slate-200 bg-white py-1.5 shadow-md z-30 dark:border-slate-700 dark:bg-slate-900">
                  <div className="px-3 py-1.5 text-xs font-medium text-slate-400">
                    {en ? "Switch Organization" : "Ganti Instansi"}
                  </div>
                  <div className="max-h-56 overflow-y-auto">
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        onClick={async () => {
                          setMenuOpen(false);
                          if (org.id !== activeOrg.id) {
                            await onSwitchOrg(org.id);
                          }
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-800 dark:text-slate-100">
                            {org.name}
                          </div>
                          <div className="truncate text-xs font-mono text-slate-400">
                            {org.slug}
                          </div>
                        </div>
                        {org.id === activeOrg.id && (
                          <Check
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400"
                          />
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="mt-1 border-t border-slate-100 pt-1.5 px-3 pb-1.5 dark:border-slate-800">
                    {!creating ? (
                      <button
                        type="button"
                        onClick={() => setCreating(true)}
                        className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/60"
                      >
                        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                        {en ? "Add Organization" : "Tambah Instansi Baru"}
                      </button>
                    ) : (
                      <form onSubmit={handleCreate} className="space-y-2 pt-1">
                        <label htmlFor="new-org-input" className="sr-only">
                          {en ? "New organization name" : "Nama instansi baru"}
                        </label>
                        <input
                          id="new-org-input"
                          type="text"
                          required
                          autoFocus
                          value={newOrgName}
                          onChange={(e) => setNewOrgName(e.target.value)}
                          placeholder={
                            en ? "New organization name..." : "Nama instansi baru..."
                          }
                          className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCreating(false)}
                            className="rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            {en ? "Cancel" : "Batal"}
                          </button>
                          <button
                            type="submit"
                            disabled={busy}
                            className="rounded bg-teal-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
                          >
                            {en ? "Save" : "Simpan"}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <nav
            aria-label={en ? "Workspace controls" : "Kontrol workspace"}
            className="flex items-center gap-2"
          >
            <ThemeToggle />
            <LanguageToggle />

            <div className="ml-1 flex items-center gap-3 border-l border-slate-200 pl-3 dark:border-slate-700">
              <div className="hidden md:block text-right">
                <div className="text-xs font-medium text-slate-800 dark:text-slate-100">
                  {user.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {user.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => authClient.signOut()}
                title={en ? "Sign Out" : "Keluar"}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {en ? "Sign Out" : "Keluar"}
                </span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
