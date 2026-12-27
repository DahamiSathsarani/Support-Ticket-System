import { FiCheckCircle } from "react-icons/fi";
import { Brand } from "@/components/brand";

const points = [
  "Raise a ticket and follow its progress",
  "Keep every reply in one conversation",
  "Give each request to the right agent",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="hidden flex-col justify-center bg-indigo-700 p-16 text-white lg:flex">
        <p className="max-w-md text-3xl font-semibold tracking-tight text-balance">Support requests, from first message to fixed.</p>
        <ul className="mt-8 space-y-4 text-indigo-100">
          {points.map((point) => (
            <li key={point} className="flex items-center gap-3">
              <FiCheckCircle className="size-5 shrink-0" aria-hidden />
              {point}
            </li>
          ))}
        </ul>
      </aside>
      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <Brand />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
