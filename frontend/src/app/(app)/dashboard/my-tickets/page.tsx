"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FiPlus } from "react-icons/fi";
import TicketForm from "@/components/ticket-form";
import TicketList from "@/components/ticket-list";
import { useToast } from "@/components/toast";
import { Button, Modal, PageHeader } from "@/components/ui";
import { useTitle } from "@/lib/useTitle";

export default function MyTicketsPage() {
  useTitle("My tickets");
  const router = useRouter();
  const toast = useToast();
  const [creating, setCreating] = useState(false);

  return (
    <>
      <PageHeader title="My tickets" text="Track your requests and reply to the support team.">
        <Button onClick={() => setCreating(true)}>
          <FiPlus aria-hidden /> New ticket
        </Button>
      </PageHeader>

      <TicketList list="my" empty={<p className="text-sm text-slate-600">You have not raised any tickets yet.</p>} />

      <Modal open={creating} title="New ticket" onClose={() => setCreating(false)}>
        <TicketForm
          onCancel={() => setCreating(false)}
          onSaved={(ticket) => {
            toast("Ticket created");
            router.push(`/tickets/${ticket.id}`);
          }}
        />
      </Modal>
    </>
  );
}
