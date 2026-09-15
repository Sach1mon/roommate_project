import "simpledotcss/simple.css";

import { getLocale } from "@/lib/i18n/get-locale.js";
import { translate } from "@/lib/i18n/translate.js";

export async function generateMetadata() {
  const locale = await getLocale();

  return {
    title: translate(locale, "common.roommate"),
    description: translate(locale, "metadata.description"),
  };
}

export default async function RootLayout({ children }) {
  const locale = await getLocale();

  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
