import { redirect } from "next/navigation";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

/** Route เดิม — ย้ายไปอยู่ใต้ Financial Ledger แล้ว */
export default async function LegacyLedgerPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (typeof value === "string" && value) query.set(key, value);
  });
  redirect(`/financial-ledger/transactions${query.toString() ? `?${query.toString()}` : ""}`);
}
