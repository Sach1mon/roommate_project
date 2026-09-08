"use client";

import { useActionState } from "react";

import {
  createHouseholdAction,
  joinHouseholdAction,
} from "@/app/actions/households.js";

const initialState = {
  message: "",
};

export default function HouseholdSetup() {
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
      <h2 id="household-setup-heading">Set up your household</h2>
      <p>Create a new household or join one using its ID.</p>

      <article>
        <h3>Create a household</h3>
        <form action={createAction}>
          <p>
            <label htmlFor="household-name">Household name</label>
            <input id="household-name" name="name" required size={32} />
          </p>

          {createState.message ? (
            <p aria-live="polite">{createState.message}</p>
          ) : null}

          <button disabled={isCreating} type="submit">
            {isCreating ? "Creating…" : "Create household"}
          </button>
        </form>
      </article>

      <article>
        <h3>Join a household</h3>
        <form action={joinAction}>
          <p>
            <label htmlFor="household-id">Household ID</label>
            <input id="household-id" name="householdId" required size={32} />
          </p>

          {joinState.message ? (
            <p aria-live="polite">{joinState.message}</p>
          ) : null}

          <button disabled={isJoining} type="submit">
            {isJoining ? "Joining…" : "Join household"}
          </button>
        </form>
      </article>
    </section>
  );
}
