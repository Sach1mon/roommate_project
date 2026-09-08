import assert from "node:assert/strict";
import test from "node:test";

import {
  validateSignInForm,
  validateSignUpForm,
} from "./auth-validation.js";

test("validateSignUpForm normalizes valid account details", () => {
  const formData = new FormData();
  formData.set("name", "  Alex Kim  ");
  formData.set("email", "  ALEX@EXAMPLE.COM  ");
  formData.set("password", "roommate123");

  assert.deepEqual(validateSignUpForm(formData), {
    data: {
      email: "alex@example.com",
      name: "Alex Kim",
      password: "roommate123",
    },
  });
});

test("validateSignUpForm returns field errors for invalid details", () => {
  const formData = new FormData();
  formData.set("name", "A");
  formData.set("email", "not-an-email");
  formData.set("password", "short");

  assert.deepEqual(validateSignUpForm(formData), {
    errors: {
      email: ["Enter a valid email address."],
      name: ["Enter a name with at least 2 characters."],
      password: ["Use at least 8 characters for your password."],
    },
  });
});

test("validateSignInForm requires both valid email and password values", () => {
  const formData = new FormData();
  formData.set("email", "invalid");

  assert.deepEqual(validateSignInForm(formData), {
    errors: {
      email: ["Enter a valid email address."],
      password: ["Enter your password."],
    },
  });
});

test("validateSignInForm does not alter the password", () => {
  const formData = new FormData();
  formData.set("email", "USER@example.com");
  formData.set("password", "  exact password  ");

  assert.deepEqual(validateSignInForm(formData), {
    data: {
      email: "user@example.com",
      password: "  exact password  ",
    },
  });
});
