"use client";

import { useActionState, useState } from "react";

import { signInAction, signUpAction } from "./actions/auth.js";

const initialState = {
  errors: {},
  message: "",
};

function FieldErrors({ errors, id }) {
  if (!errors?.length) {
    return null;
  }

  return <small id={id}>{errors.join(" ")}</small>;
}

function SignUpForm({ action, isPending, state }) {
  return (
    <form action={action}>
      <p>
        <label htmlFor="sign-up-name">Name</label>
        <input
          aria-describedby="sign-up-name-error"
          aria-invalid={Boolean(state.errors.name?.length)}
          autoComplete="name"
          id="sign-up-name"
          maxLength={80}
          minLength={2}
          name="name"
          required
          size={32}
          type="text"
        />
        <br />
        <FieldErrors errors={state.errors.name} id="sign-up-name-error" />
      </p>

      <p>
        <label htmlFor="sign-up-email">Email</label>
        <input
          aria-describedby="sign-up-email-error"
          aria-invalid={Boolean(state.errors.email?.length)}
          autoComplete="email"
          id="sign-up-email"
          maxLength={254}
          name="email"
          required
          size={32}
          type="email"
        />
        <br />
        <FieldErrors errors={state.errors.email} id="sign-up-email-error" />
      </p>

      <p>
        <label htmlFor="sign-up-password">Password</label>
        <input
          aria-describedby="sign-up-password-help sign-up-password-error"
          aria-invalid={Boolean(state.errors.password?.length)}
          autoComplete="new-password"
          id="sign-up-password"
          maxLength={128}
          minLength={8}
          name="password"
          required
          size={32}
          type="password"
        />
        <br />
        <small id="sign-up-password-help">
          Use between 8 and 128 characters.
        </small>
        <br />
        <FieldErrors
          errors={state.errors.password}
          id="sign-up-password-error"
        />
      </p>

      {state.message ? <p role="alert">{state.message}</p> : null}

      <p>
        <button disabled={isPending} type="submit">
          {isPending ? "Creating account…" : "Create account"}
        </button>
      </p>
    </form>
  );
}

function SignInForm({ action, isPending, state }) {
  return (
    <form action={action}>
      <p>
        <label htmlFor="sign-in-email">Email</label>
        <input
          aria-describedby="sign-in-email-error"
          aria-invalid={Boolean(state.errors.email?.length)}
          autoComplete="email"
          id="sign-in-email"
          maxLength={254}
          name="email"
          required
          size={32}
          type="email"
        />
        <br />
        <FieldErrors errors={state.errors.email} id="sign-in-email-error" />
      </p>

      <p>
        <label htmlFor="sign-in-password">Password</label>
        <input
          aria-describedby="sign-in-password-error"
          aria-invalid={Boolean(state.errors.password?.length)}
          autoComplete="current-password"
          id="sign-in-password"
          maxLength={128}
          name="password"
          required
          size={32}
          type="password"
        />
        <br />
        <FieldErrors
          errors={state.errors.password}
          id="sign-in-password-error"
        />
      </p>

      {state.message ? <p role="alert">{state.message}</p> : null}

      <p>
        <button disabled={isPending} type="submit">
          {isPending ? "Logging in…" : "Log in"}
        </button>
      </p>
    </form>
  );
}

export default function AuthForm() {
  const [mode, setMode] = useState("sign-up");
  const [signUpState, signUpFormAction, isSigningUp] = useActionState(
    signUpAction,
    initialState,
  );
  const [signInState, signInFormAction, isSigningIn] = useActionState(
    signInAction,
    initialState,
  );

  const isSignUp = mode === "sign-up";

  return (
    <section aria-labelledby="auth-heading">
      <h2 id="auth-heading">{isSignUp ? "Create an account" : "Log in"}</h2>

      {isSignUp ? (
        <SignUpForm
          action={signUpFormAction}
          isPending={isSigningUp}
          state={signUpState}
        />
      ) : (
        <SignInForm
          action={signInFormAction}
          isPending={isSigningIn}
          state={signInState}
        />
      )}

      <p>
        {isSignUp ? "Already have an account?" : "Need an account?"}{" "}
        <button
          onClick={() => setMode(isSignUp ? "sign-in" : "sign-up")}
          type="button"
        >
          {isSignUp ? "Log in" : "Sign up"}
        </button>
      </p>
    </section>
  );
}
