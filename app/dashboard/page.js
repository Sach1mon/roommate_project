import { ObjectId } from "mongodb";
import Link from "next/link";
import { connection } from "next/server";

import { updateHouseholdRulesAction } from "@/app/actions/household-rules.js";
import AppHeader from "@/components/app-header.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import {
  formatDate,
  getChoreStatusLabel,
  getMemberName,
} from "@/lib/utils/display.js";

import HouseholdSetup from "./household-setup.js";

export const metadata = {
  title: "Dashboard | Roommate",
};

const houseRulesMessages = {
  error: "The house rules could not be updated. Try again.",
  invalid: "Enter valid house rules.",
  "too-long": "House rules must be 2,000 characters or fewer.",
  unchanged: "The house rules are already up to date.",
  updated: "House rules updated.",
};

function ChoreList({ chores, emptyMessage, members }) {
  if (!chores.length) {
    return <p>{emptyMessage}</p>;
  }

  return (
    <ul>
      {chores.map((chore) => (
        <li key={chore._id.toHexString()}>
          <strong>{chore.description}</strong>
          <br />
          Assigned to {getMemberName(members, chore.user, "Unassigned")}
          {" — "}
          {getChoreStatusLabel(chore.status)}
          {" — Due "}
          {formatDate(chore.deadline)}
        </li>
      ))}
    </ul>
  );
}

export default async function DashboardPage({ searchParams }) {
  await connection();

  const { session, user } = await requireCurrentUser();
  const query = await searchParams;
  const houseRulesResult =
    typeof query?.rules === "string" ? query.rules : "";
  const houseRulesMessage = houseRulesMessages[houseRulesResult] || "";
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
          // Teacher: 최근 글 5개를 먼저 고른 뒤 댓글을 $lookup으로 연결하고 $size로 개수를 셉니다. 글 2개·댓글 3개 예제로 중간 문서를 적고, AI에게 find와 댓글 count 조회로 푼 대안의 조회 횟수를 비교하게 해 보기.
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
        <h1>Welcome, {session.user.name}</h1>
        <p>You are signed in as {session.user.email}.</p>

        {!user.householdId ? (
          <HouseholdSetup />
        ) : !household ? (
          <section>
            <h2>Your household</h2>
            <p>The connected household could not be found.</p>
          </section>
        ) : (
          <>
            <section>
              <h2>{household.name}</h2>
              <dl>
                <dt>Household ID</dt>
                <dd>{household._id.toHexString()}</dd>

                <dt>Your role</dt>
                <dd>{user.role === "admin" ? "Admin" : "Member"}</dd>

                <dt>Participating members</dt>
                <dd>{participatingMemberCount}</dd>
              </dl>

              <h3 id="house-rules">House rules</h3>
              <p>{household.rules || "No house rules have been added yet."}</p>
              {houseRulesMessage ? (
                <p aria-live="polite">{houseRulesMessage}</p>
              ) : null}

              {user.role === "admin" ? (
                <details open={houseRulesUpdateFailed}>
                  <summary>Edit house rules</summary>
                  <form action={updateHouseholdRulesAction}>
                    <p>
                      <label htmlFor="household-rules">House rules</label>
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
                        Enter up to 2,000 characters, or leave this empty to
                        remove the current rules.
                      </small>
                    </p>
                    <button type="submit">Save house rules</button>
                  </form>
                </details>
              ) : null}
            </section>

            <section>
              <h2>Household members</h2>
              <ul>
                {members.map((member) => (
                  <li key={member._id.toHexString()}>
                    <strong>{member.name}</strong>
                    {" — "}
                    {member.role === "admin" ? "Admin" : "Member"}
                    {member.participatesAsMember === false ? (
                      " — Does not participate in chores or ratings"
                    ) : (
                      <>
                        {" — Rating "}
                        {typeof member.rating === "number" ? member.rating : 50}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2>Weekly chores</h2>
              <ChoreList
                chores={weeklyChores}
                emptyMessage="No weekly chores have been assigned."
                members={members}
              />
            </section>

            <section>
              <h2>Monthly chores</h2>
              <ChoreList
                chores={monthlyChores}
                emptyMessage="No monthly chores have been assigned."
                members={members}
              />
            </section>

            <section>
              <h2>Recent notice-board posts</h2>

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
                        Posted by {getMemberName(members, post.userId)} on{" "}
                        {formatDate(post.createdAt)}
                        {" — "}
                        {post.commentCount}{" "}
                        {post.commentCount === 1 ? "comment" : "comments"}
                      </small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No notice-board posts have been created.</p>
              )}

              <p>
                <Link href="/notice-board">View the full Notice Board</Link>
              </p>
            </section>
          </>
        )}
      </main>
    </>
  );
}
