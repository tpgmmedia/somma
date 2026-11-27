import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { AdminClerk } from "@/components/admin/clerk";

export const metadata = { title: "Create staff account" };

export default function SignUpPage() {
  return (
    <AdminClerk>
      <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-bg px-4 py-16">
        <Link href="/" className="font-stencil text-4xl tracking-[0.06em] text-fg">SOMMA</Link>
        <SignUp />
        <p className="max-w-sm text-center text-sm text-dim">
          Only emails on the academy&apos;s admin list can open the dashboard after signing up.
        </p>
      </div>
    </AdminClerk>
  );
}
