import Link from "next/link";

export function EmailTabs({ active }: { active: "bulk" | "templates" }) {
  const tabs = [
    { href: "/admin/emails", label: "Bulk email", key: "bulk" },
    { href: "/admin/emails/templates", label: "Registration emails", key: "templates" },
  ] as const;
  return (
    <div className="mb-6 flex flex-wrap gap-2">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={active === t.key ? "page" : undefined}
          className={`rounded-full border px-4 py-2 text-sm font-medium ${active === t.key ? "border-fg bg-raise text-fg" : "border-line-2 text-muted hover:text-fg"}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}

export function MailOff() {
  return (
    <div className="mb-6 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-warn">
      Email is not connected yet. Add your InboxMail API key and sending address in{" "}
      <Link href="/admin/settings#email" className="underline">Settings → Email</Link>. Until then nothing is sent.
    </div>
  );
}
