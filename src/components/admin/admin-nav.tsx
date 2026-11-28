"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/events", label: "Events", icon: "event" },
  { href: "/admin/registrations", label: "Registrations", icon: "groups" },
  { href: "/admin/messages", label: "Messages", icon: "inbox" },
  { href: "/admin/emails", label: "Emails", icon: "send" },
  { href: "/admin/programmes", label: "Programmes", icon: "school" },
  { href: "/admin/team", label: "Team", icon: "manage_accounts" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:flex-col">
      {ITEMS.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active ? "bg-raise text-fg" : "text-muted hover:bg-surface hover:text-fg"
            }`}
          >
            <span className={`ico ${active ? "text-accent" : ""}`} aria-hidden="true">{item.icon}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
