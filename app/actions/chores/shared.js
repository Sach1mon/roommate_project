import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const choreTypes = ["weekly", "monthly"];

export function isChoreType(value) {
  return choreTypes.includes(value);
}

export function readFormValue(formData, fieldName) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value.trim() : "";
}

export function redirectToChoreManagement(message) {
  redirect(
    `/my-page?choreMessage=${encodeURIComponent(message)}#chore-management`,
  );
}

export function refreshChorePages() {
  revalidatePath("/dashboard");
  revalidatePath("/my-page");
}
