export const roles = ["user", "agent", "admin"] as const;
export const statuses = ["open", "pending", "resolved", "rejected"] as const;
export const priorities = ["low", "medium", "high"] as const;

export type Role = (typeof roles)[number];
export type Status = (typeof statuses)[number];
export type Priority = (typeof priorities)[number];

export type User = { id: number; name: string; email: string; role: Role };

export type Comment = { id: number; created_at: string; body: string; user_id: number; user?: User };

export type Ticket = {
  id: number;
  created_at: string;
  updated_at: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  user_id: number;
  assigned_to: number;
  user?: User;
  assignee?: User;
  comments?: Comment[];
};

export type TicketPage = { tickets: Ticket[]; total: number; page: number; limit: number };

export type TicketInput = Pick<Ticket, "title" | "description" | "priority">;

export type Stats = Record<Status | "total" | "unassigned", number>;
