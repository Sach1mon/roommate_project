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

export default function CreateHousehold({ locale }) {
  const [createState, createAction, isCreating] = useActionState(
    createHouseholdAction,
    initialState,
  );
  const [joinState, joinAction, isJoining] = useActionState(
    joinHouseholdAction,
    initialState,
  );

  return (
    <section aria-labelledby="create-household-heading">
      <h2 id="create-household-heading">
        {translate(locale, "household.createAnother")}
      </h2>
      <form action={createAction}>
        <label htmlFor="new-household-name">
          {translate(locale, "household.enterName")}
        </label>
        <input
          id="new-household-name"
          maxLength={100}
          name="name"
          placeholder={translate(locale, "household.enterName")}
          required
          type="text"
        />
        <button disabled={isCreating} type="submit">
          {translate(
            locale,
            isCreating ? "household.creating" : "household.createShortButton",
          )}
        </button>
        <ActionMessage locale={locale} state={createState} />
      </form>

      <form action={joinAction}>
        <label htmlFor="additional-household-id">
          {translate(locale, "household.enterId")}
        </label>
        <input
          id="additional-household-id"
          name="householdId"
          placeholder={translate(locale, "household.enterId")}
          required
          size={32}
          type="text"
        />
        <button disabled={isJoining} type="submit">
          {translate(
            locale,
            isJoining ? "household.joining" : "household.joinShortButton",
          )}
        </button>
        <ActionMessage locale={locale} state={joinState} />
      </form>
    </section>
  );
}
