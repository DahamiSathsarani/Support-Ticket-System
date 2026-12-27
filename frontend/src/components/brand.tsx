import { FiTag } from "react-icons/fi";

export function Brand() {
  return (
    <span className="flex items-center gap-2.5 font-semibold text-slate-900">
      <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
        <FiTag aria-hidden />
      </span>
      Support Tickets
    </span>
  );
}
