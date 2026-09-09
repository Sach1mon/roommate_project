"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";

function readTextValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

function readPasswordValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value : "";
}

export async function updateEmailAction(formData) {
  const { session, userObjectId } = await requireCurrentUser();
  const email = readTextValue(formData, "email").toLowerCase();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  if (!validEmail) {
    redirect("/settings?account=email-invalid");
  }

  if (email === session.user.email.toLowerCase()) {
    redirect("/settings?account=email-same");
  }

  try {
    await auth.api.changeEmail({
      body: {
        newEmail: email,
        callbackURL: "/settings",
      },
      headers: await headers(),
    });
  } catch (error) {
    console.error(error);
    redirect("/settings?account=email-error");
  }

  const updatedUser = await db.collection("user").findOne(
    { _id: userObjectId },
    { projection: { email: 1 } },
  );

  if (updatedUser?.email !== email) {
    redirect("/settings?account=email-unavailable");
  }

  redirect("/settings?account=email-updated");
}

export async function updatePasswordAction(formData) {
  await requireCurrentUser();

  const currentPassword = readPasswordValue(formData, "currentPassword");
  const newPassword = readPasswordValue(formData, "newPassword");
  const confirmPassword = readPasswordValue(formData, "confirmPassword");

  if (
    !currentPassword ||
    newPassword.length < 8 ||
    newPassword !== confirmPassword
  ) {
    redirect("/settings?account=password-invalid");
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
  } catch (error) {
    console.error(error);
    redirect("/settings?account=password-error");
  }

  redirect("/settings?account=password-updated");
}
