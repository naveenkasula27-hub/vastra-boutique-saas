import { requireSession } from "@/lib/auth";
import Counter from "@/components/Counter";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const { store } = await requireSession();
  return (
    <>
      <PageHeader title="New bill" sub="Search, add, settle. Press F2 to jump to the search box." />
      <Counter storeName={store.name} />
    </>
  );
}
