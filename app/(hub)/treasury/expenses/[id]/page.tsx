import { redirect } from "next/navigation";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

/** รายละเอียดคำขอใช้เงินย้ายไป Financial Ledger (หน้าเดียวใช้ร่วมทุกบทบาท) */
export default async function LegacyExpenseDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const query = await searchParams;
  const next = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (typeof value === "string" && value) next.set(key, value);
  });
  redirect(`/financial-ledger/expenses/${id}${next.toString() ? `?${next.toString()}` : ""}`);
}
