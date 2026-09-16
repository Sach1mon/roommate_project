import { approveChoreCompletionAction } from "@/app/actions/chore-reviews/approve.js";
import { declineChoreCompletionAction } from "@/app/actions/chore-reviews/decline.js";
import { approveRatingRequestAction } from "@/app/actions/rating-requests/approve.js";
import { declineRatingRequestAction } from "@/app/actions/rating-requests/decline.js";
import { translate } from "@/lib/i18n/translate.js";
import { formatDate, getMemberName } from "@/lib/utils/display.js";

export default function AdminReviews({
  feedbackMessage,
  householdId,
  locale,
  members,
  pendingChores,
  pendingRatingRequests,
}) {
  return (
    <section id="admin-reviews">
      <h2>{translate(locale, "reviews.pending")}</h2>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      <h3>{translate(locale, "reviews.chores")}</h3>
      {pendingChores.length ? (
        <ul>
          {pendingChores.map((chore) => (
            <li key={chore._id.toHexString()}>
              <strong>{chore.description}</strong>
              <br />
              {translate(locale, "reviews.submittedBy", {
                name: getMemberName(members, chore.user, translate(locale, "common.unknownMember")),
              })}
              {` — ${translate(locale, "common.due")} `}
              {formatDate(chore.deadline, locale)}
              {chore.imageurl ? (
                <>
                  {" — "}
                  <a href={chore.imageurl}>{translate(locale, "reviews.viewImage")}</a>
                </>
              ) : null}

              <details>
                <summary>{translate(locale, "reviews.approveRate")}</summary>
                <form action={approveChoreCompletionAction}>
                  <input name="householdId" type="hidden" value={householdId} />
                  <input
                    name="choreId"
                    type="hidden"
                    value={chore._id.toHexString()}
                  />

                  <label htmlFor={`chore-rating-${chore._id}`}>
                    {translate(locale, "reviews.ratingLabel")}
                  </label>
                  <input
                    id={`chore-rating-${chore._id}`}
                    max="10"
                    min="1"
                    name="rating"
                    required
                    step="1"
                    type="number"
                  />

                  <label htmlFor={`chore-message-${chore._id}`}>
                    {translate(locale, "reviews.message")}
                  </label>
                  <textarea
                    id={`chore-message-${chore._id}`}
                    maxLength="500"
                    name="message"
                    required
                    rows="3"
                  />

                  <button type="submit">{translate(locale, "reviews.approveCompletion")}</button>
                </form>
              </details>

              <details>
                <summary>{translate(locale, "reviews.declineCompletion")}</summary>
                <form action={declineChoreCompletionAction}>
                  <input name="householdId" type="hidden" value={householdId} />
                  <input
                    name="choreId"
                    type="hidden"
                    value={chore._id.toHexString()}
                  />

                  <label htmlFor={`chore-reason-${chore._id}`}>
                    {translate(locale, "reviews.declineReason")}
                  </label>
                  <textarea
                    id={`chore-reason-${chore._id}`}
                    maxLength="500"
                    name="reason"
                    required
                    rows="3"
                  />

                  <button type="submit">{translate(locale, "reviews.declineCompletion")}</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <p>{translate(locale, "reviews.noChores")}</p>
      )}

      <h3>{translate(locale, "reviews.ratingRequests")}</h3>
      {pendingRatingRequests.length ? (
        <ul>
          {pendingRatingRequests.map((request) => (
            <li key={request._id.toHexString()}>
              <strong>
                {translate(locale, "reviews.rated", {
                  reviewer: getMemberName(members, request.reviewerUserId, translate(locale, "common.unknownMember")),
                  rated: getMemberName(members, request.ratedUser, translate(locale, "common.unknownMember")),
                  rating: request.rating,
                })}
              </strong>
              <p>{request.message}</p>
              <small>{translate(locale, "reviews.submittedOn", { date: formatDate(request.createdAt, locale) })}</small>

              <details>
                <summary>{translate(locale, "reviews.approveAdjust")}</summary>
                <form action={approveRatingRequestAction}>
                  <input name="householdId" type="hidden" value={householdId} />
                  <input
                    name="requestId"
                    type="hidden"
                    value={request._id.toHexString()}
                  />

                  <label htmlFor={`request-rating-${request._id}`}>
                    {translate(locale, "reviews.ratingLabel")}
                  </label>
                  <input
                    defaultValue={request.rating}
                    id={`request-rating-${request._id}`}
                    max="10"
                    min="1"
                    name="rating"
                    required
                    step="1"
                    type="number"
                  />

                  <label htmlFor={`request-message-${request._id}`}>
                    {translate(locale, "reviews.message")}
                  </label>
                  <textarea
                    defaultValue={request.message}
                    id={`request-message-${request._id}`}
                    maxLength="500"
                    name="message"
                    required
                    rows="3"
                  />

                  <button type="submit">{translate(locale, "reviews.approveRequest")}</button>
                </form>
              </details>

              <form action={declineRatingRequestAction}>
                <input name="householdId" type="hidden" value={householdId} />
                <input
                  name="requestId"
                  type="hidden"
                  value={request._id.toHexString()}
                />
                <button type="submit">{translate(locale, "reviews.declineRequest")}</button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p>{translate(locale, "reviews.noRequests")}</p>
      )}
    </section>
  );
}
