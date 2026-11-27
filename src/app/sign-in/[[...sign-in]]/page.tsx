import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { AdminClerk } from "@/components/admin/clerk";

export const metadata = { title: "Staff sign in" };

export default function SignInPage() {
  return (
    <AdminClerk>
      <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-bg px-4 py-16">
        <Link href="/" className="font-stencil text-4xl tracking-[0.06em] text-fg">SOMMA</Link>
        <SignIn />
        <p className="font-mono text-xs uppercase tracking-[0.1em] text-dim">Staff access only</p>
      </div>
    </AdminClerk>
  );
}
