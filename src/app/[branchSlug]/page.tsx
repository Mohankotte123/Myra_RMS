import { redirect } from "next/navigation";

export default async function BranchRoot({
  params,
}: {
  params: { branchSlug: string };
}) {
  redirect(`/${params.branchSlug}/waiter`);
}
