"use client";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { capitalise } from "@/lib/format";
import { priorities, type Priority, type Ticket } from "@/lib/types";
import { Button, controlClass, ErrorNote, Field } from "./ui";

export default function TicketForm({
  ticket,
  onSaved,
  onCancel,
}: {
  ticket?: Ticket;
  onSaved: (ticket: Ticket) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(ticket?.title ?? "");
  const [description, setDescription] = useState(ticket?.description ?? "");
  const [priority, setPriority] = useState<Priority>(ticket?.priority ?? "medium");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const data = { title, description, priority };
      onSaved(ticket ? await api.updateTicket(ticket.id, data) : await api.createTicket(data));
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <ErrorNote message={error} />
      <Field label="Title">
        {(props) => (
          <input
            {...props}
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={controlClass}
            placeholder="Printer on the second floor is offline"
            maxLength={150}
            required
            autoFocus
          />
        )}
      </Field>
      <Field label="Description">
        {(props) => (
          <textarea
            {...props}
            name="description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className={controlClass}
            placeholder="What happened, and what have you tried so far?"
            rows={5}
            maxLength={5000}
            required
          />
        )}
      </Field>
      <Field label="Priority">
        {(props) => (
          <select
            {...props}
            name="priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
            className={controlClass}
          >
            {priorities.map((value) => (
              <option key={value} value={value}>
                {capitalise(value)}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {ticket ? "Save changes" : "Create ticket"}
        </Button>
      </div>
    </form>
  );
}
