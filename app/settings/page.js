import { connection } from "next/server";

import { updateNotificationSettingsAction } from "@/app/actions/notifications.js";
import {
  updateEmailAction,
  updatePasswordAction,
} from "@/app/actions/settings.js";
import AppHeader from "@/components/app-header.js";
import { requireCurrentUser } from "@/lib/current-user.js";
import { getUserHouseholdCapabilities } from "@/lib/house-users.js";
import { getLocale } from "@/lib/i18n/get-locale.js";
import { translate } from "@/lib/i18n/translate.js";
import {
  getNotificationSettings,
  getVisibleNotificationSettingGroups,
} from "@/lib/utils/notification-settings.js";

import styles from "./page.module.css";

const accountMessageCodes = new Set([
  "email-invalid",
  "email-same",
  "email-error",
  "email-unavailable",
  "email-updated",
  "password-invalid",
  "password-error",
  "password-updated",
]);

export async function generateMetadata() {
  const locale = await getLocale();

  return { title: translate(locale, "metadata.settings") };
}

export default async function SettingsPage({ searchParams }) {
  await connection();

  const { user } = await requireCurrentUser();
  const locale = await getLocale();

  const query = await searchParams;
  const householdId =
    typeof query?.householdId === "string" ? query.householdId : "";
  const accountMessage =
    typeof query?.account === "string" && accountMessageCodes.has(query.account)
      ? translate(locale, `settings.${query.account}`)
      : "";
  const notificationSettings = getNotificationSettings(
    user.notificationSettings,
  );
  const capabilities = await getUserHouseholdCapabilities(
    user._id.toHexString(),
  );
  const settingGroups = getVisibleNotificationSettingGroups(capabilities);

  return (
    <>
      <AppHeader
        currentPage="settings"
        householdId={householdId}
        user={user}
      />

      <main className={styles.settingsPage} data-settings-page>
        <h1>{translate(locale, "settings.title")}</h1>

        <section aria-labelledby="account-settings-heading">
          <h2 id="account-settings-heading">{translate(locale, "settings.account")}</h2>
          {accountMessage ? <p aria-live="polite">{accountMessage}</p> : null}

          <article>
            <h3>{translate(locale, "settings.emailAddress")}</h3>
            <form action={updateEmailAction}>
              <input name="householdId" type="hidden" value={householdId} />
              <p>
                <label htmlFor="email">{translate(locale, "settings.emailAddress")}</label>
                <input
                  defaultValue={user.email}
                  id="email"
                  name="email"
                  required
                  type="email"
                />
              </p>
              {user.emailVerified ? (
                <p>
                  <small>
                    {translate(locale, "settings.emailVerifiedHelp")}
                  </small>
                </p>
              ) : null}
              <button disabled={user.emailVerified} type="submit">
                {translate(locale, "settings.updateEmail")}
              </button>
            </form>
          </article>

          <article>
            <h3>{translate(locale, "common.password")}</h3>
            <form action={updatePasswordAction}>
              <input name="householdId" type="hidden" value={householdId} />
              <p>
                <label htmlFor="current-password">{translate(locale, "settings.currentPassword")}</label>
                <input
                  autoComplete="current-password"
                  id="current-password"
                  name="currentPassword"
                  required
                  type="password"
                />
              </p>
              <p>
                <label htmlFor="new-password">{translate(locale, "settings.newPassword")}</label>
                <input
                  autoComplete="new-password"
                  id="new-password"
                  minLength={8}
                  name="newPassword"
                  required
                  type="password"
                />
              </p>
              <p>
                <label htmlFor="confirm-password">{translate(locale, "settings.confirmPassword")}</label>
                <input
                  autoComplete="new-password"
                  id="confirm-password"
                  minLength={8}
                  name="confirmPassword"
                  required
                  type="password"
                />
              </p>
              <button type="submit">{translate(locale, "settings.updatePassword")}</button>
            </form>
          </article>
        </section>

        <section aria-labelledby="notification-settings-heading">
          <h2 id="notification-settings-heading">{translate(locale, "settings.notifications")}</h2>
          {query?.notifications === "updated" ? (
            <p aria-live="polite">{translate(locale, "settings.notificationsUpdated")}</p>
          ) : null}
          <p>{translate(locale, "settings.notificationsHelp")}</p>

          <form action={updateNotificationSettingsAction}>
            <input name="householdId" type="hidden" value={householdId} />
            {settingGroups.user.length ? (
              <fieldset>
                <legend>{translate(locale, "settings.yourActivity")}</legend>
                {settingGroups.user.map((setting) => (
                  <p key={setting.key}>
                    <label>
                      <input
                        defaultChecked={notificationSettings[setting.key]}
                        name={setting.key}
                        type="checkbox"
                      />
                      {translate(locale, setting.labelKey)}
                    </label>
                    <br />
                    <small>{translate(locale, setting.descriptionKey)}</small>
                  </p>
                ))}
              </fieldset>
            ) : null}

            {settingGroups.administrator.length ? (
              <fieldset>
                <legend>{translate(locale, "settings.adminActivity")}</legend>
                {settingGroups.administrator.map((setting) => (
                  <p key={setting.key}>
                    <label>
                      <input
                        defaultChecked={notificationSettings[setting.key]}
                        name={setting.key}
                        type="checkbox"
                      />
                      {translate(locale, setting.labelKey)}
                    </label>
                    <br />
                    <small>{translate(locale, setting.descriptionKey)}</small>
                  </p>
                ))}
              </fieldset>
            ) : null}

            <fieldset>
              <legend>{translate(locale, "settings.noticeBoard")}</legend>
              {settingGroups.household.map((setting) => (
                <p key={setting.key}>
                  <label>
                    <input
                      defaultChecked={notificationSettings[setting.key]}
                      name={setting.key}
                      type="checkbox"
                    />
                    {translate(locale, setting.labelKey)}
                  </label>
                  <br />
                  <small>{translate(locale, setting.descriptionKey)}</small>
                </p>
              ))}
              <p>
                <strong>{translate(locale, "settings.mentionsOn")}</strong>
                <br />
                <small>
                  {translate(locale, "settings.mentionsHelp")}
                </small>
              </p>
            </fieldset>

            <button type="submit">{translate(locale, "settings.saveNotifications")}</button>
          </form>
        </section>
      </main>
    </>
  );
}
