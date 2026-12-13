import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization } from "better-auth/plugins";
import { getDb } from "../db";
import * as schema from "../db/schema";
import type { EnvBindings } from "../types";

export function createAuth(env: EnvBindings) {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required for Better Auth");
  }
  if (!env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is required for Better Auth");
  }

  const db = getDb(env.DATABASE_URL);

  return betterAuth({
    appName: "VerifDok AI",
    baseURL: env.BETTER_AUTH_URL || "http://localhost:5173",
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    plugins: [
      organization({
        allowUserToCreateOrganization: true,
        organizationLimit: 10,
        membershipLimit: 100,
      }),
    ],
  });
}

export type AuthInstance = ReturnType<typeof createAuth>;
