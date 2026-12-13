import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { authClient } from "@/client/lib/auth-client";
import { I18nProvider, useI18n } from "@/client/lib/i18n";
import { ThemeProvider } from "@/client/lib/theme";
import { ToastProvider } from "@/client/lib/toast";
import { AuthPage } from "@/client/features/auth/AuthPage";
import { LandingPage } from "@/client/features/landing/LandingPage";
import { OnboardingOrgPage } from "@/client/features/org/OnboardingOrgPage";
import { AppShell, type OrgItem } from "@/client/components/AppShell";
import { ProgramsFeature } from "@/client/features/programs/ProgramsFeature";
import { PublicApplyPage } from "@/client/features/public/PublicApplyPage";

export default function App() {
  const applyMatch =
    typeof window !== "undefined"
      ? window.location.pathname.match(/^\/apply\/([^/]+)\/?$/)
      : null;

  return (
    <ThemeProvider>
      <I18nProvider>
        <ToastProvider>
          {applyMatch ? (
            <PublicApplyPage slug={decodeURIComponent(applyMatch[1])} />
          ) : (
            <AuthenticatedApp />
          )}
        </ToastProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

function AuthenticatedApp() {
  const { locale } = useI18n();
  const [showAuth, setShowAuth] = useState(() =>
    typeof window !== "undefined"
      ? window.location.pathname.startsWith("/login")
      : false,
  );

  const { data: sessionData, isPending: sessionLoading } =
    authClient.useSession();
  const {
    data: orgsData,
    isPending: orgsLoading,
    refetch: refetchOrgs,
  } = authClient.useListOrganizations();
  const {
    data: activeOrgData,
    isPending: activeOrgLoading,
    refetch: refetchActiveOrg,
  } = authClient.useActiveOrganization();

  const [activatingOrg, setActivatingOrg] = useState(false);

  const userId = sessionData?.user?.id;

  useEffect(() => {
    if (!userId) return;
    void refetchOrgs();
    void refetchActiveOrg();
  }, [userId, refetchOrgs, refetchActiveOrg]);

  const organizations: OrgItem[] = (orgsData ?? []).map((o) => ({
    id: o.id,
    name: o.name,
    slug: o.slug,
  }));

  const activeOrg: OrgItem | null = activeOrgData
    ? {
        id: activeOrgData.id,
        name: activeOrgData.name,
        slug: activeOrgData.slug,
      }
    : null;

  useEffect(() => {
    if (!userId || orgsLoading || activeOrgLoading) return;
    if (!activeOrg && organizations.length > 0 && !activatingOrg) {
      setActivatingOrg(true);
      void authClient.organization
        .setActive({ organizationId: organizations[0].id })
        .then(() => refetchActiveOrg())
        .finally(() => setActivatingOrg(false));
    }
  }, [
    userId,
    orgsLoading,
    activeOrgLoading,
    activeOrg,
    organizations,
    activatingOrg,
    refetchActiveOrg,
  ]);

  if (
    sessionLoading ||
    (userId && (orgsLoading || (organizations.length > 0 && !activeOrg)))
  ) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Loader2
            aria-hidden="true"
            className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-400"
          />
          {locale === "en" ? "Loading workspace..." : "Memuat sesi workspace..."}
        </div>
      </div>
    );
  }

  if (!sessionData?.user) {
    if (!showAuth) {
      return <LandingPage onOpenAuth={() => setShowAuth(true)} />;
    }
    return <AuthPage onBackHome={() => setShowAuth(false)} />;
  }

  if (organizations.length === 0) {
    return (
      <OnboardingOrgPage
        userName={sessionData.user.name}
        onCreated={async () => {
          await refetchOrgs();
          await refetchActiveOrg();
        }}
      />
    );
  }

  if (!activeOrg) {
    return null;
  }

  const handleSwitchOrg = async (orgId: string) => {
    await authClient.organization.setActive({ organizationId: orgId });
    await refetchActiveOrg();
  };

  const handleCreateOrg = async (name: string) => {
    const slug = `${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 36)}-${Math.random().toString(36).slice(2, 6)}`;
    const res = await authClient.organization.create({ name, slug });
    if (res.data?.id) {
      await authClient.organization.setActive({ organizationId: res.data.id });
    }
    await refetchOrgs();
    await refetchActiveOrg();
  };

  return (
    <AppShell
      user={{
        id: sessionData.user.id,
        name: sessionData.user.name,
        email: sessionData.user.email,
      }}
      organizations={organizations}
      activeOrg={activeOrg}
      onSwitchOrg={handleSwitchOrg}
      onCreateOrg={handleCreateOrg}
    >
      <ProgramsFeature key={activeOrg.id} />
    </AppShell>
  );
}
