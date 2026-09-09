import { createRatingRequestAction } from "@/app/actions/rating-requests/create.js";
import { formatDate, getMemberName } from "@/lib/utils/display.js";
import {
  canSubmitRatingRequest,
  getNextRatingRequestDate,
} from "@/lib/utils/rating-request.js";

const statusLabels = {
  approved: "Approved",
  declined: "Declined",
  pending: "Pending administrator review",
};

export default function RatingRequests({
  currentUserId,
  feedbackMessage,
  members,
  requests,
}) {
  const ratingTargets = members.filter(
    (member) =>
      member._id.toHexString() !== currentUserId &&
      member.participatesAsMember !== false,
  );
  const latestRequest = requests[0];
  const nextRequestDate = latestRequest
    ? getNextRatingRequestDate(latestRequest.createdAt)
    : null;
  const canSubmit = canSubmitRatingRequest(latestRequest?.createdAt);

  return (
    <section id="rating-requests">
      <h2>Roommate reviews</h2>
      <p>
        Submit one review every seven days. An administrator must approve it
        before it changes a roommate&apos;s rating.
      </p>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      {canSubmit && ratingTargets.length ? (
        <form action={createRatingRequestAction}>
          <p>
            <label htmlFor="rated-user">Roommate</label>
            <select defaultValue="" id="rated-user" name="ratedUserId" required>
              <option disabled value="">
                Choose a roommate
              </option>
              {ratingTargets.map((member) => (
                <option
                  key={member._id.toHexString()}
                  value={member._id.toHexString()}
                >
                  {member.name}
                  {member.role === "admin" ? " (Admin)" : ""}
                </option>
              ))}
            </select>
          </p>

          <p>
            <label htmlFor="roommate-rating">Rating from 1 to 10</label>
            <input
              id="roommate-rating"
              max="10"
              min="1"
              name="rating"
              required
              step="1"
              type="number"
            />
          </p>

          <p>
            <label htmlFor="roommate-review-message">Review message</label>
            <textarea
              id="roommate-review-message"
              maxLength={500}
              name="message"
              required
              rows={4}
            />
          </p>

          <button type="submit">Submit roommate review</button>
        </form>
      ) : !ratingTargets.length ? (
        <p>No other participating household member is available to review.</p>
      ) : (
        <p>
          You can submit another review
          {nextRequestDate ? ` on ${formatDate(nextRequestDate)}` : " later"}.
        </p>
      )}

      <h3>Your recent review requests</h3>
      {requests.length ? (
        <ul>
          {requests.map((request) => (
            <li key={request._id.toHexString()}>
              <strong>
                {getMemberName(members, request.ratedUser)}: {request.rating}/10
              </strong>
              <p>{request.message}</p>
              <small>
                {statusLabels[request.status] || request.status} — submitted on{" "}
                {formatDate(request.createdAt)}
              </small>
            </li>
          ))}
        </ul>
      ) : (
        <p>You have not submitted a roommate review.</p>
      )}
    </section>
  );
}
