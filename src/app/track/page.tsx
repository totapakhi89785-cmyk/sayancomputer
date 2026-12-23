"use client";

import { useState } from "react";
import Header from "@/components/Header";

type Result = {
  order_code: string; service: string; status: string; quoted_price: number | null;
  payment_status: string; payment_trx_id: string | null; download_urls: string[];
  has_delivery_files: boolean;
};

export default function TrackOrderPage() {
  const [orderCode,setOrderCode] = useState("");
  const [paymentPhone,setPaymentPhone] = useState("");\n  const [trxId,setTrxId] = useState("");
  const [amount,setAmount] = useState("");
  const [result,setResult] = useState<Result|null>(null);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);

  async function lookup(phoneValue = "") {\n    setBusy(true); setError(""); setNotice(""); setResult(null);\n    try {\n      const r = await fetch("/api/orders/track",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({order_code:orderCode, ...(phoneValue ? { phone: phoneValue } : {})})});\n      const d = await r.json(); if(!r.ok) throw new Error(d.error || "Could not find order.");\n      setResult(d); if(d.quoted_price) setAmount(String(d.quoted_price));\n    } catch(e:any) { setError(e.message); } finally { setBusy(false); }\n  }\n\n  async function track(e: React.FormEvent) { e.preventDefault(); await lookup(); }

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const r = await fetch("/api/orders/payment",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({order_code:orderCode,phone:paymentPhone,trx_id:trxId,amount:Number(amount)})});
      const d = await r.json(); if(!r.ok) throw new Error(d.error || "Payment submission failed.");
      setNotice(d.message); setTrxId(""); await lookup(paymentPhone);
    } catch(e:any) { setError(e.message); } finally { setBusy(false); }
  }

  return <><Header/><main className="container max-w-2xl py-12">
    <p className="text-xs tracking-[.3em] text-[#d4af37]">SAYAN COMPUTER</p>
    <h1 className="mt-3 text-4xl font-black">Track Your Order</h1>
    <p className="mt-3 text-zinc-400">Enter your Tracking Number only. Keep your mobile number ready for payment submission or private file verification.</p>
    <form onSubmit={track} className="panel mt-7 grid gap-4 p-6">
      <label className="grid gap-2 text-sm">Order ID<input className="field" value={orderCode} onChange={e=>setOrderCode(e.target.value.toUpperCase())} placeholder="SC-XXXXXXXX" required/></label>
      <label className="grid gap-2 text-sm">Mobile number<input className="field" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" required/></label>
      <button className="btn w-full" disabled={busy}>{busy?"Please wait...":"Check Order"}</button>
    </form>
    {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
    {notice && <p className="mt-4 rounded-lg border border-[#76622c] p-3 text-sm text-[#e7cb70]">{notice}</p>}
    {result && <section className="panel mt-6 grid gap-4 p-6">
      <div><p className="text-xs text-[#d4af37]">{result.order_code}</p><h2 className="mt-1 text-xl font-bold">{result.service}</h2></div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div><p className="text-zinc-500">Order status</p><p className="mt-1 font-semibold">{result.status}</p></div>
        <div><p className="text-zinc-500">Amount</p><p className="mt-1 font-semibold">{result.quoted_price ? `৳${Number(result.quoted_price).toFixed(2)}` : "Price not set yet"}</p></div>
        <div><p className="text-zinc-500">Payment status</p><p className="mt-1 font-semibold">{result.payment_status}</p></div>
        <div><p className="text-zinc-500">TrxID</p><p className="mt-1 font-semibold">{result.payment_trx_id || "Not submitted"}</p></div>
      </div>
      {result.payment_status === "Confirmed" && result.download_urls.length > 0 ? <div className="border-t border-white/10 pt-4"><p className="mb-3 font-semibold text-[#e7cb70]">Your files are ready</p>{result.download_urls.map((url,i)=><a key={url} href={url} target="_blank" rel="noreferrer" className="mb-2 block text-sm text-[#e7cb70] underline">Download file {i+1}</a>)}</div> :
      result.payment_status === "Pending" ? <p className="text-sm text-zinc-400">Your TrxID has been submitted. Download will be enabled after admin verification.</p> :
      result.payment_status === "Confirmed" && result.has_delivery_files && !result.phone_verified ? <form onSubmit={async e=>{e.preventDefault(); await lookup(paymentPhone);}} className="grid gap-3 border-t border-white/10 pt-4"><p className="text-sm text-zinc-300">For your privacy, verify the mobile number used for this order to access delivered files.</p><label className="grid gap-2 text-sm">Order mobile number<input className="field" value={paymentPhone} onChange={e=>setPaymentPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" required/></label><button className="btn" disabled={busy}>{busy?"Verifying...":"Verify & View Files"}</button></form> :\n      result.payment_status === "Confirmed" ? <p className="text-sm text-zinc-400">Payment confirmed. Your completed files have not been uploaded yet.</p> :
      result.quoted_price && result.payment_status !== "Confirmed" ? <form onSubmit={submitPayment} className="grid gap-3 border-t border-white/10 pt-4">
        <div className="rounded-lg border border-[#76622c] bg-[#76622c]/10 p-4 text-sm"><p className="font-semibold text-[#e7cb70]">bKash Send Money</p><p className="mt-2">Send <strong>৳{Number(result.quoted_price).toFixed(2)}</strong> to this number:</p><p className="my-2 text-2xl font-black tracking-wider">01934252305</p><p className="text-xs text-zinc-400">After sending, enter the TrxID below. Do not share your PIN or OTP.</p></div>
        <label className="grid gap-2 text-sm">Order mobile number<input className="field" value={paymentPhone} onChange={e=>setPaymentPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" required/></label>\n        <label className="grid gap-2 text-sm">Amount sent (৳)<input className="field" type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} required/></label>
        <label className="grid gap-2 text-sm">bKash TrxID<input className="field uppercase" value={trxId} onChange={e=>setTrxId(e.target.value.toUpperCase())} maxLength={40} required placeholder="Enter transaction ID"/></label>
        <button className="btn w-full" disabled={busy}>{busy?"Submitting...":"Submit Payment Details"}</button>
      </form> : <p className="text-sm text-zinc-400">Your order price is not available yet. Please check again after admin confirms the price.</p>}
    </section>}
  </main></>;
}
