import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function RootPage() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  redirect(user.status === "active" ? "/dashboard" : "/pending");
}
