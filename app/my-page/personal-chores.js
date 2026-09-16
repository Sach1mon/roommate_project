import { submitChoreCompletionAction } from "@/app/actions/chore-reviews/submit.js";
import { translate } from "@/lib/i18n/translate.js";
import { formatDate, getChoreStatusLabel } from "@/lib/utils/display.js";

export default function PersonalChores({
  chores,
  feedbackMessage,
  householdId,
  locale,
}) {
  return (
    <section id="my-chores">
      <h2>{translate(locale, "personalChores.title")}</h2>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      {chores.length ? (
        <ul>
          {chores.map((chore) => (
            <li key={chore._id.toHexString()}>
              <strong>{chore.description}</strong>
              <br />
              {translate(locale, chore.type === "weekly" ? "common.weekly" : "common.monthly")}
              {" — "}
              {getChoreStatusLabel(chore.status, locale)}
              {` — ${translate(locale, "common.due")} `}
              {formatDate(chore.deadline, locale)}

              {chore.status === "pending" ? (
                <>
                  {chore.declineReason ? (
                    <p>
                      <strong>{translate(locale, "personalChores.previousDecline")}</strong>{" "}
                      {chore.declineReason}
                    </p>
                  ) : null}

                  <details>
                    <summary>{translate(locale, "personalChores.markFinished")}</summary>
                    <form action={submitChoreCompletionAction}>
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

                      <label htmlFor={`chore-image-${chore._id}`}>
                        {translate(locale, "personalChores.image")}
                      </label>
                      <input
                        accept="image/jpeg,image/png,image/webp"
                        id={`chore-image-${chore._id}`}
                        name="image"
                        required
                        type="file"
                      />
                      <small>{translate(locale, "personalChores.imageHelp")}</small>

                      <button type="submit">{translate(locale, "personalChores.submit")}</button>
                    </form>
                  </details>
                </>
              ) : null}

              {chore.status === "pending_review" ? (
                <p>{translate(locale, "personalChores.awaiting")}</p>
              ) : null}

              {chore.status === "completed" && chore.completionRating ? (
                <p>
                  {translate(locale, "personalChores.adminRating", {
                    rating: chore.completionRating,
                  })}
                  {chore.completionReviewMessage
                    ? ` — ${chore.completionReviewMessage}`
                    : ""}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p>{translate(locale, "personalChores.none")}</p>
      )}
    </section>
  );
}
