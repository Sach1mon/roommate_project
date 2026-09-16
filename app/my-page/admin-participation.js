import { updateAdminParticipationAction } from "@/app/actions/household-participation.js";
import { translate } from "@/lib/i18n/translate.js";

export default function AdminParticipation({
  feedbackMessage,
  householdId,
  locale,
  participatesAsMember,
}) {
  return (
    <section id="household-participation">
      <h2>{translate(locale, "myPage.participation")}</h2>
      <p>{translate(locale, "participation.description")}</p>

      {feedbackMessage ? <p role="status">{feedbackMessage}</p> : null}

      <form action={updateAdminParticipationAction}>
        <input name="householdId" type="hidden" value={householdId} />
        <input
          name="participatesAsMember"
          type="hidden"
          value={participatesAsMember ? "false" : "true"}
        />
        <button type="submit">
          {translate(
            locale,
            participatesAsMember ? "participation.stop" : "participation.start",
          )}
        </button>
      </form>

      {participatesAsMember ? (
        <small>
          {translate(locale, "participation.activeHelp")}
        </small>
      ) : (
        <small>
          {translate(locale, "participation.inactiveHelp")}
        </small>
      )}
    </section>
  );
}
