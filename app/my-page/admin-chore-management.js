import { createChoreAction } from "@/app/actions/chores/create.js";
import { deleteChoreAction } from "@/app/actions/chores/delete.js";
import { rotateChoreAssignmentsAction } from "@/app/actions/chores/rotate.js";
import {
  formatDate,
  getChoreStatusLabel,
  getMemberName,
} from "@/lib/utils/display.js";
import { translate } from "@/lib/i18n/translate.js";

function formatLastRotation(date, locale) {
  return date instanceof Date
    ? formatDate(date, locale)
    : translate(locale, "chores.notRotated");
}

export default function AdminChoreManagement({
  chores,
  feedbackMessage,
  household,
  householdId,
  locale,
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
      <h2>{translate(locale, "chores.manage")}</h2>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      <h3>{translate(locale, "chores.add")}</h3>
      {participatingMembers.length ? (
        <form action={createChoreAction}>
          <input name="householdId" type="hidden" value={householdId} />
          <label htmlFor="chore-description">{translate(locale, "chores.description")}</label>
          <input
            id="chore-description"
            maxLength="200"
            name="description"
            required
            type="text"
          />

          <label htmlFor="chore-assignee">{translate(locale, "chores.assignTo")}</label>
          <select id="chore-assignee" name="assignedUserId" required>
            <option value="">{translate(locale, "chores.chooseMember")}</option>
            {participatingMembers.map((member) => (
              <option
                key={member._id.toHexString()}
                value={member._id.toHexString()}
              >
                {member.name} {member.role === "admin" ? `(${translate(locale, "common.admin")})` : ""}
              </option>
            ))}
          </select>

          <label htmlFor="chore-type">{translate(locale, "chores.schedule")}</label>
          <select id="chore-type" name="choreType" required>
            <option value="weekly">{translate(locale, "common.weekly")}</option>
            <option value="monthly">{translate(locale, "common.monthly")}</option>
          </select>

          <label htmlFor="chore-deadline">{translate(locale, "chores.firstDeadline")}</label>
          <input
            id="chore-deadline"
            min={minimumDeadline}
            name="deadline"
            required
            type="date"
          />

          <button type="submit">{translate(locale, "chores.addButton")}</button>
        </form>
      ) : (
        <p>{translate(locale, "chores.memberRequired")}</p>
      )}

      <h3>{translate(locale, "chores.rotate")}</h3>
      <p>{translate(locale, "chores.rotateHelp")}</p>
      <dl>
        <dt>{translate(locale, "chores.lastWeeklyRotation")}</dt>
        <dd>
          {formatLastRotation(household.choreAssignmentsRotatedAt?.weekly, locale)}
        </dd>

        <dt>{translate(locale, "chores.lastMonthlyRotation")}</dt>
        <dd>
          {formatLastRotation(household.choreAssignmentsRotatedAt?.monthly, locale)}
        </dd>
      </dl>

      <form action={rotateChoreAssignmentsAction}>
        <input name="householdId" type="hidden" value={householdId} />
        <button
          disabled={notEnoughParticipants || weeklyReviewPending}
          name="choreType"
          type="submit"
          value="weekly"
        >
          {translate(locale, "chores.rotateWeekly")}
        </button>{" "}
        <button
          disabled={notEnoughParticipants || monthlyReviewPending}
          name="choreType"
          type="submit"
          value="monthly"
        >
          {translate(locale, "chores.rotateMonthly")}
        </button>
      </form>

      {notEnoughParticipants ? (
        <p>{translate(locale, "chores.rotationMembersRequired")}</p>
      ) : null}

      {weeklyReviewPending || monthlyReviewPending ? (
        <p>
          {translate(locale, "chores.resolveBeforeRotation")}
        </p>
      ) : null}

      <h3>{translate(locale, "chores.existing")}</h3>
      {chores.length ? (
        <ul>
          {chores.map((chore) => (
            <li key={chore._id.toHexString()}>
              <strong>{chore.description}</strong>
              <br />
              {translate(locale, chore.type === "weekly" ? "common.weekly" : "common.monthly")}
              {" — "}
              {translate(locale, "dashboard.assignedTo", {
                name: getMemberName(members, chore.user, translate(locale, "common.unknownMember")),
              })}
              {" — "}
              {getChoreStatusLabel(chore.status, locale)}
              {` — ${translate(locale, "common.due")} `}
              {formatDate(chore.deadline, locale)}

              {chore.status === "pending_review" ? (
                <p>{translate(locale, "chores.resolveBeforeDelete")}</p>
              ) : (
                <details>
                  <summary>{translate(locale, "chores.delete")}</summary>
                  <p>{translate(locale, "chores.deleteWarning")}</p>
                  <form action={deleteChoreAction}>
                    <input
                      name="householdId"
                      type="hidden"
                      value={householdId}
                    />
                    <input
                      name="choreId"
                      type="hidden"
                      value={chore._id.toHexString()}
                    />
                    <button type="submit">{translate(locale, "chores.confirmDelete")}</button>
                  </form>
                </details>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>{translate(locale, "chores.noneCreated")}</p>
      )}
    </section>
  );
}
