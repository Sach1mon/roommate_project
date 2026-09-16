import { connection } from "next/server";

import AppHeader from "@/components/app-header.js";
import { requireHouseholdMember } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { getHouseholdMembers } from "@/lib/house-users.js";
import { translateFeedback } from "@/lib/i18n/feedback.js";
import { getLocale } from "@/lib/i18n/get-locale.js";
import { translate } from "@/lib/i18n/translate.js";
import { getRecentWeeklyMemberActivities } from "@/lib/member-activity-history.js";
import { RATING_REQUEST_COOLDOWN_MILLISECONDS } from "@/lib/utils/rating-request.js";

import AdminChoreManagement from "./admin-chore-management.js";
import AdminParticipation from "./admin-participation.js";
import AdminReviews from "./admin-reviews.js";
import CreateHousehold from "./create-household.js";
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

  const query = await searchParams;
  const householdId =
    typeof query?.householdId === "string" ? query.householdId : "";
  const { houseUser, household, isHost, session, user } =
    await requireHouseholdMember(householdId);
  const locale = await getLocale();
  const isAdmin = isHost;
  const participatesAsMember = houseUser.participatesAsMember !== false;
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
      getHouseholdMembers(household),
      db
        .collection("chores")
        .find(
          isAdmin
            ? { householdId }
            : { householdId, user: session.user.id },
        )
        .sort(isAdmin ? { type: 1, deadline: 1 } : { deadline: 1 })
        .toArray(),
      isAdmin
        ? db
            .collection("rating_requests")
            .find({ householdId, status: "pending" })
            .sort({ createdAt: 1 })
            .toArray()
        : [],
      participatesAsMember
        ? db
            .collection("rating_requests")
            .find({
              householdId,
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
                householdId,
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
  const currentMember = members.find(
    (member) => member._id.toHexString() === session.user.id,
  );
  const activityMembers = isAdmin
    ? members
    : currentMember
      ? [currentMember]
      : [];
  const activityGroups = await Promise.all(
    activityMembers.map(async (member) => ({
      member,
      activities: await getRecentWeeklyMemberActivities({
        householdId,
        userId: member._id.toHexString(),
      }),
    })),
  );

  return (
    <>
      <AppHeader currentPage="my-page" householdId={householdId} user={user} />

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
              ? typeof houseUser.rating === "number"
                ? houseUser.rating
                : 50
              : translate(locale, "myPage.notParticipating")}
          </dd>
        </dl>

        {isAdmin ? <CreateHousehold locale={locale} /> : null}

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
              householdId={householdId}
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
                  householdId={householdId}
                  locale={locale}
                />
                <RatingRequests
                  activeCooldowns={activeRatingRequestCooldowns}
                  currentUserId={session.user.id}
                  feedbackMessage={ratingRequestFeedbackMessage}
                  householdId={householdId}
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
              householdId={householdId}
              locale={locale}
              members={members}
            />
            <AdminReviews
              feedbackMessage={reviewFeedbackMessage}
              householdId={householdId}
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
              householdId={householdId}
              locale={locale}
            />
            <RatingRequests
              activeCooldowns={activeRatingRequestCooldowns}
              currentUserId={session.user.id}
              feedbackMessage={ratingRequestFeedbackMessage}
              householdId={householdId}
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
