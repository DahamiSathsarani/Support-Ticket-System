"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";

type Toast = { text: string; error: boolean };

const ToastContext = createContext<(text: string, error?: boolean) => void>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((text: string, error = false) => {
    clearTimeout(timer.current);
    setToast({ text, error });
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex justify-center sm:justify-end">
        {toast && (
          <p className="flex items-center gap-2.5 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
            {toast.error ? (
              <FiAlertCircle className="shrink-0 text-red-400" aria-hidden />
            ) : (
              <FiCheckCircle className="shrink-0 text-emerald-400" aria-hidden />
            )}
            {toast.text}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
