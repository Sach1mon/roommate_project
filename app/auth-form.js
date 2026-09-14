"use client";

import { useActionState, useState } from "react";

import { signInAction, signUpAction } from "./actions/auth.js";
import { translate } from "@/lib/i18n/translate.js";

const initialState = {
  message: "",
  messageKey: "",
};

function ActionMessage({ locale, state }) {
  const message = state.messageKey
    ? translate(locale, state.messageKey)
    : state.message;

  return message ? <p role="alert">{message}</p> : null;
}

function SignUpForm({ action, isPending, locale, state }) {
  return (
    <form action={action}>
      <p>
        <label htmlFor="sign-up-name">{translate(locale, "common.name")}</label>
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
        <label htmlFor="sign-up-username">{translate(locale, "auth.username")}</label>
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
          {translate(locale, "auth.usernameHelp")}
        </small>
      </p>

      <p>
        <label htmlFor="sign-up-email">{translate(locale, "common.email")}</label>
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
        <label htmlFor="sign-up-password">{translate(locale, "common.password")}</label>
        <input
          autoComplete="new-password"
          id="sign-up-password"
          name="password"
          required
          size={32}
          type="password"
        />
      </p>

      <ActionMessage locale={locale} state={state} />

      <p>
        <button disabled={isPending} type="submit">
          {translate(locale, isPending ? "auth.creating" : "auth.create")}
        </button>
      </p>
    </form>
  );
}

function SignInForm({ action, isPending, locale, state }) {
  return (
    <form action={action}>
      <p>
        <label htmlFor="sign-in-email">{translate(locale, "common.email")}</label>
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
        <label htmlFor="sign-in-password">{translate(locale, "common.password")}</label>
        <input
          autoComplete="current-password"
          id="sign-in-password"
          name="password"
          required
          size={32}
          type="password"
        />
      </p>

      <ActionMessage locale={locale} state={state} />

      <p>
        <button disabled={isPending} type="submit">
          {translate(locale, isPending ? "auth.loggingIn" : "auth.logIn")}
        </button>
      </p>
    </form>
  );
}

export default function AuthForm({ locale }) {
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
      <h2 id="auth-heading">
        {translate(locale, isSignUp ? "auth.createAccount" : "auth.logIn")}
      </h2>

      {isSignUp ? (
        <SignUpForm
          action={signUpFormAction}
          isPending={isSigningUp}
          locale={locale}
          state={signUpState}
        />
      ) : (
        <SignInForm
          action={signInFormAction}
          isPending={isSigningIn}
          locale={locale}
          state={signInState}
        />
      )}

      <p>
        {translate(locale, isSignUp ? "auth.hasAccount" : "auth.needsAccount")}{" "}
        <button
          onClick={() => setMode(isSignUp ? "sign-in" : "sign-up")}
          type="button"
        >
          {translate(locale, isSignUp ? "auth.logIn" : "auth.signUp")}
        </button>
      </p>
    </section>
  );
}
