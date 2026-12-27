"use client";
import TicketList from "@/components/ticket-list";
import { PageHeader } from "@/components/ui";
import { useTitle } from "@/lib/useTitle";

export default function AllTicketsPage() {
  useTitle("All tickets");
  return (
    <>
      <PageHeader title="All tickets" text="Open a ticket to assign an agent or change its status." />
      <TicketList list="all" empty={<p className="text-sm text-slate-600">Nobody has raised a ticket yet.</p>} />
    </>
  );
}
