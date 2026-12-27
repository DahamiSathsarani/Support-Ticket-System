import axios from "axios";
import type { Comment, Role, Stats, Status, Ticket, TicketInput, TicketPage, User } from "./types";

const tokenKey = "token";

export const session = {
  get: () => localStorage.getItem(tokenKey),
  set: (token: string) => localStorage.setItem(tokenKey, token),
  clear: () => localStorage.removeItem(tokenKey),
};

const http = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080",
});

http.interceptors.request.use((config) => {
  const token = session.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(undefined, (error) => {
  // A 401 while signing in means a wrong password, not an ended session.
  if (axios.isAxiosError(error) && error.response?.status === 401 && error.config?.url !== "/login") {
    session.clear();
    window.location.assign("/login?expired=1");
  }
  return Promise.reject(error);
});

export function errorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (!error.response) return "Cannot reach the server. Check your connection and try again.";
    return (error.response.data as { error?: string })?.error ?? "Something went wrong. Please try again.";
  }
  return "Something went wrong. Please try again.";
}

export const api = {
  register: (data: { name: string; email: string; password: string }) => http.post("/register", data),
  login: (data: { email: string; password: string }) =>
    http.post<{ token: string; user: User }>("/login", data).then((res) => res.data),

  me: () => http.get<User>("/api/users/get").then((res) => res.data),
  updateProfile: (name: string) => http.put<User>("/api/users/update", { name }).then((res) => res.data),
  updatePassword: (old_password: string, new_password: string) =>
    http.put("/api/users/update-password", { old_password, new_password }),
  users: (role?: Role) => http.get<User[]>("/api/users/get-all", { params: { role } }).then((res) => res.data),
  updateRole: (id: number, role: Role) =>
    http.put<User>(`/api/users/role/${id}`, { role }).then((res) => res.data),

  stats: () => http.get<Stats>("/api/tickets/get-tickets-stats").then((res) => res.data),
  tickets: (list: "my" | "assigned" | "all", params: Record<string, string | number>) =>
    http.get<TicketPage>(`/api/tickets/get-${list}`, { params }).then((res) => res.data),
  ticket: (id: number) => http.get<Ticket>(`/api/tickets/get/${id}`).then((res) => res.data),
  createTicket: (data: TicketInput) => http.post<Ticket>("/api/tickets/create", data).then((res) => res.data),
  updateTicket: (id: number, data: TicketInput) =>
    http.put<Ticket>(`/api/tickets/update/${id}`, data).then((res) => res.data),
  updateStatus: (id: number, status: Status) =>
    http.put<Ticket>(`/api/tickets/status/${id}`, { status }).then((res) => res.data),
  assign: (id: number, assigned_to: number) =>
    http.put<Ticket>(`/api/tickets/assign/${id}`, { assigned_to }).then((res) => res.data),
  comment: (id: number, body: string) =>
    http.post<Comment>(`/api/tickets/comment/${id}`, { body }).then((res) => res.data),
  deleteTicket: (id: number) => http.delete(`/api/tickets/delete/${id}`),
};
