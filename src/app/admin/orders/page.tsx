"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";
import { RefreshCw, ArrowLeft, ExternalLink } from "lucide-react";

const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
const statuses = ["New", "Pending", "Confirmed", "Working", "Ready", "Completed", "Delivered", "Cancelled"];
type Order = { id:string; order_code:string; customer_name:string; phone:string; service:string; details:string; file_url:string|null; file_urls?:string[]; delivery_file_urls?:string[]; delivery_file_path?:string|null; quoted_price:number|null; payment_status:string; payment_trx_id:string|null; payment_amount:number|null; status:string; created_at:string };

export default function AdminOrders() {
  const [orders,setOrders] = useState<Order[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [saving,setSaving] = useState("");
  const [user,setUser] = useState(false);

  async function load() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) { setUser(false); setLoading(false); return; }
    setUser(true);
    const r = await fetch("/api/admin/orders", { headers:{ Authorization:`Bearer ${data.session.access_token}` } });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Could not load orders");
    setOrders(d.orders || []);
  }

  useEffect(()=>{ load().catch(e=>setError(e.message)).finally(()=>setLoading(false)); },[]);

  async function update(order:Order, status:string, price:string, paymentStatus?:string) {
    setSaving(order.id); setError(""); setNotice("");
    try {
      const {data} = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in again.");
      const r = await fetch("/api/admin/orders", { method:"PATCH", headers:{ Authorization:`Bearer ${data.session.access_token}`, "Content-Type":"application/json" }, body:JSON.stringify({id:order.id,status,quoted_price:price.trim()===""?undefined:Number(price),payment_status:paymentStatus}) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Update failed");
      if (d.warning) setNotice(`${order.order_code}: ${d.warning}`);
      else if (["Completed","Delivered","Cancelled"].includes(status) && (order.file_urls?.length || order.file_url)) setNotice(`${order.order_code}: status saved and attached files deleted from storage.`);
      await load();
    } catch(e:any) { setError(e.message); }
    finally { setSaving(""); }
  }

  if (loading) return <main className="container py-16">Loading orders...</main>;
  if (!user) return <main className="container py-16"><section className="panel mx-auto max-w-md p-7 text-center"><h1 className="text-2xl font-bold">Admin sign-in required</h1><p className="mt-2 text-zinc-400">Please sign in from the main Admin Panel first.</p><Link className="btn mt-5 inline-block" href="/admin">Open Admin Login</Link></section></main>;

  return <main className="container py-8">
    <Link href="/admin" className="mb-5 inline-flex items-center gap-2 text-sm text-zinc-400"><ArrowLeft size={16}/> Admin Dashboard</Link>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs tracking-[.3em] text-[#d4af37]">CUSTOMER REQUESTS</p><h1 className="mt-2 text-3xl font-black">Order Management</h1></div><button className="btn-outline flex items-center gap-2" onClick={()=>load().catch(e=>setError(e.message))}><RefreshCw size={15}/> Refresh</button></div>
    {error && <p className="mt-4 rounded-lg border border-red-900 bg-red-950/30 p-3 text-sm text-red-300">{error}</p>}
    {notice && <p className="mt-4 rounded-lg border border-[#76622c] bg-[#76622c]/10 p-3 text-sm text-[#e7cb70]">{notice}</p>}
    <div className="mt-7 grid gap-4">{orders.map(order=><article key={order.id} className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-[#d4af37]">{order.order_code} • {new Date(order.created_at).toLocaleString()}</p><h2 className="mt-1 text-xl font-bold">{order.customer_name}</h2><a className="text-sm text-zinc-400 underline" href={`tel:${order.phone}`}>{order.phone}</a></div><span className="rounded-full border border-[#76622c] px-3 py-1 text-xs text-[#e7cb70]">{order.service}</span></div>
      <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-zinc-300">{order.details}</p>
      {(order.file_urls?.length ? order.file_urls : order.file_url ? [order.file_url] : []).map((url,index)=><a key={url} className="mr-4 mt-3 inline-flex items-center gap-2 text-sm text-[#e7cb70] underline" href={url} target="_blank" rel="noreferrer">View attachment {index+1} <ExternalLink size={14}/></a>)}
      <div className="mt-5 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-[1fr_1fr_auto]">
        <label className="grid gap-1 text-xs text-zinc-400">Status<select className="field" id={`status-${order.id}`} defaultValue={order.status}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-zinc-400">Quoted price (৳)<input className="field" id={`price-${order.id}`} type="number" min="0" step="0.01" defaultValue={order.quoted_price ?? ""} placeholder="Set after review"/></label>
        <button className="btn self-end" disabled={saving===order.id} onClick={()=>update(order,(document.getElementById(`status-${order.id}`) as HTMLSelectElement).value,(document.getElementById(`price-${order.id}`) as HTMLInputElement).value)}>{saving===order.id?"Saving...":"Save"}</button>
      </div>
    </article>)}</div>
    {!orders.length && <p className="panel mt-6 p-8 text-center text-zinc-400">No orders yet.</p>}
  </main>;
}