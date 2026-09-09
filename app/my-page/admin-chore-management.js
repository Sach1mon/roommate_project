import { createChoreAction } from "@/app/actions/chores/create.js";
import { deleteChoreAction } from "@/app/actions/chores/delete.js";
import { rotateChoreAssignmentsAction } from "@/app/actions/chores/rotate.js";
import {
  formatDate,
  getChoreStatusLabel,
  getMemberName,
} from "@/lib/utils/display.js";

function formatLastRotation(date) {
  return date instanceof Date ? formatDate(date) : "Not rotated yet";
}

export default function AdminChoreManagement({
  chores,
  feedbackMessage,
  household,
  members,
}) {
  const minimumDeadline = new Date().toISOString().slice(0, 10);
  const participatingMembers = members.filter(
    (member) => member.participatesAsMember !== false,
  );
  const notEnoughParticipants = participatingMembers.length < 2;
  const weeklyReviewPending = chores.some(
    (chore) => chore.type === "weekly" && chore.status === "pending_review",
  );
  const monthlyReviewPending = chores.some(
    (chore) => chore.type === "monthly" && chore.status === "pending_review",
  );

  return (
    <section id="chore-management">
      <h2>Manage chores</h2>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      <h3>Add a chore</h3>
      {participatingMembers.length ? (
        <form action={createChoreAction}>
          <label htmlFor="chore-description">Description</label>
          <input
            id="chore-description"
            maxLength="200"
            name="description"
            required
            type="text"
          />

          <label htmlFor="chore-assignee">Assign to</label>
          <select id="chore-assignee" name="assignedUserId" required>
            <option value="">Choose a household member</option>
            {participatingMembers.map((member) => (
              <option
                key={member._id.toHexString()}
                value={member._id.toHexString()}
              >
                {member.name} {member.role === "admin" ? "(Admin)" : ""}
              </option>
            ))}
          </select>

          <label htmlFor="chore-type">Schedule</label>
          <select id="chore-type" name="choreType" required>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>

          <label htmlFor="chore-deadline">First deadline</label>
          <input
            id="chore-deadline"
            min={minimumDeadline}
            name="deadline"
            required
            type="date"
          />

          <button type="submit">Add chore</button>
        </form>
      ) : (
        <p>A participating household member is needed before adding chores.</p>
      )}

      <h3>Rotate assignments</h3>
      <p>
        Each rotation moves chores to the next household member, clears prior
        completion details, and advances the deadline.
      </p>
      <dl>
        <dt>Last weekly rotation</dt>
        <dd>
          {formatLastRotation(household.choreAssignmentsRotatedAt?.weekly)}
        </dd>

        <dt>Last monthly rotation</dt>
        <dd>
          {formatLastRotation(household.choreAssignmentsRotatedAt?.monthly)}
        </dd>
      </dl>

      <form action={rotateChoreAssignmentsAction}>
        <button
          disabled={notEnoughParticipants || weeklyReviewPending}
          name="choreType"
          type="submit"
          value="weekly"
        >
          Rotate weekly assignments
        </button>{" "}
        <button
          disabled={notEnoughParticipants || monthlyReviewPending}
          name="choreType"
          type="submit"
          value="monthly"
        >
          Rotate monthly assignments
        </button>
      </form>

      {notEnoughParticipants ? (
        <p>At least two participating members are needed for rotation.</p>
      ) : null}

      {weeklyReviewPending || monthlyReviewPending ? (
        <p>
          Resolve pending reviews before rotating their corresponding schedule.
        </p>
      ) : null}

      <h3>Existing chores</h3>
      {chores.length ? (
        <ul>
          {chores.map((chore) => (
            <li key={chore._id.toHexString()}>
              <strong>{chore.description}</strong>
              <br />
              {chore.type === "weekly" ? "Weekly" : "Monthly"}
              {" — Assigned to "}
              {getMemberName(members, chore.user)}
              {" — "}
              {getChoreStatusLabel(chore.status)}
              {" — Due "}
              {formatDate(chore.deadline)}

              {chore.status === "pending_review" ? (
                <p>Resolve this chore review before deleting it.</p>
              ) : (
                <details>
                  <summary>Delete chore</summary>
                  <p>This permanently deletes the chore.</p>
                  <form action={deleteChoreAction}>
                    <input
                      name="choreId"
                      type="hidden"
                      value={chore._id.toHexString()}
                    />
                    <button type="submit">Confirm deletion</button>
                  </form>
                </details>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>No chores have been created.</p>
      )}
    </section>
  );
}
