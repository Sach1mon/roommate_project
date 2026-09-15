"use client";

import { useActionState } from "react";

import {
  createHouseholdAction,
  joinHouseholdAction,
} from "@/app/actions/households.js";
import { translate } from "@/lib/i18n/translate.js";

const initialState = {
  message: "",
  messageKey: "",
};

function ActionMessage({ locale, state }) {
  const message = state.messageKey
    ? translate(locale, state.messageKey)
    : state.message;

  return message ? <p aria-live="polite">{message}</p> : null;
}

export default function HouseholdSetup({ locale }) {
  const [createState, createAction, isCreating] = useActionState(
    createHouseholdAction,
    initialState,
  );
  const [joinState, joinAction, isJoining] = useActionState(
    joinHouseholdAction,
    initialState,
  );

  return (
    <section aria-labelledby="household-setup-heading">
      <h2 id="household-setup-heading">{translate(locale, "household.setup")}</h2>
      <p>{translate(locale, "household.setupHelp")}</p>

      <article>
        <h3>{translate(locale, "household.create")}</h3>
        <form action={createAction}>
          <p>
            <label htmlFor="household-name">{translate(locale, "household.name")}</label>
            <input id="household-name" name="name" required size={32} />
          </p>

          <ActionMessage locale={locale} state={createState} />

          <button disabled={isCreating} type="submit">
            {translate(locale, isCreating ? "household.creating" : "household.createButton")}
          </button>
        </form>
      </article>

      <article>
        <h3>{translate(locale, "household.join")}</h3>
        <form action={joinAction}>
          <p>
            <label htmlFor="household-id">{translate(locale, "household.id")}</label>
            <input id="household-id" name="householdId" required size={32} />
          </p>

          <ActionMessage locale={locale} state={joinState} />

          <button disabled={isJoining} type="submit">
            {translate(locale, isJoining ? "household.joining" : "household.joinButton")}
          </button>
        </form>
      </article>
    </section>
  );
}
