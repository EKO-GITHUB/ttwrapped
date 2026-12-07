import { NextRequest, NextResponse } from "next/server";
import { localize_path } from "@/i18n/languages";
import { find_start_language } from "@/i18n/start_language";

export const config = { matcher: "/" };

/** Opens the site in the visitor's language. Only here: any other address already says which language it is in. */
export function proxy(request: NextRequest) {
  const language = find_start_language(request.headers);
  if (language === "en") return NextResponse.next();

  const address = request.nextUrl.clone();
  address.pathname = localize_path(language, "/");
  return NextResponse.redirect(address, { status: 307, headers: { "Cache-Control": "no-store" } });
}
