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

test("validateSignUpForm returns errors for missing required details", () => {
  const formData = new FormData();

  assert.deepEqual(validateSignUpForm(formData), {
    errors: {
      name: ["Enter your name."],
      email: ["Enter your email address."],
      password: ["Enter your password."],
    },
  });
});

test("validateSignInForm returns errors for missing required details", () => {
  const formData = new FormData();

  assert.deepEqual(validateSignInForm(formData), {
    errors: {
      email: ["Enter your email address."],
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
