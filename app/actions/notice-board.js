"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireCurrentUser } from "@/lib/current-user.js";
import {
  createNoticeBoardComment,
  createNoticeBoardPost,
} from "@/lib/notice-board.js";

function readTextValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

function redirectToNoticeBoard(notice, postId = "", section = "") {
  const postQuery = postId ? `&post=${postId}` : "";
  const hash = section ? `#${section}` : "";

  redirect(`/notice-board?notice=${notice}${postQuery}${hash}`);
}

function refreshNoticeBoardPages() {
  revalidatePath("/dashboard");
  revalidatePath("/notice-board");
}

export async function createPostAction(formData) {
  const { user } = await requireCurrentUser();

  if (!user.householdId || !ObjectId.isValid(user.householdId)) {
    redirect("/dashboard");
  }

  const title = readTextValue(formData, "title");
  const content = readTextValue(formData, "content");

  if (!title || title.length > 100) {
    redirectToNoticeBoard("post-title-invalid", "", "create-post");
  }

  if (!content || content.length > 2000) {
    redirectToNoticeBoard("post-content-invalid", "", "create-post");
  }

  const postId = await createNoticeBoardPost({
    author: user,
    content,
    householdId: user.householdId,
    title,
  });

  refreshNoticeBoardPages();
  redirectToNoticeBoard("post-created", postId, "selected-post");
}

export async function addCommentAction(formData) {
  const { user } = await requireCurrentUser();

  if (!user.householdId || !ObjectId.isValid(user.householdId)) {
    redirect("/dashboard");
  }

  const postId = readTextValue(formData, "postId");
  const content = readTextValue(formData, "content");

  if (!ObjectId.isValid(postId)) {
    redirectToNoticeBoard("post-not-found");
  }

  if (!content || content.length > 1000) {
    redirectToNoticeBoard("comment-invalid", postId, "add-comment");
  }

  const commentCreated = await createNoticeBoardComment({
    author: user,
    content,
    householdId: user.householdId,
    postId,
  });

  if (!commentCreated) {
    redirectToNoticeBoard("post-not-found");
  }

  refreshNoticeBoardPages();
  redirectToNoticeBoard("comment-created", postId, "comments");
}
