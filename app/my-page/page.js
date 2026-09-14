import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import AppHeader from "@/components/app-header.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { translateFeedback } from "@/lib/i18n/feedback.js";
import { getLocale } from "@/lib/i18n/get-locale.js";
import { translate } from "@/lib/i18n/translate.js";
import { getRecentWeeklyMemberActivities } from "@/lib/member-activity-history.js";
import { RATING_REQUEST_COOLDOWN_MILLISECONDS } from "@/lib/utils/rating-request.js";

import AdminChoreManagement from "./admin-chore-management.js";
import AdminParticipation from "./admin-participation.js";
import AdminReviews from "./admin-reviews.js";
import PersonalChores from "./personal-chores.js";
import RatingRequests from "./rating-requests.js";
import WeeklyActivityHistory from "./weekly-activity-history.js";
import styles from "./page.module.css";

export async function generateMetadata() {
  const locale = await getLocale();

  return { title: translate(locale, "metadata.myPage") };
}

export default async function MyPage({ searchParams }) {
  await connection();

  const { session, user } = await requireCurrentUser();
  const locale = await getLocale();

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
  const completionFeedbackMessage = translateFeedback(
    locale,
    typeof query?.completionMessage === "string" ? query.completionMessage : "",
  );
  const choreFeedbackMessage = translateFeedback(
    locale,
    typeof query?.choreMessage === "string" ? query.choreMessage : "",
  );
  const participationFeedbackMessage =
    translateFeedback(
      locale,
      typeof query?.participationMessage === "string"
        ? query.participationMessage
        : "",
    );
  const reviewFeedbackMessage = translateFeedback(
    locale,
    typeof query?.reviewMessage === "string" ? query.reviewMessage : "",
  );
  const ratingRequestFeedbackMessage = translateFeedback(
    locale,
    typeof query?.ratingRequestMessage === "string"
      ? query.ratingRequestMessage
      : "",
  );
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

      <main className={styles.myPage} data-my-page>
        <h1>{translate(locale, isAdmin ? "myPage.adminPage" : "myPage.title")}</h1>
        <dl>
          <dt>{translate(locale, "common.name")}</dt>
          <dd>{user.name}</dd>

          <dt>{translate(locale, "common.email")}</dt>
          <dd>{user.email}</dd>

          <dt>{translate(locale, "myPage.role")}</dt>
          <dd>{translate(locale, isAdmin ? "common.admin" : "common.member")}</dd>

          {isAdmin ? (
            <>
              <dt>{translate(locale, "myPage.participation")}</dt>
              <dd>{translate(locale, participatesAsMember ? "myPage.participating" : "myPage.adminOnly")}</dd>
            </>
          ) : null}

          <dt>{translate(locale, "common.rating")}</dt>
          <dd>
            {participatesAsMember
              ? typeof user.rating === "number"
                ? user.rating
                : 50
              : translate(locale, "myPage.notParticipating")}
          </dd>
        </dl>

        <WeeklyActivityHistory
          activityGroups={activityGroups}
          isAdmin={isAdmin}
          locale={locale}
          members={members}
        />

        {isAdmin ? (
          <>
            <AdminParticipation
              feedbackMessage={participationFeedbackMessage}
              locale={locale}
              participatesAsMember={participatesAsMember}
            />
            {participatesAsMember ? (
              <>
                <PersonalChores
                  chores={chores.filter(
                    (chore) => chore.user === session.user.id,
                  )}
                  feedbackMessage={completionFeedbackMessage}
                  locale={locale}
                />
                <RatingRequests
                  activeCooldowns={activeRatingRequestCooldowns}
                  currentUserId={session.user.id}
                  feedbackMessage={ratingRequestFeedbackMessage}
                  locale={locale}
                  members={members}
                  requests={submittedRatingRequests}
                />
              </>
            ) : null}
            <AdminChoreManagement
              chores={chores}
              feedbackMessage={choreFeedbackMessage}
              household={household}
              locale={locale}
              members={members}
            />
            <AdminReviews
              feedbackMessage={reviewFeedbackMessage}
              locale={locale}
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
              locale={locale}
            />
            <RatingRequests
              activeCooldowns={activeRatingRequestCooldowns}
              currentUserId={session.user.id}
              feedbackMessage={ratingRequestFeedbackMessage}
              locale={locale}
              members={members}
              requests={submittedRatingRequests}
            />
          </>
        )}
      </main>
    </>
  );
}
