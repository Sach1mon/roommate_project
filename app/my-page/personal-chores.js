import { submitChoreCompletionAction } from "@/app/actions/chore-reviews/submit.js";
import { formatDate, getChoreStatusLabel } from "@/lib/utils/display.js";

export default function PersonalChores({ chores, feedbackMessage }) {
  return (
    <section id="my-chores">
      <h2>My chores</h2>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      {chores.length ? (
        <ul>
          {chores.map((chore) => (
            <li key={chore._id.toHexString()}>
              <strong>{chore.description}</strong>
              <br />
              {chore.type === "weekly" ? "Weekly" : "Monthly"}
              {" — "}
              {getChoreStatusLabel(chore.status)}
              {" — Due "}
              {formatDate(chore.deadline)}

              {chore.status === "pending" ? (
                <>
                  {chore.declineReason ? (
                    <p>
                      <strong>Previous submission declined:</strong>{" "}
                      {chore.declineReason}
                    </p>
                  ) : null}

                  <details>
                    <summary>Mark as finished</summary>
                    <form action={submitChoreCompletionAction}>
                      <input
                        name="choreId"
                        type="hidden"
                        value={chore._id.toHexString()}
                      />

                      <label htmlFor={`chore-image-${chore._id}`}>
                        Confirmation image
                      </label>
                      <input
                        accept="image/jpeg,image/png,image/webp"
                        id={`chore-image-${chore._id}`}
                        name="image"
                        required
                        type="file"
                      />
                      <small>JPEG, PNG, or WebP; maximum 5 MB.</small>

                      <button type="submit">Submit for review</button>
                    </form>
                  </details>
                </>
              ) : null}

              {chore.status === "pending_review" ? (
                <p>Your confirmation image is awaiting administrator review.</p>
              ) : null}

              {chore.status === "completed" && chore.completionRating ? (
                <p>
                  Administrator rating: {chore.completionRating}/10
                  {chore.completionReviewMessage
                    ? ` — ${chore.completionReviewMessage}`
                    : ""}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p>You do not have any assigned chores.</p>
      )}
    </section>
  );
}
