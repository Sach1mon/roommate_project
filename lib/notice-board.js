import { ObjectId } from "mongodb";

import { db } from "@/lib/db.js";
import { notifyUsers } from "@/lib/notifications.js";
import { getMentionedUsers } from "@/lib/utils/mentions.js";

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
      message: `${author.name} mentioned you in "${title}".`,
      type: "mention",
      users: mentionedUsers,
    }),
    notifyUsers({
      message: `${author.name} posted: ${title}.`,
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
      message: `${author.name} mentioned you in a comment on "${post.title}".`,
      type: "mention",
      users: mentionedUsers,
    }),
    notifyUsers({
      message: `${author.name} commented on "${post.title}".`,
      settingName: "newComments",
      type: "new_comment",
      users: commentRecipients,
    }),
  ]);

  return true;
}
