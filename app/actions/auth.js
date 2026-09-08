"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth, getSession } from "@/lib/auth.js";

import {
  validateSignInForm,
  validateSignUpForm,
} from "./auth-validation.js";

function validationFailure(errors) {
  return {
    errors,
    message: "Please check the highlighted fields.",
  };
}

function authFailure(error, fallbackMessage) {
  if (isAPIError(error)) {
    return {
      errors: {},
      message: error.message || fallbackMessage,
    };
  }

  console.error(error);

  return {
    errors: {},
    message: fallbackMessage,
  };
}

export async function signUpAction(previousState, formData) {
  const validation = validateSignUpForm(formData);

  if (validation.errors) {
    return validationFailure(validation.errors);
  }

  try {
    await auth.api.signUpEmail({
      body: validation.data,
      headers: await headers(),
    });
  } catch (error) {
    return authFailure(error, "We could not create your account. Try again.");
  }

  redirect("/dashboard");
}

export async function signInAction(previousState, formData) {
  const validation = validateSignInForm(formData);

  if (validation.errors) {
    return validationFailure(validation.errors);
  }

  try {
    await auth.api.signInEmail({
      body: validation.data,
      headers: await headers(),
    });
  } catch (error) {
    if (isAPIError(error) && error.status === "UNAUTHORIZED") {
      return {
        errors: {},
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
