"use server";

import { ObjectId } from "mongodb";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth, getSession } from "@/lib/auth.js";

function readFormValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

async function requireSession() {
  const session = await getSession();

  if (!session || !ObjectId.isValid(session.user.id)) {
    redirect("/");
  }

  return session;
}

export async function updateEmailAction(formData) {
  const session = await requireSession();
  const email = readFormValue(formData, "email").toLowerCase();

  if (!email || !email.includes("@")) {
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

  redirect("/settings?account=email-updated");
}

export async function updatePasswordAction(formData) {
  await requireSession();

  const currentPassword = readFormValue(formData, "currentPassword");
  const newPassword = readFormValue(formData, "newPassword");
  const confirmPassword = readFormValue(formData, "confirmPassword");

  if (!currentPassword || !newPassword || newPassword !== confirmPassword) {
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
