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

function authFailure(error, fallbackMessageKey) {
  if (isAPIError(error)) {
    return {
      message: error.message || "",
      messageKey: error.message ? "" : fallbackMessageKey,
    };
  }

  console.error(error);

  return {
    message: "",
    messageKey: fallbackMessageKey,
  };
}

export async function signUpAction(previousState, formData) {
  const username = normalizeUsername(readFormValue(formData, "username"));

  if (!isValidUsername(username)) {
    return {
      messageKey: "auth.invalidUsername",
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
    return authFailure(error, "auth.createFailed");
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
        messageKey: "auth.invalidCredentials",
      };
    }

    return authFailure(error, "auth.loginFailed");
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
