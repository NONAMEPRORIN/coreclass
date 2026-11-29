import type { Metadata } from "next";
import { connection } from "next/server";
import { RegisterForm } from "@/components/auth/register-form";
import { getRegistrationClassOptions } from "@/lib/queries/registrations";

export const metadata: Metadata = { title: "สมัครสมาชิก" };

export default async function RegisterPage() {
  await connection();
  const classes = await getRegistrationClassOptions();
  return <RegisterForm classes={classes} />;
}
