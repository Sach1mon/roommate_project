import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import Header from "@/components/header.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import {
  formatDate,
  getChoreStatusLabel,
  getMemberName,
} from "@/lib/utils/display.js";

import AdminChoreManagement from "./admin-chore-management.js";
import AdminParticipation from "./admin-participation.js";

export const metadata = {
  title: "My Page | Roommate",
};

function PersonalChores({ chores }) {
  return (
    <section>
      <h2>My chores</h2>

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
            </li>
          ))}
        </ul>
      ) : (
        <p>You do not have any assigned chores.</p>
      )}
    </section>
  );
}

function AdminReviews({ members, pendingChores, pendingRatingRequests }) {
  return (
    <>
      <section>
        <h2>Chores awaiting review</h2>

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
              </li>
            ))}
          </ul>
        ) : (
          <p>No chore completions are awaiting review.</p>
        )}
      </section>

      <section>
        <h2>Rating requests awaiting review</h2>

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
              </li>
            ))}
          </ul>
        ) : (
          <p>No rating requests are awaiting review.</p>
        )}
      </section>
    </>
  );
}

export default async function MyPage({ searchParams }) {
  await connection();

  const { session, user } = await requireCurrentUser();

  if (!user.householdId || !ObjectId.isValid(user.householdId)) {
    redirect("/dashboard");
  }

  const household = await db.collection("households").findOne(
    { _id: new ObjectId(user.householdId) },
    { projection: { choreAssignmentsRotatedAt: 1 } },
  );

  if (!household) {
    redirect("/dashboard");
  }

  const isAdmin = user.role === "admin";
  const participatesAsMember = user.participatesAsMember !== false;
  let chores;
  let members = [];
  let pendingRatingRequests = [];
  let choreFeedbackMessage = "";
  let participationFeedbackMessage = "";

  if (isAdmin) {
    const query = await searchParams;

    choreFeedbackMessage =
      typeof query?.choreMessage === "string" ? query.choreMessage : "";
    participationFeedbackMessage =
      typeof query?.participationMessage === "string"
        ? query.participationMessage
        : "";

    [members, chores, pendingRatingRequests] = await Promise.all([
      db
        .collection("user")
        .find(
          { householdId: user.householdId },
          {
            projection: { name: 1, participatesAsMember: 1, role: 1 },
          },
        )
        .sort({ name: 1 })
        .toArray(),
      db
        .collection("chores")
        .find({ householdId: user.householdId })
        .sort({ type: 1, deadline: 1 })
        .toArray(),
      db
        .collection("rating_requests")
        .find({ householdId: user.householdId, status: "pending" })
        .sort({ createdAt: 1 })
        .toArray(),
    ]);
  } else {
    chores = await db
      .collection("chores")
      .find({ householdId: user.householdId, user: session.user.id })
      .sort({ deadline: 1 })
      .toArray();
  }

  return (
    <>
      <Header currentPage="my-page" userName={user.name} />

      <main>
        <h1>{isAdmin ? "Admin page" : "My Page"}</h1>
        <dl>
          <dt>Name</dt>
          <dd>{user.name}</dd>

          <dt>Email</dt>
          <dd>{user.email}</dd>

          <dt>Role</dt>
          <dd>{isAdmin ? "Admin" : "Member"}</dd>

          {isAdmin ? (
            <>
              <dt>Household participation</dt>
              <dd>{participatesAsMember ? "Participating" : "Admin only"}</dd>
            </>
          ) : null}

          <dt>Rating</dt>
          <dd>
            {participatesAsMember
              ? typeof user.rating === "number"
                ? user.rating
                : 50
              : "Not participating"}
          </dd>
        </dl>

        {isAdmin ? (
          <>
            <AdminParticipation
              feedbackMessage={participationFeedbackMessage}
              participatesAsMember={participatesAsMember}
            />
            {participatesAsMember ? (
              <PersonalChores
                chores={chores.filter(
                  (chore) => chore.user === session.user.id,
                )}
              />
            ) : null}
            <AdminChoreManagement
              chores={chores}
              feedbackMessage={choreFeedbackMessage}
              household={household}
              members={members}
            />
            <AdminReviews
              members={members}
              pendingChores={chores.filter(
                (chore) => chore.status === "pending_review",
              )}
              pendingRatingRequests={pendingRatingRequests}
            />
          </>
        ) : (
          <PersonalChores chores={chores} />
        )}
      </main>
    </>
  );
}
