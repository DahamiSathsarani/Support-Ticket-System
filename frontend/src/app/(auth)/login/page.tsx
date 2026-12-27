import type { Metadata } from "next";
import LoginForm from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string; registered?: string }>;
}) {
  const { expired, registered } = await searchParams;
  const notice = expired
    ? "Your session has ended. Please sign in again."
    : registered
      ? "Your account is ready. Sign in to continue."
      : "";
  return <LoginForm notice={notice} />;
}
