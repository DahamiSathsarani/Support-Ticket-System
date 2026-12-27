"use client";
import { useState } from "react";
import { useAccount } from "@/components/app-shell";
import { useToast } from "@/components/toast";
import { Button, Card, controlClass, ErrorNote, Field, PageHeader } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useTitle } from "@/lib/useTitle";

export default function ProfilePage() {
  useTitle("Profile");
  return (
    <>
      <PageHeader title="Profile" text="Update your name and password." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <DetailsForm />
        <PasswordForm />
      </div>
    </>
  );
}

/** Runs a save, and keeps the button state and error message in step with it. */
function useSave() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const save = async (action: () => Promise<void>) => {
    setSaving(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return { saving, error, setError, save };
}

function DetailsForm() {
  const { user, setUser } = useAccount();
  const toast = useToast();
  const { saving, error, save } = useSave();
  const [name, setName] = useState(user.name);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    save(async () => {
      const updated = await api.updateProfile(name);
      setUser(updated);
      setName(updated.name);
      toast("Profile updated");
    });
  };

  return (
    <Card className="p-6">
      <h2 className="mb-5 font-semibold">Your details</h2>
      <form onSubmit={submit} className="space-y-4">
        <ErrorNote message={error} />
        <Field label="Name">
          {(props) => (
            <input
              {...props}
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={controlClass}
              autoComplete="name"
              maxLength={100}
              required
            />
          )}
        </Field>
        <Field label="Email" hint="You sign in with this address. It cannot be changed here.">
          {(props) => <input {...props} type="email" value={user.email} className={controlClass} disabled />}
        </Field>
        <Button type="submit" loading={saving}>
          Save details
        </Button>
      </form>
    </Card>
  );
}

const emptyPasswords = { current: "", next: "", repeat: "" };

function PasswordForm() {
  const toast = useToast();
  const { saving, error, setError, save } = useSave();
  const [form, setForm] = useState(emptyPasswords);

  const change = (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [event.target.name]: event.target.value });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (form.next !== form.repeat) {
      setError("The new passwords do not match");
      return;
    }
    save(async () => {
      await api.updatePassword(form.current, form.next);
      setForm(emptyPasswords);
      toast("Password changed");
    });
  };

  return (
    <Card className="p-6">
      <h2 className="mb-5 font-semibold">Password</h2>
      <form onSubmit={submit} className="space-y-4">
        <ErrorNote message={error} />
        <Field label="Current password">
          {(props) => (
            <input
              {...props}
              type="password"
              name="current"
              value={form.current}
              onChange={change}
              className={controlClass}
              autoComplete="current-password"
              required
            />
          )}
        </Field>
        <Field label="New password" hint="Use at least 8 characters.">
          {(props) => (
            <input
              {...props}
              type="password"
              name="next"
              value={form.next}
              onChange={change}
              className={controlClass}
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
            />
          )}
        </Field>
        <Field label="Repeat new password">
          {(props) => (
            <input
              {...props}
              type="password"
              name="repeat"
              value={form.repeat}
              onChange={change}
              className={controlClass}
              autoComplete="new-password"
              required
            />
          )}
        </Field>
        <Button type="submit" loading={saving}>
          Change password
        </Button>
      </form>
    </Card>
  );
}
