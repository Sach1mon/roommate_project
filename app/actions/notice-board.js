"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireHouseholdMember } from "@/lib/current-user.js";
import {
  createNoticeBoardComment,
  createNoticeBoardPost,
} from "@/lib/notice-board.js";

function readTextValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

function redirectToNoticeBoard(
  notice,
  householdId,
  postId = "",
  section = "",
) {
  const postQuery = postId ? `&post=${postId}` : "";
  const hash = section ? `#${section}` : "";

  redirect(
    `/notice-board?householdId=${householdId}&notice=${notice}${postQuery}${hash}`,
  );
}

function refreshNoticeBoardPages() {
  revalidatePath("/dashboard");
  revalidatePath("/notice-board");
}

export async function createPostAction(formData) {
  const submittedHouseholdId = readTextValue(formData, "householdId");
  const { householdId, user } =
    await requireHouseholdMember(submittedHouseholdId);

  const title = readTextValue(formData, "title");
  const content = readTextValue(formData, "content");

  if (!title || title.length > 100) {
    redirectToNoticeBoard(
      "post-title-invalid",
      householdId,
      "",
      "create-post",
    );
  }

  if (!content || content.length > 2000) {
    redirectToNoticeBoard(
      "post-content-invalid",
      householdId,
      "",
      "create-post",
    );
  }

  const postId = await createNoticeBoardPost({
    author: user,
    content,
    householdId,
    title,
  });

  refreshNoticeBoardPages();
  redirectToNoticeBoard(
    "post-created",
    householdId,
    postId,
    "selected-post",
  );
}

export async function addCommentAction(formData) {
  const submittedHouseholdId = readTextValue(formData, "householdId");
  const { householdId, user } =
    await requireHouseholdMember(submittedHouseholdId);

  const postId = readTextValue(formData, "postId");
  const content = readTextValue(formData, "content");

  if (!ObjectId.isValid(postId)) {
    redirectToNoticeBoard("post-not-found", householdId);
  }

  if (!content || content.length > 1000) {
    redirectToNoticeBoard(
      "comment-invalid",
      householdId,
      postId,
      "add-comment",
    );
  }

  const commentCreated = await createNoticeBoardComment({
    author: user,
    content,
    householdId,
    postId,
  });

  if (!commentCreated) {
    redirectToNoticeBoard("post-not-found", householdId);
  }

  refreshNoticeBoardPages();
  redirectToNoticeBoard("comment-created", householdId, postId, "comments");
}
