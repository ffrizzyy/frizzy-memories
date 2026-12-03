import { cookies, headers } from "next/headers";
import { getDict, LANG_COOKIE, resolveLang, type Dict, type Lang } from "./index";

export async function getLang(): Promise<Lang> {
  const cookieStore = await cookies();
  const headerStore = await headers();
  return resolveLang(
    cookieStore.get(LANG_COOKIE)?.value,
    headerStore.get("accept-language"),
  );
}

export async function getLangDict(): Promise<{ lang: Lang; dict: Dict }> {
  const lang = await getLang();
  return { lang, dict: getDict(lang) };
}
