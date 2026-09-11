import path from "node:path";

export function loadScriptEnvironment(projectDirectory) {
  const environmentFile =
    process.env.APP_ENV_FILE ||
    (process.env.NODE_ENV === "production"
      ? ""
      : path.join(projectDirectory, ".env.local"));

  if (!environmentFile) {
    return;
  }

  try {
    process.loadEnvFile(environmentFile);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }
}
