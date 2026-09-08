const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readText(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value : "";
}

function validateEmail(email) {
  const errors = [];

  if (!email) {
    errors.push("Enter your email address.");
  } else if (email.length > 254 || !emailPattern.test(email)) {
    errors.push("Enter a valid email address.");
  }

  return errors;
}

export function validateSignUpForm(formData) {
  const data = {
    email: readText(formData, "email").trim().toLowerCase(),
    name: readText(formData, "name").trim(),
    password: readText(formData, "password"),
  };
  const errors = {
    email: validateEmail(data.email),
    name: [],
    password: [],
  };

  if (data.name.length < 2) {
    errors.name.push("Enter a name with at least 2 characters.");
  } else if (data.name.length > 80) {
    errors.name.push("Enter a name with no more than 80 characters.");
  }

  if (data.password.length < 8) {
    errors.password.push("Use at least 8 characters for your password.");
  } else if (data.password.length > 128) {
    errors.password.push("Use no more than 128 characters for your password.");
  }

  const hasErrors = Object.values(errors).some(
    (fieldErrors) => fieldErrors.length > 0,
  );

  return hasErrors ? { errors } : { data };
}

export function validateSignInForm(formData) {
  const data = {
    email: readText(formData, "email").trim().toLowerCase(),
    password: readText(formData, "password"),
  };
  const errors = {
    email: validateEmail(data.email),
    password: [],
  };

  if (!data.password) {
    errors.password.push("Enter your password.");
  } else if (data.password.length > 128) {
    errors.password.push("Use no more than 128 characters for your password.");
  }

  const hasErrors = Object.values(errors).some(
    (fieldErrors) => fieldErrors.length > 0,
  );

  return hasErrors ? { errors } : { data };
}
