import Link from "next/link";
import { connection } from "next/server";

import { updateHouseholdRulesAction } from "@/app/actions/household-rules.js";
import AppHeader from "@/components/app-header.js";
import {
  requireCurrentUser,
  requireHouseholdMember,
} from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import {
  getHouseholdMembers,
  getUserHouseholds,
} from "@/lib/house-users.js";
import { getLocale } from "@/lib/i18n/get-locale.js";
import { translate } from "@/lib/i18n/translate.js";
import {
  formatDate,
  getChoreStatusLabel,
  getMemberName,
} from "@/lib/utils/display.js";

import HouseholdSetup from "./household-setup.js";
import styles from "./page.module.css";

const houseRulesResultCodes = new Set([
  "error",
  "invalid",
  "too-long",
  "unchanged",
  "updated",
]);

export async function generateMetadata() {
  const locale = await getLocale();

  return { title: translate(locale, "metadata.dashboard") };
}

function ChoreList({ chores, emptyMessage, locale, members }) {
  if (!chores.length) {
    return <p className={styles.emptyState}>{emptyMessage}</p>;
  }

  return (
    <ul className={styles.choreList}>
      {chores.map((chore) => (
        <li className={styles.choreItem} key={chore._id.toHexString()}>
          <div>
            <strong className={styles.choreTitle}>{chore.description}</strong>
            <div className={styles.choreDetails}>
              {translate(locale, "dashboard.assignedTo", {
                name: getMemberName(
                  members,
                  chore.user,
                  translate(locale, "dashboard.unassigned"),
                ),
              })}
            </div>
          </div>
          <div className={styles.choreMeta}>
            <span>{`${translate(locale, "common.due")} ${formatDate(chore.deadline, locale)}`}</span>
            <span className={styles.choreStatus}>
              {getChoreStatusLabel(chore.status, locale)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function HouseholdSelection({ headingId, headingKey, households, locale }) {
  return (
    <section
      aria-labelledby={headingId}
      className={`${styles.dashboardCard} ${styles.setupCard}`}
    >
      <h2 id={headingId}>{translate(locale, headingKey)}</h2>
      <p>{translate(locale, "household.selectHelp")}</p>
      <ul>
        {households.map((household) => {
          const householdId = household._id.toHexString();

          return (
            <li key={householdId}>
              <Link href={`/dashboard?householdId=${householdId}`}>
                <strong>{household.name}</strong>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default async function DashboardPage({ searchParams }) {
  await connection();

  const query = await searchParams;
  const selectedHouseholdId =
    typeof query?.householdId === "string" ? query.householdId : "";
  const currentUser = selectedHouseholdId
    ? await requireHouseholdMember(selectedHouseholdId)
    : await requireCurrentUser();
  const { session, user } = currentUser;
  const userId = currentUser.userObjectId.toHexString();
  const household = currentUser.household || null;
  const isHost = currentUser.isHost || false;
  const householdId = household ? selectedHouseholdId : "";
  const locale = await getLocale();
  const houseRulesResult =
    typeof query?.rules === "string" ? query.rules : "";
  const houseRulesMessage = houseRulesResultCodes.has(houseRulesResult)
    ? translate(locale, `rules.${houseRulesResult}`)
    : "";
  const houseRulesUpdateFailed = ["error", "invalid", "too-long"].includes(
    houseRulesResult,
  );
  const households = household ? [] : await getUserHouseholds(userId);
  const managedHouseholds = households.filter(
    (availableHousehold) => availableHousehold.userId === userId,
  );
  const participatingHouseholds = households.filter(
    (availableHousehold) => availableHousehold.userId !== userId,
  );
  const hasManagedHouseholds = managedHouseholds.length > 0;
  const hasParticipatingHouseholds = participatingHouseholds.length > 0;
  const [members, chores, recentPosts] = household
    ? await Promise.all([
        getHouseholdMembers(household),
        db
          .collection("chores")
          .find({ householdId })
          .sort({ deadline: 1 })
          .toArray(),
        db
          .collection("posts")
          // Teacher: 최근 글 5개를 먼저 고른 뒤 댓글을 $lookup으로 연결하고 $size로 개수를 셉니다. 글 2개·댓글 3개 예제로 중간 문서를 적고, AI에게 find와 댓글 count 조회로 푼 대안의 조회 횟수를 비교하게 해 보기.
          .aggregate([
            { $match: { householdId } },
            { $sort: { createdAt: -1 } },
            { $limit: 5 },
            { $set: { postIdForComments: { $toString: "$_id" } } },
            {
              $lookup: {
                from: "comments",
                localField: "postIdForComments",
                foreignField: "postId",
                as: "comments",
              },
            },
            {
              $project: {
                commentCount: { $size: "$comments" },
                content: 1,
                createdAt: 1,
                title: 1,
                userId: 1,
              },
            },
          ])
          .toArray(),
      ])
    : [[], [], []];
  const weeklyChores = chores.filter((chore) => chore.type === "weekly");
  const monthlyChores = chores.filter((chore) => chore.type === "monthly");
  const participatingMemberCount = members.filter(
    (member) => member.participatesAsMember !== false,
  ).length;

  return (
    <>
      <AppHeader
        currentPage="dashboard"
        householdId={householdId}
        user={user}
      />

      <main className={styles.dashboardMain} data-dashboard>
        <section className={styles.dashboardIntro}>
          <div>
            <h1>{translate(locale, "dashboard.welcome", { name: session.user.name })}</h1>
            <p>{translate(locale, "dashboard.signedInAs", { email: session.user.email })}</p>
          </div>
          {household ? (
            <div className={styles.householdOverview}>
              <span>{household.name}</span>
              <span>{`${translate(locale, "dashboard.participatingMembers")}: ${participatingMemberCount}`}</span>
              <span>
                <Link href="/dashboard">
                  {translate(locale, "household.change")}
                </Link>
              </span>
            </div>
          ) : null}
        </section>

        {!household && !households.length ? (
          <section className={`${styles.dashboardCard} ${styles.setupCard}`}>
            <HouseholdSetup locale={locale} />
          </section>
        ) : !household &&
          hasManagedHouseholds &&
          hasParticipatingHouseholds ? (
          <div className={styles.dashboardGrid}>
            <HouseholdSelection
              headingId="managed-household-selection-heading"
              headingKey="household.select"
              households={managedHouseholds}
              locale={locale}
            />
            <HouseholdSelection
              headingId="participating-household-selection-heading"
              headingKey="household.joinSelect"
              households={participatingHouseholds}
              locale={locale}
            />
          </div>
        ) : !household ? (
          <HouseholdSelection
            headingId={
              hasManagedHouseholds
                ? "managed-household-selection-heading"
                : "participating-household-selection-heading"
            }
            headingKey={
              hasManagedHouseholds
                ? "household.select"
                : "household.joinSelect"
            }
            households={
              hasManagedHouseholds ? managedHouseholds : participatingHouseholds
            }
            locale={locale}
          />
        ) : (
          <div className={styles.dashboardGrid}>
            <section className={`${styles.dashboardCard} ${styles.rulesCard}`}>
              <div className={styles.cardHeading}>
                <div>
                  <h2>{translate(locale, "dashboard.houseRules")}</h2>
                  <p>{household.name}</p>
                </div>
              </div>
              <dl>
                <dt>{translate(locale, "household.id")}</dt>
                <dd>{household._id.toHexString()}</dd>

                <dt>{translate(locale, "dashboard.yourRole")}</dt>
                <dd>{translate(locale, isHost ? "common.admin" : "common.member")}</dd>

                <dt>{translate(locale, "dashboard.participatingMembers")}</dt>
                <dd>{participatingMemberCount}</dd>
              </dl>

              <p className={styles.rulesText} id="house-rules">
                {household.rules || translate(locale, "dashboard.noRules")}
              </p>
              {houseRulesMessage ? (
                <p aria-live="polite">{houseRulesMessage}</p>
              ) : null}

              {isHost ? (
                <details open={houseRulesUpdateFailed}>
                  <summary>{translate(locale, "dashboard.editRules")}</summary>
                  <form action={updateHouseholdRulesAction}>
                    <input name="householdId" type="hidden" value={householdId} />
                    <p>
                      <label htmlFor="household-rules">{translate(locale, "dashboard.houseRules")}</label>
                      <textarea
                        defaultValue={household.rules || ""}
                        id="household-rules"
                        maxLength={2000}
                        name="rules"
                        rows={6}
                      />
                    </p>
                    <p>
                      <small>
                        {translate(locale, "dashboard.rulesHelp")}
                      </small>
                    </p>
                    <button type="submit">{translate(locale, "dashboard.saveRules")}</button>
                  </form>
                </details>
              ) : null}
            </section>

            <section className={`${styles.dashboardCard} ${styles.choresCard}`}>
              <div className={styles.cardHeading}>
                <div>
                  <h2>{translate(locale, "dashboard.weeklyChores")}</h2>
                </div>
              </div>
              <ChoreList
                chores={weeklyChores}
                emptyMessage={translate(locale, "dashboard.noWeeklyChores")}
                locale={locale}
                members={members}
              />
            </section>

            <section className={`${styles.dashboardCard} ${styles.choresCard}`}>
              <div className={styles.cardHeading}>
                <div>
                  <h2>{translate(locale, "dashboard.monthlyChores")}</h2>
                </div>
              </div>
              <ChoreList
                chores={monthlyChores}
                emptyMessage={translate(locale, "dashboard.noMonthlyChores")}
                locale={locale}
                members={members}
              />
            </section>

            <section className={`${styles.dashboardCard} ${styles.membersCard}`}>
              <div className={styles.cardHeading}>
                <div>
                  <h2>{translate(locale, "dashboard.members")}</h2>
                  <p>{translate(locale, "dashboard.participatingMembers")}</p>
                </div>
              </div>
              <ul className={styles.memberList}>
                {members.map((member) => (
                  <li className={styles.memberItem} key={member._id.toHexString()}>
                    <span className={styles.memberAvatar}>
                      {member.name.slice(0, 1)}
                    </span>
                    <div>
                      <strong className={styles.memberName}>{member.name}</strong>
                      <span className={styles.memberDetails}>
                        {translate(locale, member.role === "admin" ? "common.admin" : "common.member")}
                        {member.participatesAsMember === false
                          ? ` · ${translate(locale, "dashboard.notParticipating")}`
                          : ` · ${translate(locale, "common.rating")} ${
                              typeof member.rating === "number" ? member.rating : 50
                            }`}
                      </span>
                    </div>
                    <span aria-hidden="true" className={styles.memberArrow}>›</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className={`${styles.dashboardCard} ${styles.postsCard}`}>
              <div className={styles.cardHeading}>
                <div>
                  <h2>{translate(locale, "dashboard.recentPosts")}</h2>
                  <p>{translate(locale, "header.noticeBoard")}</p>
                </div>
              </div>

              {recentPosts.length ? (
                <ul className={styles.postList}>
                  {recentPosts.map((post) => (
                    <li className={styles.postItem} key={post._id.toHexString()}>
                      <strong>
                        <Link
                          href={`/notice-board?householdId=${householdId}&post=${post._id.toHexString()}`}
                        >
                          {post.title}
                        </Link>
                      </strong>
                      <p>{post.content}</p>
                      <small>
                        {translate(locale, "dashboard.postedBy", {
                          name: getMemberName(members, post.userId, translate(locale, "common.unknownMember")),
                          date: formatDate(post.createdAt, locale),
                        })}
                        {" — "}
                        {translate(
                          locale,
                          post.commentCount === 1
                            ? "dashboard.commentCount"
                            : "dashboard.commentsCount",
                          { count: post.commentCount },
                        )}
                      </small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.emptyState}>{translate(locale, "dashboard.noPosts")}</p>
              )}

              <p className={styles.noticeLink}>
                <Link href={`/notice-board?householdId=${householdId}`}>
                  {translate(locale, "dashboard.viewNoticeBoard")}
                </Link>
              </p>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
