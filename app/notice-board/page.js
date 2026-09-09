import { ObjectId } from "mongodb";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import AppHeader from "@/components/app-header.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { formatDate, getMemberName } from "@/lib/utils/display.js";

export const metadata = {
  title: "Notice Board | Roommate",
};

export default async function NoticeBoardPage({ searchParams }) {
  await connection();

  const { user } = await requireCurrentUser();

  if (!user.householdId || !ObjectId.isValid(user.householdId)) {
    redirect("/dashboard");
  }

  const [household, members, posts] = await Promise.all([
    db.collection("households").findOne({
      _id: new ObjectId(user.householdId),
    }),
    db
      .collection("user")
      .find(
        { householdId: user.householdId },
        { projection: { name: 1 } },
      )
      .sort({ name: 1 })
      .toArray(),
    db
      .collection("posts")
      .find({ householdId: user.householdId })
      .sort({ createdAt: -1 })
      .toArray(),
  ]);

  if (!household) {
    redirect("/dashboard");
  }

  const query = await searchParams;
  const requestedPostId =
    typeof query?.post === "string" && ObjectId.isValid(query.post)
      ? query.post
      : "";
  const selectedPost =
    posts.find((post) => post._id.toHexString() === requestedPostId) || posts[0];
  const comments = selectedPost
    ? await db
        .collection("comments")
        .find({ postId: selectedPost._id.toHexString() })
        .sort({ createdAt: 1 })
        .toArray()
    : [];

  return (
    <>
      <AppHeader currentPage="notice-board" user={user} />

      <main>
        <h1>Notice Board</h1>
        <p>Posts shared with {household.name}.</p>

        {posts.length ? (
          <>
            <section>
              <h2>Posts</h2>
              <nav aria-label="Notice-board posts">
                <ul>
                  {posts.map((post) => {
                    const postId = post._id.toHexString();

                    return (
                      <li key={postId}>
                        <Link
                          aria-current={
                            selectedPost._id.equals(post._id) ? "page" : undefined
                          }
                          href={`/notice-board?post=${postId}`}
                        >
                          {post.title}
                        </Link>{" "}
                        <small>
                          by {getMemberName(members, post.userId)} on{" "}
                          {formatDate(post.createdAt)}
                        </small>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </section>

            <article>
              <h2>{selectedPost.title}</h2>
              <p>{selectedPost.content}</p>
              <p>
                <small>
                  Posted by {getMemberName(members, selectedPost.userId)} on{" "}
                  {formatDate(selectedPost.createdAt)}
                </small>
              </p>

              <h3>
                {comments.length} {comments.length === 1 ? "comment" : "comments"}
              </h3>

              {comments.length ? (
                <ul>
                  {comments.map((comment) => (
                    <li key={comment._id.toHexString()}>
                      <p>{comment.content}</p>
                      <small>
                        {getMemberName(members, comment.userId)} on{" "}
                        {formatDate(comment.createdAt)}
                      </small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No comments have been added.</p>
              )}
            </article>
          </>
        ) : (
          <p>No notice-board posts have been created.</p>
        )}
      </main>
    </>
  );
}
