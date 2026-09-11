import path from "node:path";
import { fileURLToPath } from "node:url";

import { createApplicationIndexes } from "../lib/application-indexes.js";
import { loadScriptEnvironment } from "./load-environment.js";

const currentFile = fileURLToPath(import.meta.url);
const projectDirectory = path.resolve(path.dirname(currentFile), "..");

export async function createIndexes() {
  loadScriptEnvironment(projectDirectory);

  const { closeDb, connectDb, db } = await import("../lib/db.js");

  try {
    await connectDb();
    const indexNames = await createApplicationIndexes(db);

    console.log(
      `Application indexes are ready in database "${db.databaseName}": ${indexNames.join(", ")}`,
    );
  } finally {
    await closeDb();
  }
}

const executedFile = process.argv[1] ? path.resolve(process.argv[1]) : null;

if (executedFile === currentFile) {
  createIndexes().catch((error) => {
    console.error("Application indexes could not be created.", error);
    process.exitCode = 1;
  });
}
