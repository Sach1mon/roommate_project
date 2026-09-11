import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import {
  addCommentAction,
  createPostAction,
} from "@/app/actions/notice-board.js";
import AppHeader from "@/components/app-header.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { getNoticeBoardPage } from "@/lib/notice-board.js";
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

function readPageNumber(value) {
  const pageNumber = typeof value === "string" ? Number(value) : Number.NaN;

  return Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;
}

export default async function NoticeBoardPage({ searchParams }) {
  await connection();

  const { user } = await requireCurrentUser();

  if (!user.householdId) {
    redirect("/dashboard");
  }

  const query = await searchParams;
  const postPage = readPageNumber(query?.page);
  const commentPage = readPageNumber(query?.commentsPage);
  const requestedPostId =
    typeof query?.post === "string" ? query.post : "";
  const {
    commentCount = 0,
    comments = [],
    hasNextCommentPage = false,
    hasNextPostPage = false,
    household,
    members = [],
    posts = [],
    selectedPost,
  } = await getNoticeBoardPage({
    commentPage,
    householdId: user.householdId,
    postPage,
    requestedPostId,
  });

  if (!household) {
    redirect("/dashboard");
  }

  const noticeMessage =
    typeof query?.notice === "string" ? noticeMessages[query.notice] : "";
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

        {selectedPost ? (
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
                          href={`/notice-board?post=${postId}&page=${postPage}`}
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

              {postPage > 1 || hasNextPostPage ? (
                <nav aria-label="Notice-board page navigation">
                  {postPage > 1 ? (
                    <Link href={`/notice-board?page=${postPage - 1}`}>
                      Previous posts
                    </Link>
                  ) : null}
                  {postPage > 1 && hasNextPostPage ? " | " : null}
                  {hasNextPostPage ? (
                    <Link href={`/notice-board?page=${postPage + 1}`}>
                      Next posts
                    </Link>
                  ) : null}
                </nav>
              ) : null}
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
                {commentCount} {commentCount === 1 ? "comment" : "comments"}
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
                <p>
                  {commentCount
                    ? "No comments are available on this page."
                    : "No comments have been added."}
                </p>
              )}

              {commentPage > 1 || hasNextCommentPage ? (
                <nav aria-label="Comment page navigation">
                  {commentPage > 1 ? (
                    <Link
                      href={`/notice-board?post=${selectedPost._id.toHexString()}&page=${postPage}&commentsPage=${commentPage - 1}#comments`}
                    >
                      Previous comments
                    </Link>
                  ) : null}
                  {commentPage > 1 && hasNextCommentPage ? " | " : null}
                  {hasNextCommentPage ? (
                    <Link
                      href={`/notice-board?post=${selectedPost._id.toHexString()}&page=${postPage}&commentsPage=${commentPage + 1}#comments`}
                    >
                      Next comments
                    </Link>
                  ) : null}
                </nav>
              ) : null}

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
        ) : postPage > 1 ? (
          <p>
            No posts are available on this page.{" "}
            <Link href={`/notice-board?page=${postPage - 1}`}>
              View the previous page
            </Link>
            .
          </p>
        ) : (
          <p>No notice-board posts have been created.</p>
        )}
      </main>
    </>
  );
}
