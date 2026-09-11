"use client";

import { useActionState, useState } from "react";

import { signInAction, signUpAction } from "./actions/auth.js";

const initialState = {
  message: "",
};

function SignUpForm({ action, isPending, state }) {
  return (
    <form action={action}>
      <p>
        <label htmlFor="sign-up-name">Name</label>
        <input
          autoComplete="name"
          id="sign-up-name"
          name="name"
          required
          size={32}
          type="text"
        />
      </p>

      <p>
        <label htmlFor="sign-up-username">Username</label>
        <input
          aria-describedby="sign-up-username-help"
          autoComplete="username"
          id="sign-up-username"
          maxLength={64}
          name="username"
          pattern="[A-Za-z0-9](?:[A-Za-z0-9._+\-]{0,62}[A-Za-z0-9])?"
          required
          size={32}
          type="text"
        />
        <br />
        <small id="sign-up-username-help">
          Other household members can mention you with this username.
        </small>
      </p>

      <p>
        <label htmlFor="sign-up-email">Email</label>
        <input
          autoComplete="email"
          id="sign-up-email"
          name="email"
          required
          size={32}
          type="email"
        />
      </p>

      <p>
        <label htmlFor="sign-up-password">Password</label>
        <input
          autoComplete="new-password"
          id="sign-up-password"
          name="password"
          required
          size={32}
          type="password"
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
          autoComplete="email"
          id="sign-in-email"
          name="email"
          required
          size={32}
          type="email"
        />
      </p>

      <p>
        <label htmlFor="sign-in-password">Password</label>
        <input
          autoComplete="current-password"
          id="sign-in-password"
          name="password"
          required
          size={32}
          type="password"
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
