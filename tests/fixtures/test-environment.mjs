// Isolate the regression runner before test modules import API configuration.
// Mongo integration fixtures construct unique database names from a loopback port.
for (const key of [
  "MONGODB_URI", "PREVIEW_MONGODB_URI", "DSA_BACKUP_MONGODB_URI", "DSA_BACKUP_DATABASE",
  "USERNAME", "PASSWORD", "LOGIN_USERNAME", "LOGIN_PASSWORD", "SESSION_SECRET", "JWT_SECRET",
  "VERCEL", "VERCEL_ENV", "VERCEL_TARGET_ENV", "RAILWAY_ENVIRONMENT", "DSA_DEMO", "DSA_RESTORE_EMPTY",
]) delete process.env[key];
process.env.NODE_ENV = "test";
process.env.DOTENV_CONFIG_PATH = "/dev/null";
