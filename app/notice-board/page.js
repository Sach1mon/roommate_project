import { ObjectId } from "mongodb";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import {
  addCommentAction,
  createPostAction,
} from "@/app/actions/notice-board.js";
import AppHeader from "@/components/app-header.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { db } from "@/lib/db.js";
import { formatDate, getMemberName } from "@/lib/utils/display.js";
import { getMentionHandle } from "@/lib/utils/mentions.js";

export const metadata = {
  title: "Notice Board | Roommate",
};

const noticeMessages = {
  "comment-created": "Comment added.",
  "comment-invalid": "Enter a comment of no more than 1,000 characters.",
  "post-content-invalid":
    "Enter post content of no more than 2,000 characters.",
  "post-created": "Post published.",
  "post-not-found": "That post could not be found.",
  "post-title-invalid": "Enter a title of no more than 100 characters.",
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
        { projection: { email: 1, name: 1, username: 1 } },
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
  const noticeMessage =
    typeof query?.notice === "string" ? noticeMessages[query.notice] : "";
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
  const mentionHandles = members
    .map(getMentionHandle)
    .filter(Boolean)
    .map((handle) => `@${handle}`);

  return (
    <>
      <AppHeader currentPage="notice-board" user={user} />

      <main>
        <h1>Notice Board</h1>
        <p>Posts shared with {household.name}.</p>

        {noticeMessage ? <p role="status">{noticeMessage}</p> : null}

        <section aria-labelledby="create-post-heading" id="create-post">
          <h2 id="create-post-heading">Create a post</h2>
          <form action={createPostAction}>
            <p>
              <label htmlFor="post-title">Title</label>
              <input
                id="post-title"
                maxLength={100}
                name="title"
                required
                type="text"
              />
            </p>

            <p>
              <label htmlFor="post-content">Message</label>
              <textarea
                id="post-content"
                maxLength={2000}
                name="content"
                required
                rows={5}
              />
            </p>

            <p>
              <small>
                Tag household members with their handle
                {mentionHandles.length ? `: ${mentionHandles.join(", ")}` : "."}
              </small>
            </p>

            <button type="submit">Publish post</button>
          </form>
        </section>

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

            <article id="selected-post">
              <h2>{selectedPost.title}</h2>
              <p>{selectedPost.content}</p>
              <p>
                <small>
                  Posted by {getMemberName(members, selectedPost.userId)} on{" "}
                  {formatDate(selectedPost.createdAt)}
                </small>
              </p>

              <h3 id="comments">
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

              <section aria-labelledby="add-comment-heading" id="add-comment">
                <h3 id="add-comment-heading">Add a comment</h3>
                <form action={addCommentAction}>
                  <input
                    name="postId"
                    type="hidden"
                    value={selectedPost._id.toHexString()}
                  />
                  <p>
                    <label htmlFor="comment-content">Comment</label>
                    <textarea
                      id="comment-content"
                      maxLength={1000}
                      name="content"
                      required
                      rows={4}
                    />
                  </p>
                  <p>
                    <small>Mentions such as @username are always delivered.</small>
                  </p>
                  <button type="submit">Add comment</button>
                </form>
              </section>
            </article>
          </>
        ) : (
          <p>No notice-board posts have been created.</p>
        )}
      </main>
    </>
  );
}
