"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth, getSession } from "@/lib/auth.js";
import {
  isValidUsername,
  normalizeUsername,
} from "@/lib/utils/mentions.js";

function readFormValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value : "";
}

function authFailure(error, fallbackMessage) {
  if (isAPIError(error)) {
    return {
      message: error.message || fallbackMessage,
    };
  }

  console.error(error);

  return {
    message: fallbackMessage,
  };
}

export async function signUpAction(previousState, formData) {
  const username = normalizeUsername(readFormValue(formData, "username"));

  if (!isValidUsername(username)) {
    return {
      message:
        "Choose a username using 1 to 64 letters, numbers, dots, underscores, plus signs, or hyphens.",
    };
  }

  try {
    await auth.api.signUpEmail({
      body: {
        email: readFormValue(formData, "email").trim().toLowerCase(),
        name: readFormValue(formData, "name").trim(),
        password: readFormValue(formData, "password"),
        username,
      },
      headers: await headers(),
    });
  } catch (error) {
    return authFailure(error, "We could not create your account. Try again.");
  }

  redirect("/dashboard");
}

export async function signInAction(previousState, formData) {
  try {
    await auth.api.signInEmail({
      body: {
        email: readFormValue(formData, "email").trim().toLowerCase(),
        password: readFormValue(formData, "password"),
      },
      headers: await headers(),
    });
  } catch (error) {
    if (isAPIError(error) && error.status === "UNAUTHORIZED") {
      return {
        message: "The email or password is incorrect.",
      };
    }

    return authFailure(error, "We could not log you in. Try again.");
  }

  redirect("/dashboard");
}

export async function signOutAction() {
  const session = await getSession();

  if (session) {
    await auth.api.signOut({
      headers: await headers(),
    });
  }

  redirect("/");
}
