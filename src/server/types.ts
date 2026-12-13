export interface EnvBindings {
  DATABASE_URL?: string;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_STORAGE_BUCKET?: string;
  GEMINI_API_KEY?: string;
  MAX_DAILY_AI_VERIFICATIONS?: string;
  MAX_STORAGE_TOTAL_MB?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthSession {
  id: string;
  userId: string;
  activeOrganizationId?: string | null;
}

export interface AppEnv {
  Bindings: EnvBindings;
  Variables: {
    user: AuthUser;
    session: AuthSession;
    organizationId: string;
  };
}
