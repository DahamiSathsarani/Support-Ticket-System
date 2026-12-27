"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { IconType } from "react-icons";
import { FiCheckCircle, FiClock, FiInbox, FiTag, FiXCircle } from "react-icons/fi";
import { useAccount } from "@/components/app-shell";
import { Badge, Card, ErrorNote, Loading, PageHeader } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { buttonClass } from "@/lib/button-class";
import { formatDate } from "@/lib/format";
import type { Role, Stats, Ticket } from "@/lib/types";
import { useTitle } from "@/lib/useTitle";

const views: Record<Role, { list: "my" | "assigned" | "all"; href: string; text: string; action: string }> = {
  user: { list: "my", href: "/dashboard/my-tickets", text: "Here is how your support requests are going.", action: "My tickets" },
  agent: { list: "assigned", href: "/assigned", text: "Here are the tickets assigned to you.", action: "Assigned tickets" },
  admin: { list: "all", href: "/admin", text: "Here is an overview of every ticket.", action: "All tickets" },
};

export default function DashboardPage() {
  useTitle("Dashboard");
  const { user } = useAccount();
  const view = views[user.role];
  const [data, setData] = useState<{ stats: Stats; recent: Ticket[] } | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [stats, page] = await Promise.all([api.stats(), api.tickets(view.list, { limit: 5 })]);
      setData({ stats, recent: page.tickets });
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [view.list]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title={`Welcome back, ${user.name.split(" ")[0]}`} text={view.text}>
        <Link href={view.href} className={buttonClass()}>
          {view.action}
        </Link>
      </PageHeader>

      {error ? (
        <ErrorNote message={error} onRetry={load} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Stat label="Total" value={data.stats.total} icon={FiTag} colour="text-indigo-600" />
            <Stat label="Open" value={data.stats.open} icon={FiInbox} colour="text-blue-600" />
            <Stat label="Pending" value={data.stats.pending} icon={FiClock} colour="text-amber-600" />
            <Stat label="Resolved" value={data.stats.resolved} icon={FiCheckCircle} colour="text-emerald-600" />
            <Stat label="Rejected" value={data.stats.rejected} icon={FiXCircle} colour="text-red-600" />
          </dl>

          {user.role === "admin" && data.stats.unassigned > 0 && (
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {data.stats.unassigned} {data.stats.unassigned === 1 ? "ticket is" : "tickets are"} waiting for an agent.
            </p>
          )}

          <Card className="mt-6">
            <h2 className="border-b border-slate-200 p-4 font-semibold">Latest tickets</h2>
            {data.recent.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-600">There are no tickets yet.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {data.recent.map((ticket) => (
                  <li key={ticket.id}>
                    <Link href={`/tickets/${ticket.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{ticket.title}</span>
                        <span className="text-xs text-slate-500">{formatDate(ticket.created_at)}</span>
                      </span>
                      <Badge value={ticket.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </>
  );
}

function Stat({ label, value, icon: Icon, colour }: { label: string; value: number; icon: IconType; colour: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs first:col-span-2 lg:first:col-span-1">
      <dt className="flex items-center justify-between text-sm text-slate-600">
        {label}
        <Icon className={`size-4.5 ${colour}`} aria-hidden />
      </dt>
      <dd className="mt-2 text-3xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
