"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, controlClass, ErrorNote, Field } from "@/components/ui";
import { api, errorMessage, session } from "@/lib/api";

export default function LoginForm({ notice }: { notice: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const change = (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { token } = await api.login(form);
      session.set(token);
      router.replace("/dashboard");
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">
        New here?{" "}
        <Link href="/register" className="font-medium text-indigo-700 hover:underline">
          Create an account
        </Link>
      </p>
      {/* post keeps the password out of the address bar if the page has not finished loading */}
      <form onSubmit={submit} method="post" className="space-y-4">
        {error ? (
          <ErrorNote message={error} />
        ) : (
          notice && <p className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-sm text-indigo-900">{notice}</p>
        )}
        <Field label="Email">
          {(props) => (
            <input
              {...props}
              type="email"
              name="email"
              value={form.email}
              onChange={change}
              className={controlClass}
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          )}
        </Field>
        <Field label="Password">
          {(props) => (
            <input
              {...props}
              type="password"
              name="password"
              value={form.password}
              onChange={change}
              className={controlClass}
              autoComplete="current-password"
              required
            />
          )}
        </Field>
        <Button type="submit" loading={loading} className="w-full">
          Sign in
        </Button>
      </form>
    </>
  );
}
