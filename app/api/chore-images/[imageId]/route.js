import { ObjectId } from "mongodb";

import { getSession } from "@/lib/auth.js";
import { db } from "@/lib/db.js";
import { getHouseUser } from "@/lib/house-users.js";

function notFoundResponse() {
  return new Response("Image not found.", { status: 404 });
}

// Teacher: 이 Route Handler는 같은 household인지 확인한 뒤 이미지 바이트를 돌려줍니다. AGENTS.md의 실제 필요 시 API 허용 사례로 설명하고, 공개 public URL로 바꿨을 때 접근 검사 위치가 어떻게 달라지는지 비교해 보기.
export async function GET(request, { params }) {
  const session = await getSession();
  const { imageId } = await params;

  if (!session || !ObjectId.isValid(session.user.id)) {
    return new Response("Authentication required.", { status: 401 });
  }

  if (!ObjectId.isValid(imageId)) {
    return notFoundResponse();
  }

  const imageObjectId = new ObjectId(imageId);
  const imageReference = await db.collection("chore_images").findOne(
    { _id: imageObjectId },
    { projection: { householdId: 1 } },
  );

  if (!imageReference) {
    return notFoundResponse();
  }

  const houseUser = await getHouseUser({
    householdId: imageReference.householdId,
    userId: session.user.id,
  });

  if (!houseUser) {
    return notFoundResponse();
  }

  const image = await db.collection("chore_images").findOne({
    _id: imageObjectId,
    householdId: imageReference.householdId,
  });

  if (!image || typeof image.data?.value !== "function") {
    return notFoundResponse();
  }

  return new Response(image.data.value(), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Length": String(image.size),
      "Content-Type": image.contentType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
