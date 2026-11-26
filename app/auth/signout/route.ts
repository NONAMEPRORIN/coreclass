import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const reason = request.nextUrl.searchParams.get("reason");
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = reason === "inactive" ? "?error=inactive" : "";
  return NextResponse.redirect(url);
}
