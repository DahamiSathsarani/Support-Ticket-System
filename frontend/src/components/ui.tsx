"use client";
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { useId } from "react";
import { FiAlertCircle, FiX } from "react-icons/fi";
import { buttonClass, type Variant } from "@/lib/button-class";
import { capitalise } from "@/lib/format";
import type { Priority, Role, Status } from "@/lib/types";

export function Button({
  variant = "primary",
  loading = false,
  className = "",
  children,
  ...props
}: React.ComponentProps<"button"> & { variant?: Variant; loading?: boolean }) {
  return (
    <button type="button" {...props} disabled={loading || props.disabled} className={`${buttonClass(variant)} ${className}`}>
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

export const controlClass =
  "w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-2 focus:outline-offset-0 focus:outline-indigo-600/30 disabled:bg-slate-100 disabled:text-slate-500";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (props: { id: string; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children({ id, "aria-describedby": hint ? `${id}-hint` : undefined })}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Spinner({ className = "size-6" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}

export function Loading() {
  return (
    <div role="status" className="flex justify-center py-16 text-indigo-600">
      <Spinner />
      <span className="sr-only">Loading</span>
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
      <FiAlertCircle className="mt-0.5 shrink-0" aria-hidden />
      <p className="grow">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-medium underline underline-offset-2">
          Try again
        </button>
      )}
    </div>
  );
}

const badgeColours: Record<Status | Priority | Role, string> = {
  open: "bg-blue-50 text-blue-800 ring-blue-200",
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  resolved: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  rejected: "bg-red-50 text-red-800 ring-red-200",
  low: "bg-slate-100 text-slate-700 ring-slate-200",
  medium: "bg-sky-50 text-sky-800 ring-sky-200",
  high: "bg-orange-50 text-orange-800 ring-orange-200",
  user: "bg-slate-100 text-slate-700 ring-slate-200",
  agent: "bg-violet-50 text-violet-800 ring-violet-200",
  admin: "bg-indigo-50 text-indigo-800 ring-indigo-200",
};

export function Badge({ value }: { value: Status | Priority | Role }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeColours[value]}`}>
      {capitalise(value)}
    </span>
  );
}

export function Card({ className = "", ...props }: React.ComponentProps<"section">) {
  return <section {...props} className={`rounded-xl border border-slate-200 bg-white shadow-xs ${className}`} />;
}

export function PageHeader({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {text && <p className="mt-1 text-sm text-slate-600">{text}</p>}
      </div>
      {children}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-slate-900/50" />
      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <DialogPanel className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
              <button type="button" onClick={onClose} aria-label="Close" className="-m-2 rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                <FiX className="size-5" />
              </button>
            </div>
            {children}
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
}

export function ConfirmModal({
  open,
  title,
  text,
  action,
  loading,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  text: string;
  action: string;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="text-sm text-slate-600">{text}</p>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" loading={loading} onClick={onConfirm}>
          {action}
        </Button>
      </div>
    </Modal>
  );
}
