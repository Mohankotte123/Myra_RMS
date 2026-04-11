import Link from "next/link";
import { SuperAdminLoginForm } from "@/components/rms/super-admin-login-form";

export default function SuperAdminLoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-stone-950 via-stone-900 to-amber-950/40 p-4">
      <div className="w-full max-w-sm space-y-6">
        <SuperAdminLoginForm />
        <p className="text-center text-sm text-stone-500">
          <Link href="/" className="text-amber-400/90 hover:underline">
            ← Branch selection
          </Link>
        </p>
      </div>
    </div>
  );
}
