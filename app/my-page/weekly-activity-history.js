import {
  formatDate,
  getMemberName,
} from "@/lib/utils/display.js";
import { translate } from "@/lib/i18n/translate.js";

function ChoreCompletion({ activity, locale }) {
  return (
    <>
      <strong>{activity.description}</strong>
      <br />
      {translate(locale, activity.type === "weekly" ? "activity.weeklyChore" : "activity.monthlyChore")}
      {" — "}
      {translate(locale, "activity.completed", { date: formatDate(activity.occurredAt, locale) })}
      {activity.completionRating ? (
        <>
          {" — "}
          {translate(locale, "activity.rating", { rating: activity.completionRating })}
        </>
      ) : null}
      {activity.completionReviewMessage ? (
        <p>{activity.completionReviewMessage}</p>
      ) : null}
      {activity.imageurl ? (
        <a href={activity.imageurl}>{translate(locale, "activity.viewImage")}</a>
      ) : null}
    </>
  );
}

function RoommateReview({ activity, locale, members }) {
  const ratedMemberName = getMemberName(
    members,
    activity.ratedUser,
    translate(locale, "common.formerMember"),
  );

  return (
    <>
      <strong>{translate(locale, "activity.roommateReview", { name: ratedMemberName })}</strong>
      <br />
      {translate(locale, "activity.approved", { date: formatDate(activity.occurredAt, locale) })}
      {" — "}
      {translate(locale, "activity.rating", { rating: activity.rating })}
      {activity.message ? <p>{activity.message}</p> : null}
    </>
  );
}

function ActivityList({ activities, locale, members }) {
  if (!activities.length) {
    return <p>{translate(locale, "activity.none")}</p>;
  }

  return (
    <ul>
      {activities.map((activity) => (
        <li key={activity.activityId}>
          {activity.activityType === "roommate-review" ? (
            <RoommateReview activity={activity} locale={locale} members={members} />
          ) : (
            <ChoreCompletion activity={activity} locale={locale} />
          )}
        </li>
      ))}
    </ul>
  );
}

export default function WeeklyActivityHistory({
  activityGroups,
  isAdmin,
  locale,
  members,
}) {
  return (
    <section id="weekly-activity-history">
      <h2>{translate(locale, "activity.title")}</h2>
      <p>
        {isAdmin
          ? translate(locale, "activity.adminHelp")
          : translate(locale, "activity.userHelp")}
      </p>

      {activityGroups.map(({ activities, member }) =>
        isAdmin ? (
          <article key={member._id.toHexString()}>
            <h3>{member.name}</h3>
            <ActivityList activities={activities} locale={locale} members={members} />
          </article>
        ) : (
          <ActivityList
            activities={activities}
            key={member._id.toHexString()}
            locale={locale}
            members={members}
          />
        ),
      )}
    </section>
  );
}
