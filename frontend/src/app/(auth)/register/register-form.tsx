"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, controlClass, ErrorNote, Field } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";

export default function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const change = (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.register(form);
      router.push("/login?registered=1");
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Create an account</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-indigo-700 hover:underline">
          Sign in
        </Link>
      </p>
      <form onSubmit={submit} method="post" className="space-y-4">
        <ErrorNote message={error} />
        <Field label="Name">
          {(props) => (
            <input
              {...props}
              name="name"
              value={form.name}
              onChange={change}
              className={controlClass}
              autoComplete="name"
              placeholder="Jane Doe"
              maxLength={100}
              required
            />
          )}
        </Field>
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
              placeholder="jane@example.com"
              required
            />
          )}
        </Field>
        <Field label="Password" hint="Use at least 8 characters.">
          {(props) => (
            <input
              {...props}
              type="password"
              name="password"
              value={form.password}
              onChange={change}
              className={controlClass}
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
            />
          )}
        </Field>
        <Button type="submit" loading={loading} className="w-full">
          Create account
        </Button>
      </form>
    </>
  );
}
