import { ObjectId } from "mongodb";

import { db } from "@/lib/db.js";
import { notifyUsers } from "@/lib/notifications.js";
import { getMentionedUsers } from "@/lib/utils/mentions.js";

export const noticeBoardPostPageSize = 20;
export const noticeBoardCommentPageSize = 50;

async function getHouseholdMembers(householdId) {
  return db
    .collection("user")
    .find(
      { householdId },
      {
        projection: {
          email: 1,
          notificationSettings: 1,
          username: 1,
        },
      },
    )
    .toArray();
}

export async function getNoticeBoardPage({
  commentPage,
  householdId,
  postPage,
  requestedPostId,
}) {
  if (!ObjectId.isValid(householdId)) {
    return { household: null };
  }

  const requestedPostObjectId = ObjectId.isValid(requestedPostId)
    ? new ObjectId(requestedPostId)
    : null;
  const [household, members, postResults, requestedPost] = await Promise.all([
    db.collection("households").findOne(
      { _id: new ObjectId(householdId) },
      { projection: { name: 1 } },
    ),
    db
      .collection("user")
      .find(
        { householdId },
        { projection: { email: 1, name: 1, username: 1 } },
      )
      .sort({ name: 1 })
      .toArray(),
    db
      .collection("posts")
      .find(
        { householdId },
        { projection: { content: 1, createdAt: 1, title: 1, userId: 1 } },
      )
      .sort({ createdAt: -1, _id: -1 })
      .skip((postPage - 1) * noticeBoardPostPageSize)
      .limit(noticeBoardPostPageSize + 1)
      .toArray(),
    requestedPostObjectId
      ? db.collection("posts").findOne(
          { _id: requestedPostObjectId, householdId },
          {
            projection: {
              content: 1,
              createdAt: 1,
              title: 1,
              userId: 1,
            },
          },
        )
      : null,
  ]);

  if (!household) {
    return { household: null };
  }

  // Teacher: 20개 화면에 21개를 조회하는 이유는 다음 페이지 존재 여부를 알기 위해서입니다. skip·limit·slice 값을 1페이지와 2페이지로 계산하고, 요청한 글을 별도 조회하는 이유도 확인해 보기.
  const hasNextPostPage = postResults.length > noticeBoardPostPageSize;
  const posts = postResults.slice(0, noticeBoardPostPageSize);
  const selectedPost = requestedPost || posts[0] || null;

  if (!selectedPost) {
    return {
      commentCount: 0,
      comments: [],
      hasNextCommentPage: false,
      hasNextPostPage,
      household,
      members,
      posts,
      selectedPost: null,
    };
  }

  const postId = selectedPost._id.toHexString();
  const [commentResults, commentCount] = await Promise.all([
    db
      .collection("comments")
      .find(
        { postId },
        { projection: { content: 1, createdAt: 1, userId: 1 } },
      )
      .sort({ createdAt: 1, _id: 1 })
      .skip((commentPage - 1) * noticeBoardCommentPageSize)
      .limit(noticeBoardCommentPageSize + 1)
      .toArray(),
    db.collection("comments").countDocuments({ postId }),
  ]);

  return {
    commentCount,
    comments: commentResults.slice(0, noticeBoardCommentPageSize),
    hasNextCommentPage:
      commentResults.length > noticeBoardCommentPageSize,
    hasNextPostPage,
    household,
    members,
    posts,
    selectedPost,
  };
}

export async function createNoticeBoardPost({
  author,
  content,
  householdId,
  title,
}) {
  const authorId = author._id.toHexString();
  const householdMembers = await getHouseholdMembers(householdId);
  const result = await db.collection("posts").insertOne({
    householdId,
    title,
    content,
    userId: authorId,
    createdAt: new Date(),
  });
  const mentionedUsers = getMentionedUsers(
    `${title}\n${content}`,
    householdMembers,
    authorId,
  );
  const mentionedUserIds = new Set(
    mentionedUsers.map((user) => user._id.toHexString()),
  );
  const newPostRecipients = householdMembers.filter((member) => {
    const memberId = member._id.toHexString();

    return memberId !== authorId && !mentionedUserIds.has(memberId);
  });

  await Promise.all([
    notifyUsers({
      messageKey: "notifications.mentionPost",
      messageParams: { name: author.name, title },
      type: "mention",
      users: mentionedUsers,
    }),
    notifyUsers({
      messageKey: "notifications.newPost",
      messageParams: { name: author.name, title },
      settingName: "newPosts",
      type: "new_post",
      users: newPostRecipients,
    }),
  ]);

  return result.insertedId.toHexString();
}

export async function createNoticeBoardComment({
  author,
  content,
  householdId,
  postId,
}) {
  const [post, householdMembers] = await Promise.all([
    db.collection("posts").findOne(
      {
        _id: new ObjectId(postId),
        householdId,
      },
      { projection: { title: 1, userId: 1 } },
    ),
    getHouseholdMembers(householdId),
  ]);

  if (!post) {
    return false;
  }

  const authorId = author._id.toHexString();

  await db.collection("comments").insertOne({
    postId,
    userId: authorId,
    content,
    createdAt: new Date(),
  });

  const mentionedUsers = getMentionedUsers(
    content,
    householdMembers,
    authorId,
  );
  const mentionedUserIds = new Set(
    mentionedUsers.map((user) => user._id.toHexString()),
  );
  const postAuthor = householdMembers.find(
    (member) => member._id.toHexString() === post.userId,
  );
  const commentRecipients =
    postAuthor &&
    post.userId !== authorId &&
    !mentionedUserIds.has(post.userId)
      ? [postAuthor]
      : [];

  await Promise.all([
    notifyUsers({
      messageKey: "notifications.mentionComment",
      messageParams: { name: author.name, title: post.title },
      type: "mention",
      users: mentionedUsers,
    }),
    notifyUsers({
      messageKey: "notifications.newComment",
      messageParams: { name: author.name, title: post.title },
      settingName: "newComments",
      type: "new_comment",
      users: commentRecipients,
    }),
  ]);

  return true;
}
