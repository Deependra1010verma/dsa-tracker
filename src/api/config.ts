import dotenv from "dotenv";

type Environment = Record<string, string | undefined>;

function isVercel(env: Environment) {
  return Boolean(env.VERCEL || env.VERCEL_ENV || env.VERCEL_TARGET_ENV);
}

export function resolveConfig(env: Environment) {
  const vercel = isVercel(env);
  const target = env.VERCEL_TARGET_ENV || env.VERCEL_ENV;
  const hosted = vercel || env.NODE_ENV === "production" || Boolean(env.RAILWAY_ENVIRONMENT);
  // Only an explicitly identified Production function may use the production binding.
  const productionTarget = target === "production" && (!env.VERCEL_ENV || env.VERCEL_ENV === "production");
  const mongoVariable = vercel && !productionTarget ? "PREVIEW_MONGODB_URI" : "MONGODB_URI";
  const binding = (env[mongoVariable] || "").trim();
  // Reject an accidentally duplicated production binding before opening a preview connection.
  const sharedBinding = vercel && !productionTarget && binding === env.MONGODB_URI?.trim();
  const mongoUri = (vercel && !target) || sharedBinding ? "" : binding;
  // Retain the precedence used by the original deployed server, including mixed aliases.
  const username = (env.USERNAME || env.LOGIN_USERNAME || "").trim();
  const password = env.PASSWORD || env.LOGIN_PASSWORD || "";
  const configured = Boolean(username && password);
  const demoRequested = env.DSA_DEMO === "1" ||
    (env.NODE_ENV === "development" && env.DSA_DEMO !== "0");
  const demo = !hosted && !mongoUri && demoRequested && !username && !password && !env.JWT_SECRET && !env.SESSION_SECRET;
  const temporary = !hosted && !mongoUri && (demo || env.NODE_ENV === "test");
  const missingPrivateSettings = [
    ...(!mongoUri ? [mongoVariable] : []),
    ...(!username ? ["USERNAME or LOGIN_USERNAME"] : []),
    ...(!password ? ["PASSWORD or LOGIN_PASSWORD"] : []),
  ];
  return {
    vercel, hosted, mongoUri, mongoVariable, username, password, configured, temporary, demo, missingPrivateSettings,
    signingSecret: env.JWT_SECRET || env.SESSION_SECRET || password,
  };
}

if (!isVercel(process.env) && !process.env.RAILWAY_ENVIRONMENT &&
    process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "test") {
  dotenv.config({ path: process.env.DOTENV_CONFIG_PATH || ".env", quiet: true });
}

export const config = resolveConfig(process.env);
