"use server";

import { Binary, ObjectId } from "mongodb";

import {
  redirectToPersonalChores,
  refreshChoreReviewPages,
} from "@/app/actions/chore-reviews/shared.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { notifyHouseholdAdmins } from "@/lib/notifications.js";

const MAXIMUM_IMAGE_SIZE = 5 * 1024 * 1024;

// Teacher: 0xff 같은 값은 파일 앞부분 바이트를 검사하는 16진수입니다. 파일명·브라우저 MIME과 실제 내용이 다를 수 있음을 확인하고, 검사 → MongoDB Binary 저장 → 이미지 API 응답 경로를 따라가 보기.
function getImageType(bytes) {
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  const isWebp =
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  if (isJpeg) {
    return "image/jpeg";
  }

  if (isPng) {
    return "image/png";
  }

  if (isWebp) {
    return "image/webp";
  }

  return null;
}

export async function submitChoreCompletionAction(formData) {
  const { session, user } = await requireCurrentUser();
  const choreId = formData.get("choreId");
  const image = formData.get("image");

  if (
    !user.householdId ||
    user.participatesAsMember === false ||
    typeof choreId !== "string" ||
    !ObjectId.isValid(choreId)
  ) {
    redirectToPersonalChores("The chore could not be submitted.");
  }

  if (!image || typeof image.arrayBuffer !== "function" || image.size === 0) {
    redirectToPersonalChores("Choose a confirmation image.");
  }

  if (image.size > MAXIMUM_IMAGE_SIZE) {
    redirectToPersonalChores("The confirmation image must be 5 MB or smaller.");
  }

  const imageBytes = new Uint8Array(await image.arrayBuffer());
  const contentType = getImageType(imageBytes);

  if (!contentType || image.type !== contentType) {
    redirectToPersonalChores("Upload a JPEG, PNG, or WebP image.");
  }

  const choreObjectId = new ObjectId(choreId);
  const chore = await db.collection("chores").findOne(
    {
      _id: choreObjectId,
      householdId: user.householdId,
      user: session.user.id,
      status: "pending",
      assignmentRotationId: { $exists: false },
    },
    { projection: { description: 1 } },
  );

  if (!chore) {
    redirectToPersonalChores(
      "Only a pending chore assigned to you can be submitted.",
    );
  }

  const imageObjectId = new ObjectId();
  const now = new Date();

  await db.collection("chore_images").insertOne({
    _id: imageObjectId,
    householdId: user.householdId,
    choreId,
    userId: session.user.id,
    contentType,
    size: imageBytes.byteLength,
    data: new Binary(imageBytes),
    createdAt: now,
  });

  const result = await db.collection("chores").updateOne(
    {
      _id: choreObjectId,
      householdId: user.householdId,
      user: session.user.id,
      status: "pending",
      assignmentRotationId: { $exists: false },
    },
    {
      $set: {
        imageurl: `/api/chore-images/${imageObjectId.toHexString()}`,
        status: "pending_review",
        submittedAt: now,
      },
      $unset: {
        completionRating: "",
        completionReviewMessage: "",
        declineReason: "",
        reviewedAt: "",
        reviewedBy: "",
      },
    },
  );

  if (result.modifiedCount !== 1) {
    await db.collection("chore_images").deleteOne({ _id: imageObjectId });
    redirectToPersonalChores("The chore changed before it could be submitted.");
  }

  await notifyHouseholdAdmins({
    householdId: user.householdId,
    messageKey: "notifications.chorePending",
    messageParams: { description: chore.description, name: user.name },
    settingName: "pendingChoreCompletions",
    type: "chore_completion_pending",
  });

  refreshChoreReviewPages();
  redirectToPersonalChores("Chore submitted for administrator review.");
}
