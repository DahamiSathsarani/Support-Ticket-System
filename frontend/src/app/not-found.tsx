import Link from "next/link";
import { buttonClass } from "@/lib/button-class";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-sm font-semibold text-indigo-600">404</p>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-slate-600">The page may have moved, or the link is wrong.</p>
      <Link href="/dashboard" className={`${buttonClass("primary")} mt-3`}>
        Go to the dashboard
      </Link>
    </main>
  );
}
