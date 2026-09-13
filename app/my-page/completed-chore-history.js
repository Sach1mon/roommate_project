import { formatDate } from "@/lib/utils/display.js";

function CompletionList({ completions }) {
  if (!completions.length) {
    return <p>No chores have been completed this week.</p>;
  }

  return (
    <ul>
      {completions.map((completion) => (
        <li key={completion.completionId}>
          <strong>{completion.description}</strong>
          <br />
          {completion.type === "weekly" ? "Weekly" : "Monthly"}
          {" — Completed "}
          {formatDate(completion.reviewedAt)}
          {completion.completionRating ? (
            <>
              {" — Rating "}
              {completion.completionRating}/10
            </>
          ) : null}
          {completion.completionReviewMessage ? (
            <p>{completion.completionReviewMessage}</p>
          ) : null}
          {completion.imageurl ? (
            <a href={completion.imageurl}>View confirmation image</a>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export default function CompletedChoreHistory({ completionGroups, isAdmin }) {
  return (
    <section id="completed-chore-history">
      <h2>This week&apos;s completed chores</h2>
      <p>
        {isAdmin
          ? "The 20 most recently completed chores are shown for each household member."
          : "Your 20 most recently completed chores from this week are shown below."}
      </p>

      {completionGroups.map(({ completions, member }) =>
        isAdmin ? (
          <article key={member._id.toHexString()}>
            <h3>{member.name}</h3>
            <CompletionList completions={completions} />
          </article>
        ) : (
          <CompletionList
            completions={completions}
            key={member._id.toHexString()}
          />
        ),
      )}
    </section>
  );
}
