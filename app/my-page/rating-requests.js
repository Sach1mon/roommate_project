import { createRatingRequestAction } from "@/app/actions/rating-requests/create.js";
import { translate } from "@/lib/i18n/translate.js";
import { formatDate, getMemberName } from "@/lib/utils/display.js";
import {
  canSubmitRatingRequest,
  getNextRatingRequestDate,
} from "@/lib/utils/rating-request.js";

export default function RatingRequests({
  activeCooldowns,
  currentUserId,
  feedbackMessage,
  householdId,
  locale,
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
      <h2>{translate(locale, "ratingRequests.title")}</h2>
      <p>{translate(locale, "ratingRequests.description")}</p>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      {availableRatingTargets.length ? (
        <form action={createRatingRequestAction}>
          <input name="householdId" type="hidden" value={householdId} />
          <p>
            <label htmlFor="rated-user">{translate(locale, "ratingRequests.roommate")}</label>
            <select defaultValue="" id="rated-user" name="ratedUserId" required>
              <option disabled value="">
                {translate(locale, "ratingRequests.choose")}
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
                    {member.role === "admin" ? translate(locale, "ratingRequests.adminSuffix") : ""}
                    {availableAt
                      ? ` — ${translate(locale, "ratingRequests.available", {
                          date: formatDate(availableAt, locale),
                        })}`
                      : ""}
                  </option>
                );
              })}
            </select>
          </p>

          <p>
            <label htmlFor="roommate-rating">{translate(locale, "reviews.ratingLabel")}</label>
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
            <label htmlFor="roommate-review-message">{translate(locale, "reviews.message")}</label>
            <textarea
              id="roommate-review-message"
              maxLength={500}
              name="message"
              required
              rows={4}
            />
          </p>

          <button type="submit">{translate(locale, "ratingRequests.submit")}</button>
        </form>
      ) : !ratingTargets.length ? (
        <p>{translate(locale, "ratingRequests.noTarget")}</p>
      ) : (
        <p>
          {nextAvailableDate
            ? translate(locale, "ratingRequests.nextOn", {
                date: formatDate(nextAvailableDate, locale),
              })
            : translate(locale, "ratingRequests.afterCooldown")}
        </p>
      )}

      <h3>{translate(locale, "ratingRequests.recent")}</h3>
      {requests.length ? (
        <ul>
          {requests.map((request) => (
            <li key={request._id.toHexString()}>
              <strong>
                {getMemberName(members, request.ratedUser, translate(locale, "common.unknownMember"))}: {request.rating}/10
              </strong>
              <p>{request.message}</p>
              <small>
                {translate(locale, "ratingRequests.statusDate", {
                  status: ["approved", "declined", "pending"].includes(
                    request.status,
                  )
                    ? translate(locale, `ratingRequests.${request.status}`)
                    : request.status,
                  date: formatDate(request.createdAt, locale),
                })}
              </small>
            </li>
          ))}
        </ul>
      ) : (
        <p>{translate(locale, "ratingRequests.none")}</p>
      )}
    </section>
  );
}
