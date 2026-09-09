import { approveChoreCompletionAction } from "@/app/actions/chore-reviews/approve.js";
import { declineChoreCompletionAction } from "@/app/actions/chore-reviews/decline.js";
import { approveRatingRequestAction } from "@/app/actions/rating-requests/approve.js";
import { declineRatingRequestAction } from "@/app/actions/rating-requests/decline.js";
import { formatDate, getMemberName } from "@/lib/utils/display.js";

export default function AdminReviews({
  feedbackMessage,
  members,
  pendingChores,
  pendingRatingRequests,
}) {
  return (
    <section id="admin-reviews">
      <h2>Pending reviews</h2>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      <h3>Chores awaiting review</h3>
      {pendingChores.length ? (
        <ul>
          {pendingChores.map((chore) => (
            <li key={chore._id.toHexString()}>
              <strong>{chore.description}</strong>
              <br />
              Submitted by {getMemberName(members, chore.user)}
              {" — Due "}
              {formatDate(chore.deadline)}
              {chore.imageurl ? (
                <>
                  {" — "}
                  <a href={chore.imageurl}>View submitted image</a>
                </>
              ) : null}

              <details>
                <summary>Approve and rate</summary>
                <form action={approveChoreCompletionAction}>
                  <input
                    name="choreId"
                    type="hidden"
                    value={chore._id.toHexString()}
                  />

                  <label htmlFor={`chore-rating-${chore._id}`}>
                    Rating from 1 to 10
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
                    Review message
                  </label>
                  <textarea
                    id={`chore-message-${chore._id}`}
                    maxLength="500"
                    name="message"
                    required
                    rows="3"
                  />

                  <button type="submit">Approve completion</button>
                </form>
              </details>

              <details>
                <summary>Decline completion</summary>
                <form action={declineChoreCompletionAction}>
                  <input
                    name="choreId"
                    type="hidden"
                    value={chore._id.toHexString()}
                  />

                  <label htmlFor={`chore-reason-${chore._id}`}>
                    Reason for declining
                  </label>
                  <textarea
                    id={`chore-reason-${chore._id}`}
                    maxLength="500"
                    name="reason"
                    required
                    rows="3"
                  />

                  <button type="submit">Decline completion</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <p>No chore completions are awaiting review.</p>
      )}

      <h3>Rating requests awaiting review</h3>
      {pendingRatingRequests.length ? (
        <ul>
          {pendingRatingRequests.map((request) => (
            <li key={request._id.toHexString()}>
              <strong>
                {getMemberName(members, request.reviewerUserId)} rated{" "}
                {getMemberName(members, request.ratedUser)} {request.rating}/10
              </strong>
              <p>{request.message}</p>
              <small>Submitted on {formatDate(request.createdAt)}</small>

              <details>
                <summary>Approve or adjust</summary>
                <form action={approveRatingRequestAction}>
                  <input
                    name="requestId"
                    type="hidden"
                    value={request._id.toHexString()}
                  />

                  <label htmlFor={`request-rating-${request._id}`}>
                    Rating from 1 to 10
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
                    Review message
                  </label>
                  <textarea
                    defaultValue={request.message}
                    id={`request-message-${request._id}`}
                    maxLength="500"
                    name="message"
                    required
                    rows="3"
                  />

                  <button type="submit">Approve rating request</button>
                </form>
              </details>

              <form action={declineRatingRequestAction}>
                <input
                  name="requestId"
                  type="hidden"
                  value={request._id.toHexString()}
                />
                <button type="submit">Decline rating request</button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p>No rating requests are awaiting review.</p>
      )}
    </section>
  );
}
