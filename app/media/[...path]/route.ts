import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

/**
 * Serves private campus-media objects through a short-lived signed URL.
 * Storage RLS still decides whether the signed-in user may read the object.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { path } = await params;
  const objectPath = path.join("/");
  if (!objectPath || objectPath.includes("..")) return new NextResponse("Invalid path", { status: 400 });

  const supabase = await createClient();
  const { data: signed, error } = await supabase.storage
    .from("campus-media")
    .createSignedUrl(objectPath, 120);

  if (error || !signed?.signedUrl) return new NextResponse("Forbidden", { status: 403 });
  return NextResponse.redirect(signed.signedUrl);
}