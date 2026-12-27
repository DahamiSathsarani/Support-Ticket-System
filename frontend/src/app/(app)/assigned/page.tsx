"use client";
import TicketList from "@/components/ticket-list";
import { PageHeader } from "@/components/ui";
import { useTitle } from "@/lib/useTitle";

export default function AssignedPage() {
  useTitle("Assigned to me");
  return (
    <>
      <PageHeader title="Assigned to me" text="Reply to people and update the status as you work." />
      <TicketList list="assigned" empty={<p className="text-sm text-slate-600">No tickets are assigned to you.</p>} />
    </>
  );
}
