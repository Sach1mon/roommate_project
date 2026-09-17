"use client";

import { useState } from "react";

import { setLocaleAction } from "@/app/actions/locale.js";
import { translate } from "@/lib/i18n/translate.js";

export default function LocaleSwitcher({ locale }) {
  const [selectedLocale, setSelectedLocale] = useState(locale);

  async function handleLocaleChange(event) {
    const nextLocale = event.currentTarget.value;
    const formData = new FormData();

    formData.set("locale", nextLocale);
    setSelectedLocale(nextLocale);
    await setLocaleAction(formData);
  }

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <label htmlFor="site-locale">{translate(locale, "common.language")}</label>{" "}
      <select
        id="site-locale"
        name="locale"
        onChange={handleLocaleChange}
        value={selectedLocale}
      >
        <option value="en">{translate(locale, "common.english")}</option>
        <option value="ko">{translate(locale, "common.korean")}</option>
      </select>
    </form>
  );
}
