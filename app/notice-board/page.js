import Link from "next/link";
import { connection } from "next/server";

import {
  addCommentAction,
  createPostAction,
} from "@/app/actions/notice-board.js";
import AppHeader from "@/components/app-header.js";
import { requireHouseholdMember } from "@/lib/current-user.js";
import { getNoticeBoardPage } from "@/lib/notice-board.js";
import { getLocale } from "@/lib/i18n/get-locale.js";
import { translate } from "@/lib/i18n/translate.js";
import { formatDate, getMemberName } from "@/lib/utils/display.js";
import { getMentionHandle } from "@/lib/utils/mentions.js";

import MentionTextarea from "./mention-textarea.js";
import styles from "./page.module.css";

const noticeMessageCodes = new Set([
  "comment-created",
  "comment-invalid",
  "post-content-invalid",
  "post-created",
  "post-not-found",
  "post-title-invalid",
]);

export async function generateMetadata() {
  const locale = await getLocale();

  return { title: translate(locale, "metadata.noticeBoard") };
}

function readPageNumber(value) {
  const pageNumber = typeof value === "string" ? Number(value) : Number.NaN;

  return Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;
}

export default async function NoticeBoardPage({ searchParams }) {
  await connection();

  const query = await searchParams;
  const householdId =
    typeof query?.householdId === "string" ? query.householdId : "";
  const { user } = await requireHouseholdMember(householdId);
  const locale = await getLocale();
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
    householdId,
    postPage,
    requestedPostId,
  });

  const noticeMessage =
    typeof query?.notice === "string" && noticeMessageCodes.has(query.notice)
      ? translate(locale, `notice.${query.notice}`)
      : "";
  const mentionMembers = members
    .map((member) => ({
      name: member.name,
      username: getMentionHandle(member),
    }))
    .filter((member) => member.username)
    .sort((firstMember, secondMember) =>
      firstMember.username.localeCompare(secondMember.username),
    );

  return (
    <>
      <AppHeader
        currentPage="notice-board"
        householdId={householdId}
        user={user}
      />

      <main className={styles.noticeBoardPage} data-notice-board>
        <h1>{translate(locale, "notice.title")}</h1>
        <p>{translate(locale, "notice.sharedWith", { household: household.name })}</p>

        {noticeMessage ? <p role="status">{noticeMessage}</p> : null}

        <section aria-labelledby="create-post-heading" id="create-post">
          <h2 id="create-post-heading">{translate(locale, "notice.create")}</h2>
          <form action={createPostAction}>
            <input name="householdId" type="hidden" value={householdId} />
            <p>
              <label htmlFor="post-title">{translate(locale, "notice.postTitle")}</label>
              <input
                id="post-title"
                maxLength={100}
                name="title"
                required
                type="text"
              />
            </p>

            <div>
              <label htmlFor="post-content">{translate(locale, "notice.message")}</label>
              <MentionTextarea
                id="post-content"
                maxLength={2000}
                members={mentionMembers}
                name="content"
                required
                rows={5}
                suggestionsLabel={translate(
                  locale,
                  "notice.mentionSuggestions",
                )}
              />
            </div>

            <p>
              <small>
                {translate(locale, "notice.mentionSuggestionHelp")}
              </small>
            </p>

            <button type="submit">{translate(locale, "notice.publish")}</button>
          </form>
        </section>

        {selectedPost ? (
          <>
            <section>
              <h2>{translate(locale, "notice.posts")}</h2>
              <nav aria-label={translate(locale, "notice.posts")}>
                <ul>
                  {posts.map((post) => {
                    const postId = post._id.toHexString();

                    return (
                      <li key={postId}>
                        <Link
                          aria-current={
                            selectedPost._id.equals(post._id) ? "page" : undefined
                          }
                          href={`/notice-board?householdId=${householdId}&post=${postId}&page=${postPage}`}
                        >
                          {post.title}
                        </Link>{" "}
                        <small>
                          {translate(locale, "notice.byOn", {
                            name: getMemberName(members, post.userId, translate(locale, "common.unknownMember")),
                            date: formatDate(post.createdAt, locale),
                          })}
                        </small>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {postPage > 1 || hasNextPostPage ? (
                <nav aria-label={translate(locale, "notice.pageNavigation")}>
                  {postPage > 1 ? (
                    <Link href={`/notice-board?householdId=${householdId}&page=${postPage - 1}`}>
                      {translate(locale, "notice.previousPosts")}
                    </Link>
                  ) : null}
                  {postPage > 1 && hasNextPostPage ? " | " : null}
                  {hasNextPostPage ? (
                    <Link href={`/notice-board?householdId=${householdId}&page=${postPage + 1}`}>
                      {translate(locale, "notice.nextPosts")}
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
                  {translate(locale, "notice.postedBy", {
                    name: getMemberName(members, selectedPost.userId, translate(locale, "common.unknownMember")),
                    date: formatDate(selectedPost.createdAt, locale),
                  })}
                </small>
              </p>

              <h3 id="comments">
                {translate(
                  locale,
                  commentCount === 1
                    ? "notice.commentCount"
                    : "notice.commentsCount",
                  { count: commentCount },
                )}
              </h3>

              {comments.length ? (
                <ul>
                  {comments.map((comment) => (
                    <li key={comment._id.toHexString()}>
                      <p>{comment.content}</p>
                      <small>
                        {translate(locale, "notice.byOn", {
                          name: getMemberName(members, comment.userId, translate(locale, "common.unknownMember")),
                          date: formatDate(comment.createdAt, locale),
                        })}
                      </small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  {commentCount
                    ? translate(locale, "notice.noCommentsPage")
                    : translate(locale, "notice.noComments")}
                </p>
              )}

              {commentPage > 1 || hasNextCommentPage ? (
                <nav aria-label={translate(locale, "notice.commentNavigation")}>
                  {commentPage > 1 ? (
                    <Link
                      href={`/notice-board?householdId=${householdId}&post=${selectedPost._id.toHexString()}&page=${postPage}&commentsPage=${commentPage - 1}#comments`}
                    >
                      {translate(locale, "notice.previousComments")}
                    </Link>
                  ) : null}
                  {commentPage > 1 && hasNextCommentPage ? " | " : null}
                  {hasNextCommentPage ? (
                    <Link
                      href={`/notice-board?householdId=${householdId}&post=${selectedPost._id.toHexString()}&page=${postPage}&commentsPage=${commentPage + 1}#comments`}
                    >
                      {translate(locale, "notice.nextComments")}
                    </Link>
                  ) : null}
                </nav>
              ) : null}

              <section aria-labelledby="add-comment-heading" id="add-comment">
                <h3 id="add-comment-heading">{translate(locale, "notice.addComment")}</h3>
                <form action={addCommentAction}>
                  <input name="householdId" type="hidden" value={householdId} />
                  <input
                    name="postId"
                    type="hidden"
                    value={selectedPost._id.toHexString()}
                  />
                  <div>
                    <label htmlFor="comment-content">{translate(locale, "notice.commentLabel")}</label>
                    <MentionTextarea
                      id="comment-content"
                      maxLength={1000}
                      members={mentionMembers}
                      name="content"
                      required
                      rows={4}
                      suggestionsLabel={translate(
                        locale,
                        "notice.mentionSuggestions",
                      )}
                    />
                  </div>
                  <p>
                    <small>
                      {translate(locale, "notice.mentionSuggestionHelp")} {" "}
                      {translate(locale, "notice.mentionsAlways")}
                    </small>
                  </p>
                  <button type="submit">{translate(locale, "notice.addComment")}</button>
                </form>
              </section>
            </article>
          </>
        ) : postPage > 1 ? (
          <p>
            {translate(locale, "notice.noPostsPage")}{" "}
            <Link href={`/notice-board?householdId=${householdId}&page=${postPage - 1}`}>
              {translate(locale, "notice.previousPage")}
            </Link>
            .
          </p>
        ) : (
          <p>{translate(locale, "dashboard.noPosts")}</p>
        )}
      </main>
    </>
  );
}
