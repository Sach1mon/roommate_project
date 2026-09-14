import { ObjectId } from "mongodb";
import Link from "next/link";
import { connection } from "next/server";

import { updateHouseholdRulesAction } from "@/app/actions/household-rules.js";
import AppHeader from "@/components/app-header.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { getLocale } from "@/lib/i18n/get-locale.js";
import { translate } from "@/lib/i18n/translate.js";
import {
  formatDate,
  getChoreStatusLabel,
  getMemberName,
} from "@/lib/utils/display.js";

import HouseholdSetup from "./household-setup.js";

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
    return <p>{emptyMessage}</p>;
  }

  return (
    <ul>
      {chores.map((chore) => (
        <li key={chore._id.toHexString()}>
          <strong>{chore.description}</strong>
          <br />
          {translate(locale, "dashboard.assignedTo", {
            name: getMemberName(
              members,
              chore.user,
              translate(locale, "dashboard.unassigned"),
            ),
          })}
          {" — "}
          {getChoreStatusLabel(chore.status, locale)}
          {` — ${translate(locale, "common.due")} `}
          {formatDate(chore.deadline, locale)}
        </li>
      ))}
    </ul>
  );
}

export default async function DashboardPage({ searchParams }) {
  await connection();

  const { session, user } = await requireCurrentUser();
  const locale = await getLocale();
  const query = await searchParams;
  const houseRulesResult =
    typeof query?.rules === "string" ? query.rules : "";
  const houseRulesMessage = houseRulesResultCodes.has(houseRulesResult)
    ? translate(locale, `rules.${houseRulesResult}`)
    : "";
  const houseRulesUpdateFailed = ["error", "invalid", "too-long"].includes(
    houseRulesResult,
  );
  const hasValidHouseholdId =
    user.householdId && ObjectId.isValid(user.householdId);
  const household = hasValidHouseholdId
    ? await db.collection("households").findOne({
        _id: new ObjectId(user.householdId),
      })
    : null;
  const [members, chores, recentPosts] = household
    ? await Promise.all([
        db
          .collection("user")
          .find(
            { householdId: user.householdId },
            {
              projection: {
                name: 1,
                participatesAsMember: 1,
                rating: 1,
                role: 1,
              },
            },
          )
          .sort({ role: 1, name: 1 })
          .toArray(),
        db
          .collection("chores")
          .find({ householdId: user.householdId })
          .sort({ deadline: 1 })
          .toArray(),
        db
          .collection("posts")
          .aggregate([
            { $match: { householdId: user.householdId } },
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
      <AppHeader currentPage="dashboard" user={user} />

      <main>
        <h1>{translate(locale, "dashboard.welcome", { name: session.user.name })}</h1>
        <p>{translate(locale, "dashboard.signedInAs", { email: session.user.email })}</p>

        {!user.householdId ? (
          <HouseholdSetup locale={locale} />
        ) : !household ? (
          <section>
            <h2>{translate(locale, "dashboard.yourHousehold")}</h2>
            <p>{translate(locale, "dashboard.householdMissing")}</p>
          </section>
        ) : (
          <>
            <section>
              <h2>{household.name}</h2>
              <dl>
                <dt>{translate(locale, "household.id")}</dt>
                <dd>{household._id.toHexString()}</dd>

                <dt>{translate(locale, "dashboard.yourRole")}</dt>
                <dd>{translate(locale, user.role === "admin" ? "common.admin" : "common.member")}</dd>

                <dt>{translate(locale, "dashboard.participatingMembers")}</dt>
                <dd>{participatingMemberCount}</dd>
              </dl>

              <h3 id="house-rules">{translate(locale, "dashboard.houseRules")}</h3>
              <p>{household.rules || translate(locale, "dashboard.noRules")}</p>
              {houseRulesMessage ? (
                <p aria-live="polite">{houseRulesMessage}</p>
              ) : null}

              {user.role === "admin" ? (
                <details open={houseRulesUpdateFailed}>
                  <summary>{translate(locale, "dashboard.editRules")}</summary>
                  <form action={updateHouseholdRulesAction}>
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

            <section>
              <h2>{translate(locale, "dashboard.members")}</h2>
              <ul>
                {members.map((member) => (
                  <li key={member._id.toHexString()}>
                    <strong>{member.name}</strong>
                    {" — "}
                    {translate(locale, member.role === "admin" ? "common.admin" : "common.member")}
                    {member.participatesAsMember === false ? (
                      ` — ${translate(locale, "dashboard.notParticipating")}`
                    ) : (
                      <>
                        {` — ${translate(locale, "common.rating")} `}
                        {typeof member.rating === "number" ? member.rating : 50}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2>{translate(locale, "dashboard.weeklyChores")}</h2>
              <ChoreList
                chores={weeklyChores}
                emptyMessage={translate(locale, "dashboard.noWeeklyChores")}
                locale={locale}
                members={members}
              />
            </section>

            <section>
              <h2>{translate(locale, "dashboard.monthlyChores")}</h2>
              <ChoreList
                chores={monthlyChores}
                emptyMessage={translate(locale, "dashboard.noMonthlyChores")}
                locale={locale}
                members={members}
              />
            </section>

            <section>
              <h2>{translate(locale, "dashboard.recentPosts")}</h2>

              {recentPosts.length ? (
                <ul>
                  {recentPosts.map((post) => (
                    <li key={post._id.toHexString()}>
                      <strong>
                        <Link
                          href={`/notice-board?post=${post._id.toHexString()}`}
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
                <p>{translate(locale, "dashboard.noPosts")}</p>
              )}

              <p>
                <Link href="/notice-board">{translate(locale, "dashboard.viewNoticeBoard")}</Link>
              </p>
            </section>
          </>
        )}
      </main>
    </>
  );
}
