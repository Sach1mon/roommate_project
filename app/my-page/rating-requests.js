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
  activeCooldowns,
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
  const currentTime = new Date();
  const cooldownsByTarget = new Map();

  for (const request of activeCooldowns) {
    if (
      !cooldownsByTarget.has(request.ratedUser) &&
      !canSubmitRatingRequest(request.createdAt, currentTime)
    ) {
      cooldownsByTarget.set(request.ratedUser, request);
    }
  }

  const availableRatingTargets = ratingTargets.filter(
    (member) => !cooldownsByTarget.has(member._id.toHexString()),
  );
  const nextAvailableDate = ratingTargets
    .map((member) => cooldownsByTarget.get(member._id.toHexString()))
    .filter(Boolean)
    .map((request) => getNextRatingRequestDate(request.createdAt))
    .filter(Boolean)
    .sort((firstDate, secondDate) => firstDate - secondDate)[0];

  return (
    <section id="rating-requests">
      <h2>Roommate reviews</h2>
      <p>
        Submit one review for each roommate every seven days. An administrator
        must approve it before it changes a roommate&apos;s rating.
      </p>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      {availableRatingTargets.length ? (
        <form action={createRatingRequestAction}>
          <p>
            <label htmlFor="rated-user">Roommate</label>
            <select defaultValue="" id="rated-user" name="ratedUserId" required>
              <option disabled value="">
                Choose a roommate
              </option>
              {ratingTargets.map((member) => {
                const memberId = member._id.toHexString();
                const cooldownRequest = cooldownsByTarget.get(memberId);
                const availableAt = cooldownRequest
                  ? getNextRatingRequestDate(cooldownRequest.createdAt)
                  : null;

                return (
                  <option
                    disabled={Boolean(cooldownRequest)}
                    key={memberId}
                    value={memberId}
                  >
                    {member.name}
                    {member.role === "admin" ? " (Admin)" : ""}
                    {availableAt
                      ? ` — available ${formatDate(availableAt)}`
                      : ""}
                  </option>
                );
              })}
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
          You can review another roommate
          {nextAvailableDate
            ? ` on ${formatDate(nextAvailableDate)}`
            : " after the seven-day cooldown"}
          .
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
