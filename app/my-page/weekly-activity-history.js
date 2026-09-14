import {
  formatDate,
  getMemberName,
} from "@/lib/utils/display.js";

function ChoreCompletion({ activity }) {
  return (
    <>
      <strong>{activity.description}</strong>
      <br />
      {activity.type === "weekly" ? "Weekly chore" : "Monthly chore"}
      {" — Completed "}
      {formatDate(activity.occurredAt)}
      {activity.completionRating ? (
        <>
          {" — Rating "}
          {activity.completionRating}/10
        </>
      ) : null}
      {activity.completionReviewMessage ? (
        <p>{activity.completionReviewMessage}</p>
      ) : null}
      {activity.imageurl ? (
        <a href={activity.imageurl}>View confirmation image</a>
      ) : null}
    </>
  );
}

function RoommateReview({ activity, members }) {
  const ratedMemberName = getMemberName(
    members,
    activity.ratedUser,
    "Former household member",
  );

  return (
    <>
      <strong>Roommate review for {ratedMemberName}</strong>
      <br />
      Approved {formatDate(activity.occurredAt)} — Rating {activity.rating}/10
      {activity.message ? <p>{activity.message}</p> : null}
    </>
  );
}

function ActivityList({ activities, members }) {
  if (!activities.length) {
    return <p>No chores or roommate reviews were approved this week.</p>;
  }

  return (
    <ul>
      {activities.map((activity) => (
        <li key={activity.activityId}>
          {activity.activityType === "roommate-review" ? (
            <RoommateReview activity={activity} members={members} />
          ) : (
            <ChoreCompletion activity={activity} />
          )}
        </li>
      ))}
    </ul>
  );
}

export default function WeeklyActivityHistory({
  activityGroups,
  isAdmin,
  members,
}) {
  return (
    <section id="weekly-activity-history">
      <h2>This week&apos;s activity</h2>
      <p>
        {isAdmin
          ? "Up to 20 recent approved chore completions and submitted roommate reviews are shown for each household member."
          : "Up to 20 of your recent approved chore completions and submitted roommate reviews from this week are shown below."}
      </p>

      {activityGroups.map(({ activities, member }) =>
        isAdmin ? (
          <article key={member._id.toHexString()}>
            <h3>{member.name}</h3>
            <ActivityList activities={activities} members={members} />
          </article>
        ) : (
          <ActivityList
            activities={activities}
            key={member._id.toHexString()}
            members={members}
          />
        ),
      )}
    </section>
  );
}
