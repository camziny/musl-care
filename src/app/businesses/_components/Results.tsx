import { searchBusinesses } from "@/app/actions/businesses";
import BusinessGrid from "./BusinessGrid";
import BusinessList from "./BusinessList";
import Pagination from "./Pagination";
import { EmptyState } from "@/components/layout/PageHeader";

export default async function Results({
  params,
  view,
}: {
  params: any;
  view: "grid" | "list";
}) {
  const { items, totalPages } = await searchBusinesses(params);
  if (items.length === 0) {
    return (
      <EmptyState title="No businesses found" description="Try adjusting your filters." />
    );
  }
  return (
    <>
      {view === "grid" ? <BusinessGrid items={items as any} /> : <BusinessList items={items as any} />} 
      <Pagination totalPages={totalPages} />
    </>
  );
}


