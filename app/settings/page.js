import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { updateNotificationSettingsAction } from "@/app/actions/notifications.js";
import { updateEmailAction, updatePasswordAction } from "@/app/actions/settings.js";
import AppHeader from "@/components/app-header.js";
import { getNotificationSettings, getVisibleNotificationSettings } from "@/lib/notifications.js";
import { getSession } from "@/lib/auth.js";
import { db } from "@/lib/db.js";

export const metadata = {
  title: "Settings | Roommate",
};

const accountMessages = {
  "email-invalid": "Enter a valid email address.",
  "email-same": "That is already your email address.",
  "email-error": "Your email could not be changed. Verified accounts need email verification delivery to be configured.",
  "email-updated": "Your email address was updated.",
  "password-invalid": "Enter your current password and matching new passwords.",
  "password-error": "Your password could not be changed. Check your current password and try again.",
  "password-updated": "Your password was updated. Other signed-in sessions were closed.",
};

export default async function SettingsPage({ searchParams }) {
  await connection();

  const session = await getSession();

  if (!session || !ObjectId.isValid(session.user.id)) {
    redirect("/");
  }

  const user = await db.collection("user").findOne({
    _id: new ObjectId(session.user.id),
  });

  if (!user) {
    redirect("/");
  }

  const query = await searchParams;
  const accountMessage = accountMessages[query.account];
  const notificationSettings = getNotificationSettings(user.notificationSettings);
  const visibleSettings = getVisibleNotificationSettings(user.role);
  const userSettings = visibleSettings.filter((setting) =>
    ["choreDeadlines", "ratingChanges", "ratingRequestDecisions", "choreCompletionReviews"].includes(setting.key),
  );
  const adminSettings = visibleSettings.filter((setting) =>
    ["choreReassignmentReminders", "pendingRatingRequests", "pendingChoreCompletions"].includes(setting.key),
  );
  const householdSettings = visibleSettings.filter((setting) =>
    ["newPosts", "newComments"].includes(setting.key),
  );

  return (
    <>
      <AppHeader activePage="settings" user={user} />

      <main>
        <h1>Settings</h1>

        <section aria-labelledby="account-settings-heading">
          <h2 id="account-settings-heading">Account</h2>
          {accountMessage ? <p aria-live="polite">{accountMessage}</p> : null}

          <article>
            <h3>Email address</h3>
            <form action={updateEmailAction}>
              <p>
                <label htmlFor="email">Email address</label>
                <input defaultValue={session.user.email} id="email" name="email" required type="email" />
              </p>
              <button type="submit">Update email</button>
            </form>
          </article>

          <article>
            <h3>Password</h3>
            <form action={updatePasswordAction}>
              <p>
                <label htmlFor="current-password">Current password</label>
                <input autoComplete="current-password" id="current-password" name="currentPassword" required type="password" />
              </p>
              <p>
                <label htmlFor="new-password">New password</label>
                <input autoComplete="new-password" id="new-password" minLength={8} name="newPassword" required type="password" />
              </p>
              <p>
                <label htmlFor="confirm-password">Confirm new password</label>
                <input autoComplete="new-password" id="confirm-password" minLength={8} name="confirmPassword" required type="password" />
              </p>
              <button type="submit">Update password</button>
            </form>
          </article>
        </section>

        <section aria-labelledby="notification-settings-heading">
          <h2 id="notification-settings-heading">Notifications</h2>
          {query.notifications === "updated" ? (
            <p aria-live="polite">Your notification preferences were updated.</p>
          ) : null}
          <p>Choose which optional bell notifications you receive.</p>

          <form action={updateNotificationSettingsAction}>
            {userSettings.length ? (
              <fieldset>
                <legend>Your activity</legend>
                {userSettings.map((setting) => (
                  <p key={setting.key}>
                    <label>
                      <input defaultChecked={notificationSettings[setting.key]} name={setting.key} type="checkbox" />
                      {setting.label}
                    </label>
                    <br />
                    <small>{setting.description}</small>
                  </p>
                ))}
              </fieldset>
            ) : null}

            {adminSettings.length ? (
              <fieldset>
                <legend>Administrator activity</legend>
                {adminSettings.map((setting) => (
                  <p key={setting.key}>
                    <label>
                      <input defaultChecked={notificationSettings[setting.key]} name={setting.key} type="checkbox" />
                      {setting.label}
                    </label>
                    <br />
                    <small>{setting.description}</small>
                  </p>
                ))}
              </fieldset>
            ) : null}

            <fieldset>
              <legend>Notice board</legend>
              {householdSettings.map((setting) => (
                <p key={setting.key}>
                  <label>
                    <input defaultChecked={notificationSettings[setting.key]} name={setting.key} type="checkbox" />
                    {setting.label}
                  </label>
                  <br />
                  <small>{setting.description}</small>
                </p>
              ))}
              <p>
                <strong>Mentions are always on.</strong>
                <br />
                <small>You will always receive a notification when someone mentions you with @username.</small>
              </p>
            </fieldset>

            <button type="submit">Save notification preferences</button>
          </form>
        </section>
      </main>
    </>
  );
}
