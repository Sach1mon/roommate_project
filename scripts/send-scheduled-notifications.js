import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadScriptEnvironment } from "./load-environment.js";

const currentFile = fileURLToPath(import.meta.url);
const projectDirectory = path.resolve(path.dirname(currentFile), "..");

// Teacher: 이 스크립트는 알림을 한 번 검사하고 끝납니다. 함수 이름만으로 정기 실행이 생기지 않으므로 npm script와 별도 실행 주체를 찾아보기. 환경 로드 뒤 동적 import를 하는 순서도 설명해 보기.
export async function sendScheduledNotifications() {
  loadScriptEnvironment(projectDirectory);

  const [{ closeDb, connectDb }, { createScheduledNotifications }] =
    await Promise.all([
      import("../lib/db.js"),
      import("../lib/notification-reminders.js"),
    ]);

  try {
    await connectDb();
    const result = await createScheduledNotifications();

    console.log(
      [
        "Scheduled notification check completed.",
        `${result.processedUserCount} users processed,`,
        `${result.skippedUserCount} users skipped,`,
        `${result.failedUserCount} users failed.`,
      ].join(" "),
    );

    if (result.failedUserCount) {
      throw new Error(
        "One or more users could not be checked for scheduled notifications.",
      );
    }
  } finally {
    await closeDb();
  }
}

const executedFile = process.argv[1] ? path.resolve(process.argv[1]) : null;

if (executedFile === currentFile) {
  sendScheduledNotifications().catch((error) => {
    console.error("The scheduled notification check failed.", error);
    process.exitCode = 1;
  });
}
