"use client";

import { useActionState } from "react";

import { createHouseholdAction } from "@/app/actions/households.js";
import { translate } from "@/lib/i18n/translate.js";

const initialState = {
  message: "",
  messageKey: "",
};

export default function CreateHousehold({ locale }) {
  const [state, action, isCreating] = useActionState(
    createHouseholdAction,
    initialState,
  );
  const message = state.messageKey
    ? translate(locale, state.messageKey)
    : state.message;

  return (
    <section aria-labelledby="create-household-heading">
      <h2 id="create-household-heading">
        {translate(locale, "household.createAnother")}
      </h2>
      <form action={action}>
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
        <p>{translate(locale, "household.createAnotherHelp")}</p>
        {message ? <p aria-live="polite">{message}</p> : null}
        <button disabled={isCreating} type="submit">
          {translate(
            locale,
            isCreating ? "household.creating" : "household.createShortButton",
          )}
        </button>
      </form>
    </section>
  );
}
