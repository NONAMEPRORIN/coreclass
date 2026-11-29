import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const supabase = await createClient();
  const { data: resource } = await supabase
    .from("resources")
    .select("id, external_url, file_path")
    .eq("id", id)
    .maybeSingle();

  if (!resource) return new NextResponse("Not found", { status: 404 });

  if (resource.external_url) {
    const url = new URL(resource.external_url);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return new NextResponse("Invalid link", { status: 400 });
    }
    return NextResponse.redirect(url);
  }

  if (!resource.file_path) return new NextResponse("Not found", { status: 404 });

  const { data: signed, error } = await supabase.storage
    .from("class-resources")
    .createSignedUrl(resource.file_path, 60);

  if (error || !signed?.signedUrl) return new NextResponse("Forbidden", { status: 403 });
  return NextResponse.redirect(signed.signedUrl);
}
