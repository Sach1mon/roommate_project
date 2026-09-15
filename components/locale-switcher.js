import { setLocaleAction } from "@/app/actions/locale.js";
import { translate } from "@/lib/i18n/translate.js";

export default function LocaleSwitcher({ locale }) {
  return (
    <form action={setLocaleAction}>
      <label htmlFor="site-locale">{translate(locale, "common.language")}</label>{" "}
      <select defaultValue={locale} id="site-locale" name="locale">
        <option value="en">{translate(locale, "common.english")}</option>
        <option value="ko">{translate(locale, "common.korean")}</option>
      </select>{" "}
      <button type="submit">{translate(locale, "common.changeLanguage")}</button>
    </form>
  );
}
