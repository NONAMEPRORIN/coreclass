"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { School } from "lucide-react";

export function TreasuryClassSwitcher({
  classes,
  current,
}: {
  classes: { id: string; name: string }[];
  current: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (classes.length <= 1) return null;

  return (
    <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 shadow-sm">
      <School className="size-4 text-muted" />
      <label htmlFor="treasury-class" className="sr-only">
        เลือกห้องเรียน
      </label>
      <select
        id="treasury-class"
        value={current ?? ""}
        onChange={(event) => {
          const next = new URLSearchParams(searchParams.toString());
          if (event.target.value) next.set("class", event.target.value);
          else next.delete("class");
          next.delete("week");
          router.push(`${pathname}${next.toString() ? `?${next.toString()}` : ""}`);
        }}
        className="h-8 rounded-lg border-0 bg-transparent pr-6 text-sm font-semibold text-ink outline-none"
      >
        {classes.map((room) => (
          <option key={room.id} value={room.id}>
            {room.name}
          </option>
        ))}
      </select>
    </div>
  );
}
