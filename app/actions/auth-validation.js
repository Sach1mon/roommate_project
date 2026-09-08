function readText(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value : "";
}

export function validateSignUpForm(formData) {
  const data = {
    email: readText(formData, "email").trim().toLowerCase(),
    name: readText(formData, "name").trim(),
    password: readText(formData, "password"),
  };
  const errors = {};

  if (!data.name) {
    errors.name = ["Enter your name."];
  }

  if (!data.email) {
    errors.email = ["Enter your email address."];
  }

  if (!data.password) {
    errors.password = ["Enter your password."];
  }

  return Object.keys(errors).length ? { errors } : { data };
}

export function validateSignInForm(formData) {
  const data = {
    email: readText(formData, "email").trim().toLowerCase(),
    password: readText(formData, "password"),
  };
  const errors = {};

  if (!data.email) {
    errors.email = ["Enter your email address."];
  }

  if (!data.password) {
    errors.password = ["Enter your password."];
  }

  return Object.keys(errors).length ? { errors } : { data };
}
