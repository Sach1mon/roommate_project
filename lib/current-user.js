import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth.js";
import { db } from "@/lib/db.js";

export async function requireCurrentUser() {
  const session = await getSession();

  if (!session || !ObjectId.isValid(session.user.id)) {
    redirect("/");
  }

  const userObjectId = new ObjectId(session.user.id);
  const user = await db.collection("user").findOne({ _id: userObjectId });

  if (!user) {
    redirect("/");
  }

  return {
    session,
    user,
    userObjectId,
  };
}
