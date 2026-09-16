import { ObjectId } from "mongodb";

export function getCanonicalObjectIdString(value) {
  if (typeof value !== "string" || !ObjectId.isValid(value)) {
    return "";
  }

  return new ObjectId(value).toHexString();
}
