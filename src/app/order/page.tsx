"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";

const services = ["Assignment", "Presentation", "CV", "Application", "Print & Photocopy"];

export default function OrderPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState("Assignment");
  const [details, setDetails] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [orderCode, setOrderCode] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedService = params.get("service");
    const requestedDetails = params.get("details");
    if (requestedService && services.includes(requestedService)) setService(requestedService);
    if (requestedDetails) setDetails(requestedDetails);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const body = new FormData();
    body.append("customer_name", name);
    body.append("phone", phone);
    body.append("service", service);
    body.append("details", details);
    images.forEach((image) => body.append("images", image));
    if (documentFile) body.append("document", documentFile);
    try {
      const response = await fetch("/api/orders", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Order submission failed.");
      setOrderCode(result.order_code);
      setName(""); setPhone(""); setDetails(""); setImages([]); setDocumentFile(null);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally { setBusy(false); }
  }

  return <><Header /><main className="container max-w-2xl py-12">
    <p className="text-xs tracking-[.3em] text-[#d4af37]">SAYAN COMPUTER</p>
    <h1 className="mt-3 text-4xl font-black">Place Your Order</h1>
    <p className="mt-3 text-zinc-400">Tell us what you need. We will contact you to confirm the price and delivery time.</p>
    {orderCode ? <section className="panel mt-8 p-7 text-center">
      <p className="text-xs tracking-[.2em] text-[#d4af37]">ORDER RECEIVED</p>
      <h2 className="mt-3 text-2xl font-bold">Thank you!</h2>
      <p className="mt-2 text-zinc-400">Your Tracking Number is</p>
      <p className="my-4 text-3xl font-black gold">{orderCode}</p>
      <p className="text-sm text-zinc-400">Please save this Tracking Number. Use it to check your order status. Keep your mobile number ready when submitting payment or accessing delivered files.</p>
      <a className="btn mt-6 inline-block" href="/track">Track Order / Pay Now</a><button className="btn-outline mt-3 ml-3" onClick={() => setOrderCode("")}>Place another order</button>
    </section> : <form onSubmit={submit} className="panel mt-8 grid gap-4 p-6">
      <label className="grid gap-2 text-sm">Your name<input className="field" value={name} onChange={e=>setName(e.target.value)} maxLength={100} required placeholder="Enter your name" /></label>
      <label className="grid gap-2 text-sm">Mobile number<input className="field" value={phone} onChange={e=>setPhone(e.target.value)} required placeholder="01XXXXXXXXX" inputMode="tel" /></label>
      <label className="grid gap-2 text-sm">Select service<select className="field" value={service} onChange={e=>setService(e.target.value)}>{services.map(s=><option key={s} value={s}>{s === "Assignment" ? "Microsoft Word-এর যাবতীয় কাজ" : s}</option>)}</select></label>
      <label className="grid gap-2 text-sm">Work details<textarea className="field min-h-32" value={details} onChange={e=>setDetails(e.target.value)} maxLength={2000} required placeholder="Write page count, topic, deadline, print details, etc." /></label>
      <label className="grid gap-2 text-sm">Upload photos (optional)<input className="field" type="file" accept="image/*" multiple onChange={e=>setImages(Array.from(e.target.files || []).slice(0,15))} /><span className="text-xs text-zinc-500">Select up to 15 photos from iPhone or Android (HEIC, HEIF, JPG, PNG, WEBP and more). Maximum 15 MB per photo.</span>{images.length > 0 && <span className="text-xs text-[#e7cb70]">{images.length} photo(s) selected</span>}</label>
      <label className="grid gap-2 text-sm">Attach document (optional)<input className="field" type="file" accept=".pdf,.docx,.pptx" onChange={e=>setDocumentFile(e.target.files?.[0] || null)} /><span className="text-xs text-zinc-500">PDF, DOCX or PPTX • Maximum 15 MB</span></label>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? (images.length || documentFile ? "Uploading files..." : "Submitting order...") : "Submit Order"}</button>
      {busy && <p className="text-center text-xs text-[#e7cb70]">Please keep this page open. Your files are being uploaded securely.</p>}
      <p className="text-center text-xs text-zinc-500">No advance payment required. We will confirm your order and price first.</p>
    </form>}
  </main></>;
}