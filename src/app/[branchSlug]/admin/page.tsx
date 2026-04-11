import { redirect } from "next/navigation";

export default function AdminPage({ params }: { params: { branchSlug: string } }) {
  redirect(`/${params.branchSlug}/admin/dashboard`);
}
