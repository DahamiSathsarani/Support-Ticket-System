"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiInbox, FiSearch } from "react-icons/fi";
import { api, errorMessage } from "@/lib/api";
import { capitalise, formatDate } from "@/lib/format";
import { priorities, statuses, type TicketPage } from "@/lib/types";
import { Badge, Button, Card, controlClass, ErrorNote, Loading } from "./ui";

const noFilters = { q: "", status: "", priority: "", assignment: "" };

/** One searchable, filterable list used for a person's own, assigned and all tickets. */
export default function TicketList({ list, empty }: { list: "my" | "assigned" | "all"; empty: React.ReactNode }) {
  const [filters, setFilters] = useState(noFilters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TicketPage | null>(null);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    const { assignment, ...rest } = filters;
    const params = Object.fromEntries(Object.entries(rest).filter(([, value]) => value));
    if (assignment) params.unassigned = "true";
    try {
      const result = await api.tickets(list, { ...params, page });
      if (request !== latest.current) return; // a newer search has started
      setError("");
      setData(result);
    } catch (err) {
      if (request === latest.current) setError(errorMessage(err));
    }
  }, [filters, list, page]);

  useEffect(() => {
    const timer = setTimeout(load, filters.q ? 250 : 0);
    return () => clearTimeout(timer);
  }, [filters.q, load]);

  const change = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters({ ...filters, [event.target.name]: event.target.value });
    setPage(1);
  };

  const filtered = Object.values(filters).some(Boolean);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row">
        <div className="relative grow">
          <FiSearch className="absolute left-3 top-3 text-slate-400" aria-hidden />
          <input
            type="search"
            name="q"
            aria-label="Search tickets"
            placeholder="Search tickets"
            value={filters.q}
            onChange={change}
            className={`${controlClass} pl-9`}
          />
        </div>
        <div className="flex flex-wrap gap-3 *:min-w-36 *:flex-1 sm:flex-nowrap">
          <Filter name="status" label="Status" any="Any status" value={filters.status} options={statuses} onChange={change} />
          <Filter name="priority" label="Priority" any="Any priority" value={filters.priority} options={priorities} onChange={change} />
          {list === "all" && (
            <Filter name="assignment" label="Agent" any="Any agent" value={filters.assignment} options={["unassigned"]} onChange={change} />
          )}
        </div>
      </div>

      {error ? (
        <div className="p-4">
          <ErrorNote message={error} onRetry={load} />
        </div>
      ) : !data ? (
        <Loading />
      ) : data.tickets.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <FiInbox className="size-8 text-slate-400" aria-hidden />
          {filtered ? (
            <>
              <p className="text-sm text-slate-600">No tickets match these filters.</p>
              <Button variant="secondary" onClick={() => { setFilters(noFilters); setPage(1); }}>
                Clear filters
              </Button>
            </>
          ) : (
            empty
          )}
        </div>
      ) : (
        <ul className="divide-y divide-slate-200">
          {data.tickets.map((ticket) => (
            <li key={ticket.id}>
              <Link href={`/tickets/${ticket.id}`} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 transition-colors hover:bg-slate-50">
                <div className="min-w-0 grow basis-60">
                  <p className="truncate font-medium">
                    <span className="mr-2 text-sm font-normal text-slate-500">#{ticket.id}</span>
                    {ticket.title}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {list !== "my" && ticket.user && `${ticket.user.name} · `}
                    {formatDate(ticket.created_at)}
                    {list !== "assigned" && ` · ${ticket.assignee ? `Assigned to ${ticket.assignee.name}` : "Not assigned yet"}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge value={ticket.priority} />
                  <Badge value={ticket.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data && !error && data.total > 0 && (
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 p-4 text-sm text-slate-600">
          <p>
            {data.total} {data.total === 1 ? "ticket" : "tickets"}
          </p>
          {pages > 1 && (
            <div className="flex items-center gap-2">
              <Button variant="secondary" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3">
                <FiChevronLeft aria-hidden />
              </Button>
              <span>
                Page {data.page} of {pages}
              </span>
              <Button variant="secondary" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-3">
                <FiChevronRight aria-hidden />
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function Filter({
  name,
  label,
  any,
  value,
  options,
  onChange,
}: {
  name: string;
  label: string;
  any: string;
  value: string;
  options: readonly string[];
  onChange: React.ChangeEventHandler<HTMLSelectElement>;
}) {
  return (
    <select name={name} aria-label={label} value={value} onChange={onChange} className={controlClass}>
      <option value="">{any}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {capitalise(option)}
        </option>
      ))}
    </select>
  );
}
