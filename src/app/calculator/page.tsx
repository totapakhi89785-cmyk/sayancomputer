"use client";

import { useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";

type Price = { id: string; service_name: string; price: number; unit: string };

function quantityLabel(unit: string) {
  const value = (unit || "").toLowerCase();
  if (value.includes("slide")) return "Number of slides";
  if (value.includes("page")) return "Number of pages";
  if (value.includes("cv")) return "Number of CVs";
  if (value.includes("copy") || value.includes("print")) return "Number of copies";
  if (value.includes("application")) return "Number of applications";
  return "Quantity";
}

export default function CalculatorPage() {
  const [prices, setPrices] = useState<Price[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/prices", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load prices.");
        const rows = (result.prices || []) as Price[];
        setPrices(rows);
        if (rows.length) setSelectedId(rows[0].id);
      })
      .catch((err) => setError(err.message || "Could not load current prices."))
      .finally(() => setLoading(false));
  }, []);

  const selected = prices.find((price) => price.id === selectedId);
  const count = Math.max(1, Math.floor(Number(quantity) || 1));
  const total = selected ? Number(selected.price) * count : 0;
  const label = selected ? quantityLabel(selected.unit) : "Quantity";

  const orderHref = useMemo(() => {
    if (!selected) return "/order";
    const details = encodeURIComponent(`Calculator estimate: ${count} ${selected.unit} of ${selected.service_name}; estimated total Tk ${total.toFixed(2)}. Please confirm the final price.`);
    return `/order?service=${encodeURIComponent(selected.service_name)}&details=${details}`;
  }, [selected, count, total]);

  return (
    <>
      <Header />
      <main className="container max-w-3xl py-12">
        <p className="text-xs tracking-[.3em] text-[#d4af37]">SAYAN COMPUTER</p>
        <h1 className="mt-3 text-4xl font-black sm:text-5xl">Bill Calculator</h1>
        <p className="mt-3 max-w-2xl text-zinc-400">Select your work and enter the quantity to see an estimate based on our current Price List.</p>

        <section className="panel mt-8 grid gap-5 p-5 sm:p-7">
          {loading ? <p className="text-sm text-zinc-400">Loading current prices…</p> : error ? (
            <p className="text-sm text-red-400">{error}</p>
          ) : prices.length === 0 ? (
            <div className="text-sm text-zinc-400">
              <p>Prices have not been added yet. Please check our Price List or contact us.</p>
              <a className="btn-outline mt-4 inline-flex" href="/pricing">View Price List</a>
            </div>
          ) : (
            <>
              <label className="grid gap-2 text-sm font-medium">
                Select your service
                <select className="field" value={selectedId} onChange={(event) => { setSelectedId(event.target.value); setQuantity("1"); }}>
                  {prices.map((price) => <option key={price.id} value={price.id}>{price.service_name} — ৳{Number(price.price).toFixed(2)} ({price.unit})</option>)}
                </select>
              </label>

              {selected && (
                <>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                      <p className="text-xs text-zinc-500">Rate</p>
                      <p className="mt-1 text-xl font-bold text-[#e7cb70]">৳{Number(selected.price).toFixed(2)}</p>
                      <p className="text-xs text-zinc-500">{selected.unit}</p>
                    </div>
                    <label className="grid gap-2 rounded-xl border border-white/10 bg-black/20 p-4 text-sm">
                      {label}
                      <input className="field" type="number" min="1" step="1" inputMode="numeric" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
                    </label>
                  </div>

                  <div className="rounded-2xl border border-[#8d742e]/60 bg-[#d4af37]/[0.07] p-5">
                    <p className="text-xs tracking-[.2em] text-[#e7cb70]">ESTIMATED TOTAL</p>
                    <p className="mt-2 text-4xl font-black text-[#e7cb70]">৳{total.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    <p className="mt-2 text-xs text-zinc-400">{count} × ৳{Number(selected.price).toFixed(2)} ({selected.unit})</p>
                  </div>

                  <a href={orderHref} className="btn block w-full text-center">Continue to Order</a>
                </>
              )}
            </>
          )}
        </section>

        <p className="mt-5 text-xs leading-6 text-zinc-500">This is an estimated bill calculated from the current admin-managed rates. Final pricing may vary for special requirements and will be confirmed by Sayan Computer before work begins.</p>
        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          <a href="/pricing" className="text-[#e7cb70] hover:underline">View full Price List</a>
          <a href="/track" className="text-zinc-400 hover:text-white">Track an existing order</a>
        </div>
      </main>
    </>
  );
}
