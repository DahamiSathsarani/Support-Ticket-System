"use client";
import { useCallback, useEffect, useState } from "react";
import { Avatar, useAccount } from "@/components/app-shell";
import { useToast } from "@/components/toast";
import { Badge, Card, controlClass, ErrorNote, Loading, PageHeader } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { capitalise } from "@/lib/format";
import { roles, type Role, type User } from "@/lib/types";
import { useTitle } from "@/lib/useTitle";

export default function PeoplePage() {
  useTitle("People");
  const { user: me } = useAccount();
  const toast = useToast();
  const [people, setPeople] = useState<User[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<number | null>(null);

  const load = useCallback(() => {
    setError("");
    api.users().then(setPeople, (err) => setError(errorMessage(err)));
  }, []);

  useEffect(load, [load]);

  const changeRole = async (person: User, role: Role) => {
    setSaving(person.id);
    try {
      const updated = await api.updateRole(person.id, role);
      setPeople((current) => current?.map((item) => (item.id === updated.id ? updated : item)) ?? null);
      toast(`${person.name} is now ${role === "user" ? "a" : "an"} ${role}`);
    } catch (err) {
      toast(errorMessage(err), true);
    } finally {
      setSaving(null);
    }
  };

  return (
    <>
      <PageHeader title="People" text="Agents work on tickets. Admins assign them and manage people." />
      {error ? (
        <ErrorNote message={error} onRetry={load} />
      ) : !people ? (
        <Loading />
      ) : (
        <Card>
          <ul className="divide-y divide-slate-200">
            {people.map((person) => (
              <li key={person.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                <Avatar name={person.name} />
                <div className="min-w-0 grow basis-40">
                  <p className="truncate text-sm font-medium">
                    {person.name}
                    {person.id === me.id && <span className="font-normal text-slate-500"> (you)</span>}
                  </p>
                  <p className="truncate text-sm text-slate-500">{person.email}</p>
                </div>
                {person.id === me.id ? (
                  <Badge value={person.role} />
                ) : (
                  <select
                    aria-label={`Role for ${person.name}`}
                    value={person.role}
                    disabled={saving === person.id}
                    onChange={(event) => changeRole(person, event.target.value as Role)}
                    className={`${controlClass} max-w-32`}
                  >
                    {roles.map((role) => (
                      <option key={role} value={role}>
                        {capitalise(role)}
                      </option>
                    ))}
                  </select>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
