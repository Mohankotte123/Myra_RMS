import { SuperAdminLoginForm } from "@/components/rms/super-admin-login-form";

export default function SuperAdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-sm">
        <SuperAdminLoginForm />
      </div>
    </div>
  );
}
