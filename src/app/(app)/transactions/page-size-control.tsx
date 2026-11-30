"use client";

import { useRouter, useSearchParams } from "next/navigation";

export function PageSizeControl({ value }: { value: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("pageSize", event.target.value);
    params.set("page", "1");
    router.push(`/transactions?${params.toString()}`);
  }

  return (
    <select
      aria-label="Quantidade por página"
      value={value}
      onChange={handleChange}
      className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 rounded-lg border px-3 text-sm outline-none focus-visible:ring-3"
    >
      {[25, 50, 100, 200].map((option) => (
        <option key={option} value={option}>
          {option} / pág.
        </option>
      ))}
    </select>
  );
}