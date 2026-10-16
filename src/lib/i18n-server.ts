import { cookies } from "next/headers";
import { LOCALE_COOKIE, makeT, parseLocale, type Locale } from "./i18n";

export async function getLocale(): Promise<Locale> {
  return parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}

export async function getT() {
  const locale = await getLocale();
  return { locale, t: makeT(locale) };
}
