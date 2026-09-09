import { updateAdminParticipationAction } from "@/app/actions/household-participation.js";

export default function AdminParticipation({
  feedbackMessage,
  participatesAsMember,
}) {
  return (
    <section id="household-participation">
      <h2>Household participation</h2>
      <p>
        Administrators can manage the household without participating in chores
        or roommate ratings.
      </p>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      <form action={updateAdminParticipationAction}>
        <input
          name="participatesAsMember"
          type="hidden"
          value={participatesAsMember ? "false" : "true"}
        />
        <button type="submit">
          {participatesAsMember
            ? "Stop participating as a member"
            : "Start participating as a member"}
        </button>
      </form>

      {participatesAsMember ? (
        <small>
          You can receive chores and participate in roommate ratings.
        </small>
      ) : (
        <small>
          You retain all administrator permissions but cannot receive chores or
          participate in roommate ratings.
        </small>
      )}
    </section>
  );
}
