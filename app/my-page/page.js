import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import AppHeader from "@/components/app-header.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { getRecentWeeklyMemberActivities } from "@/lib/member-activity-history.js";
import { RATING_REQUEST_COOLDOWN_MILLISECONDS } from "@/lib/utils/rating-request.js";

import AdminChoreManagement from "./admin-chore-management.js";
import AdminParticipation from "./admin-participation.js";
import AdminReviews from "./admin-reviews.js";
import PersonalChores from "./personal-chores.js";
import RatingRequests from "./rating-requests.js";
import WeeklyActivityHistory from "./weekly-activity-history.js";

export const metadata = {
  title: "My Page | Roommate",
};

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
  const query = await searchParams;
  const completionFeedbackMessage =
    typeof query?.completionMessage === "string" ? query.completionMessage : "";
  const choreFeedbackMessage =
    typeof query?.choreMessage === "string" ? query.choreMessage : "";
  const participationFeedbackMessage =
    typeof query?.participationMessage === "string"
      ? query.participationMessage
      : "";
  const reviewFeedbackMessage =
    typeof query?.reviewMessage === "string" ? query.reviewMessage : "";
  const ratingRequestFeedbackMessage =
    typeof query?.ratingRequestMessage === "string"
      ? query.ratingRequestMessage
      : "";
  const [
    members,
    chores,
    pendingRatingRequests,
    submittedRatingRequests,
    activeRatingRequestCooldowns,
  ] = await Promise.all([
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
        .find(
          isAdmin
            ? { householdId: user.householdId }
            : { householdId: user.householdId, user: session.user.id },
        )
        .sort(isAdmin ? { type: 1, deadline: 1 } : { deadline: 1 })
        .toArray(),
      isAdmin
        ? db
            .collection("rating_requests")
            .find({ householdId: user.householdId, status: "pending" })
            .sort({ createdAt: 1 })
            .toArray()
        : [],
      participatesAsMember
        ? db
            .collection("rating_requests")
            .find({
              householdId: user.householdId,
              reviewerUserId: session.user.id,
            })
            .sort({ createdAt: -1 })
            .limit(5)
            .toArray()
        : [],
      participatesAsMember
        ? db
            .collection("rating_requests")
            .find(
              {
                householdId: user.householdId,
                reviewerUserId: session.user.id,
                $expr: {
                  $gt: [
                    "$createdAt",
                    {
                      $subtract: [
                        "$$NOW",
                        RATING_REQUEST_COOLDOWN_MILLISECONDS,
                      ],
                    },
                  ],
                },
              },
              { projection: { createdAt: 1, ratedUser: 1 } },
            )
            .sort({ createdAt: -1 })
            .toArray()
        : [],
    ]);
  const activityMembers = isAdmin ? members : [user];
  const activityGroups = await Promise.all(
    activityMembers.map(async (member) => ({
      member,
      activities: await getRecentWeeklyMemberActivities({
        householdId: user.householdId,
        userId: member._id.toHexString(),
      }),
    })),
  );

  return (
    <>
      <AppHeader currentPage="my-page" user={user} />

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

        <WeeklyActivityHistory
          activityGroups={activityGroups}
          isAdmin={isAdmin}
          members={members}
        />

        {isAdmin ? (
          <>
            <AdminParticipation
              feedbackMessage={participationFeedbackMessage}
              participatesAsMember={participatesAsMember}
            />
            {participatesAsMember ? (
              <>
                <PersonalChores
                  chores={chores.filter(
                    (chore) => chore.user === session.user.id,
                  )}
                  feedbackMessage={completionFeedbackMessage}
                />
                <RatingRequests
                  activeCooldowns={activeRatingRequestCooldowns}
                  currentUserId={session.user.id}
                  feedbackMessage={ratingRequestFeedbackMessage}
                  members={members}
                  requests={submittedRatingRequests}
                />
              </>
            ) : null}
            <AdminChoreManagement
              chores={chores}
              feedbackMessage={choreFeedbackMessage}
              household={household}
              members={members}
            />
            <AdminReviews
              feedbackMessage={reviewFeedbackMessage}
              members={members}
              pendingChores={chores.filter(
                (chore) => chore.status === "pending_review",
              )}
              pendingRatingRequests={pendingRatingRequests}
            />
          </>
        ) : (
          <>
            <PersonalChores
              chores={chores}
              feedbackMessage={completionFeedbackMessage}
            />
            <RatingRequests
              activeCooldowns={activeRatingRequestCooldowns}
              currentUserId={session.user.id}
              feedbackMessage={ratingRequestFeedbackMessage}
              members={members}
              requests={submittedRatingRequests}
            />
          </>
        )}
      </main>
    </>
  );
}
