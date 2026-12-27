"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { IconType } from "react-icons";
import { FiHome, FiInbox, FiLogOut, FiMenu, FiTag, FiUser, FiUsers, FiX } from "react-icons/fi";
import { api, errorMessage, session } from "@/lib/api";
import type { Role, User } from "@/lib/types";
import { Brand } from "./brand";
import { Badge, ErrorNote, Loading } from "./ui";

type Account = { user: User; setUser: (user: User) => void };

const AccountContext = createContext<Account | null>(null);

export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error("useAccount must be used inside AppShell");
  return account;
}

const links: { href: string; label: string; icon: IconType; roles?: Role[] }[] = [
  { href: "/dashboard", label: "Dashboard", icon: FiHome },
  { href: "/admin", label: "All tickets", icon: FiInbox, roles: ["admin"] },
  { href: "/assigned", label: "Assigned to me", icon: FiInbox, roles: ["agent"] },
  { href: "/dashboard/my-tickets", label: "My tickets", icon: FiTag },
  { href: "/admin/users", label: "People", icon: FiUsers, roles: ["admin"] },
  { href: "/profile", label: "Profile", icon: FiUser },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const loadUser = useCallback(() => {
    setError("");
    api.me().then(setUser, (err) => setError(errorMessage(err)));
  }, []);

  useEffect(() => {
    if (session.get()) loadUser();
    else router.replace("/login");
  }, [loadUser, router]);

  if (!user) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
        {error ? <ErrorNote message={error} onRetry={loadUser} /> : <Loading />}
      </main>
    );
  }

  const signOut = () => {
    session.clear();
    router.replace("/login");
  };

  const allowed = links.filter((link) => !link.roles || link.roles.includes(user.role));
  const blocked = links.some((link) => link.href === pathname && !allowed.includes(link));

  return (
    <AccountContext value={{ user, setUser }}>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <Brand />
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          className="rounded-lg p-2.5 text-slate-700 hover:bg-slate-100"
        >
          <FiMenu className="size-5" />
        </button>
      </header>

      {menuOpen && <div className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setMenuOpen(false)} />}

      <aside
        onKeyDown={(event) => event.key === "Escape" && setMenuOpen(false)}
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:visible lg:translate-x-0 ${
          menuOpen ? "" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Brand />
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            className="-mr-2 rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <FiX className="size-5" />
          </button>
        </div>

        <nav aria-label="Main" className="grow space-y-1 overflow-y-auto px-3 py-3">
          {allowed.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              aria-current={pathname === href ? "page" : undefined}
              className={`flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                pathname === href ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="size-4.5" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 flex items-center gap-3">
            <Avatar name={user.name} />
            <div className="min-w-0 grow">
              <p className="flex items-center gap-2 text-sm font-medium">
                <span className="truncate">{user.name}</span>
                <Badge value={user.role} />
              </p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <FiLogOut className="size-4.5" aria-hidden />
            Sign out
          </button>
        </div>
      </aside>

      <main className="p-4 sm:p-6 lg:ml-64 lg:p-8">
        <div className="mx-auto max-w-6xl">
          {blocked ? <ErrorNote message="Your account does not have access to this page." /> : children}
        </div>
      </main>
    </AccountContext>
  );
}

export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
