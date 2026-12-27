"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FiArrowLeft, FiEdit2, FiSend, FiTrash2 } from "react-icons/fi";
import { Avatar, useAccount } from "@/components/app-shell";
import TicketForm from "@/components/ticket-form";
import { useToast } from "@/components/toast";
import { Badge, Button, Card, ConfirmModal, controlClass, ErrorNote, Field, Loading, Modal } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { capitalise, formatDateTime } from "@/lib/format";
import { statuses, type Status, type Ticket, type User } from "@/lib/types";
import { useTitle } from "@/lib/useTitle";

export default function TicketPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { user } = useAccount();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [agents, setAgents] = useState<User[]>([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  useTitle(ticket ? `#${ticket.id} ${ticket.title}` : "Ticket");

  const isAdmin = user.role === "admin";

  const load = useCallback(async () => {
    setError("");
    try {
      const [loaded, people] = await Promise.all([api.ticket(Number(id)), isAdmin ? api.users("agent") : []]);
      setTicket(loaded);
      setAgents(people);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [id, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorNote message={error} onRetry={load} />;
  if (!ticket) return <Loading />;

  const isOwner = ticket.user_id === user.id;
  const canEdit = isAdmin || (isOwner && ticket.status === "open");
  const canDelete = isAdmin || isOwner;
  const canChangeStatus = isAdmin || (user.role === "agent" && ticket.assigned_to === user.id);

  // Update answers do not repeat the conversation, so keep the one on screen.
  const show = (updated: Ticket) => setTicket({ ...updated, comments: ticket.comments });

  const run = async (action: () => Promise<Ticket>, message: string) => {
    setBusy(true);
    try {
      show(await action());
      toast(message);
    } catch (err) {
      toast(errorMessage(err), true);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.deleteTicket(ticket.id);
      toast("Ticket deleted");
      router.replace(isAdmin ? "/admin" : "/dashboard/my-tickets");
    } catch (err) {
      toast(errorMessage(err), true);
      setBusy(false);
      setOpen(null);
    }
  };

  return (
    <>
      <button type="button" onClick={() => router.back()} className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900">
        <FiArrowLeft aria-hidden /> Back
      </button>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[auto_1fr]">
        <Card className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 grow basis-64">
              <p className="text-sm text-slate-500">Ticket #{ticket.id}</p>
              <h1 className="mt-1 text-xl font-semibold tracking-tight wrap-anywhere">{ticket.title}</h1>
            </div>
            <div className="flex gap-2">
              {canEdit && (
                <Button variant="secondary" onClick={() => setOpen("edit")}>
                  <FiEdit2 aria-hidden /> Edit
                </Button>
              )}
              {canDelete && (
                <Button variant="secondary" onClick={() => setOpen("delete")} className="text-red-700!">
                  <FiTrash2 aria-hidden /> Delete
                </Button>
              )}
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 whitespace-pre-wrap text-slate-700 wrap-anywhere">{ticket.description}</p>
        </Card>

        <Card className="space-y-5 p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <h2 className="font-semibold">Details</h2>
          {canChangeStatus ? (
            <Field label="Status">
              {(props) => (
                <select
                  {...props}
                  value={ticket.status}
                  disabled={busy}
                  onChange={(event) => run(() => api.updateStatus(ticket.id, event.target.value as Status), "Status updated")}
                  className={controlClass}
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {capitalise(status)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          ) : (
            <Detail label="Status">
              <Badge value={ticket.status} />
            </Detail>
          )}
          {isAdmin ? (
            <Field label="Agent" hint={agents.length === 0 ? "Make someone an agent on the People page first." : undefined}>
              {(props) => (
                <select
                  {...props}
                  value={ticket.assigned_to}
                  disabled={busy}
                  onChange={(event) => run(() => api.assign(ticket.id, Number(event.target.value)), "Agent updated")}
                  className={controlClass}
                >
                  <option value={0}>Not assigned</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          ) : (
            <Detail label="Agent">{ticket.assignee?.name ?? "Not assigned yet"}</Detail>
          )}
          <Detail label="Priority">
            <Badge value={ticket.priority} />
          </Detail>
          <Detail label="Raised by">{ticket.user?.name ?? "Deleted account"}</Detail>
          <Detail label="Created">{formatDateTime(ticket.created_at)}</Detail>
          <Detail label="Last updated">{formatDateTime(ticket.updated_at)}</Detail>
        </Card>

        <Conversation
          ticket={ticket}
          onReply={(comment) => setTicket((current) => current && { ...current, comments: [...(current.comments ?? []), comment] })}
        />
      </div>

      <Modal open={open === "edit"} title="Edit ticket" onClose={() => setOpen(null)}>
        <TicketForm
          ticket={ticket}
          onCancel={() => setOpen(null)}
          onSaved={(updated) => {
            show(updated);
            setOpen(null);
            toast("Ticket updated");
          }}
        />
      </Modal>
      <ConfirmModal
        open={open === "delete"}
        title="Delete this ticket?"
        text={`"${ticket.title}" and its replies will no longer be available.`}
        action="Delete ticket"
        loading={busy}
        onConfirm={remove}
        onClose={() => setOpen(null)}
      />
    </>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-sm text-slate-500">{label}</p>
      <div className="text-sm font-medium">{children}</div>
    </div>
  );
}

function Conversation({
  ticket,
  onReply,
}: {
  ticket: Ticket;
  onReply: (comment: NonNullable<Ticket["comments"]>[number]) => void;
}) {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const comments = ticket.comments ?? [];

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError("");
    try {
      onReply(await api.comment(ticket.id, body));
      setBody("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <Card>
      <h2 className="border-b border-slate-200 p-4 font-semibold sm:px-6">Conversation</h2>
      {comments.length === 0 ? (
        <p className="px-6 py-8 text-center text-sm text-slate-600">No replies yet.</p>
      ) : (
        <ul className="space-y-5 p-4 sm:p-6">
          {comments.map((comment) => {
            const name = comment.user?.name ?? "Deleted account";
            return (
              <li key={comment.id} className="flex gap-3">
                <Avatar name={name} />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-medium">{name}</span>
                    {comment.user && comment.user.role !== "user" && <Badge value={comment.user.role} />}
                    <span className="text-xs text-slate-500">{formatDateTime(comment.created_at)}</span>
                  </p>
                  <p className="mt-1 text-sm leading-6 whitespace-pre-wrap text-slate-700 wrap-anywhere">{comment.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={submit} className="space-y-3 border-t border-slate-200 p-4 sm:p-6">
        <ErrorNote message={error} />
        <Field label="Add a reply">
          {(props) => (
            <textarea
              {...props}
              name="body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              className={controlClass}
              rows={3}
              maxLength={5000}
              required
            />
          )}
        </Field>
        <div className="flex justify-end">
          <Button type="submit" loading={sending}>
            <FiSend aria-hidden /> Send reply
          </Button>
        </div>
      </form>
    </Card>
  );
}
