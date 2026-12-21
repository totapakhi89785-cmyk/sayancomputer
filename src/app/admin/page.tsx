
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { LogOut, Plus, Upload, Trash2, RefreshCw, ClipboardList } from "lucide-react";
import Link from "next/link";

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Holder = {
  id: string;
  customer_name: string;
  holder_code: string;
  created_at: string;
};

type Price = {
  id: string;
  service_name: string;
  price: number;
  unit: string;
};

type StorageFile = { path: string; name: string; size: number; updatedAt: string | null };
type StorageUsage = { usedBytes: number; freeBytes: number; limitBytes: number; usedPercent: number; fileCount: number; files: StorageFile[]; partial?: boolean };

export default function Admin() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [holders, setHolders] = useState<Holder[]>([]);
  const [prices, setPrices] = useState<Price[]>([]);
  const [storage, setStorage] = useState<StorageUsage | null>(null);
  const [storageLoading, setStorageLoading] = useState(false);
  const [storageFilesOpen, setStorageFilesOpen] = useState(false);
  const [deletingStoragePath, setDeletingStoragePath] = useState("");
  const [storageError, setStorageError] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [service, setService] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("per page");
  const [selected, setSelected] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [logo, setLogo] = useState<File | null>(null);
  const [notice, setNotice] = useState("");

  // API function with Authorization Token
  async function api(url: string, body?: any, method?: string) {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session?.access_token) {
      throw new Error("Admin session expired. Please login again.");
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${data.session.access_token}`,
    };

    if (!(body instanceof FormData) && body) {
      headers["Content-Type"] = "application/json";
    }

    const r = await fetch(url, {
      method: method || (body ? "POST" : "GET"),
      headers,
      body:
        body instanceof FormData
          ? body
          : body
            ? JSON.stringify(body)
            : undefined,
    });

    const d = await r.json();

    if (!r.ok) throw new Error(d.error || "Request failed");

    return d;
  }



  async function refreshStorage() {
    setStorageLoading(true);
    setStorageError("");
    try {
      const s = await api("/api/admin/storage");
      setStorage(s);
    } catch (e: any) {
      setStorageError(e.message || "Could not load storage usage");
    } finally {
      setStorageLoading(false);
    }
  }

  async function deleteStorageFile(path: string, name: string) {
    if (!confirm(`Permanently delete "${name}" from Supabase Storage?`)) return;
    setDeletingStoragePath(path);
    setStorageError("");
    try {
      await api("/api/admin/storage", { path }, "DELETE");
      setNotice(`Deleted ${name}`);
      await refreshStorage();
    } catch (e: any) {
      setStorageError(e.message || "Could not delete file");
    } finally {
      setDeletingStoragePath("");
    }
  }

  async function refresh() {
    const d = await api("/api/admin/holders");
    setHolders(d.holders || []);

    const p = await api("/api/admin/prices");
    setPrices(p.prices || []);
    await refreshStorage();
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        setUser(data.session.user);

        try {
          await refresh();
        } catch (e: any) {
          setError(e.message);
        }
      }

      setLoading(false);
    });
  }, []);

  async function login(e: FormEvent) {
    e.preventDefault();
    setError("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email: (document.getElementById("email") as HTMLInputElement).value,
      password: (document.getElementById("pass") as HTMLInputElement).value,
    });

    if (error) {
      setError(error.message);
      return;
    }

    setUser(data.user);

    try {
      await refresh();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function createHolder(e: FormEvent) {
    e.preventDefault();

    try {
      await api("/api/admin/holders", {
        customer_name: name,
        holder_code: code,
        password,
      });

      setName("");
      setCode("");
      setPassword("");
      setNotice("Holder created successfully");
      await refresh();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function deleteHolder(id: string) {
    if (!confirm("Delete this holder and all its files?")) return;

    try {
      await api("/api/admin/holders", { action: "delete", id });
      await refresh();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function addPrice(e: FormEvent) {
    e.preventDefault();

    try {
      await api("/api/admin/prices", {
        service_name: service,
        price: Number(price),
        unit,
      });

      setService("");
      setPrice("");
      await refresh();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function deletePrice(id: string) {
    try {
      await api("/api/admin/prices", { action: "delete", id });
      await refresh();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function editPrice(p: Price) {
    const nextName = prompt("Service name", p.service_name);
    if (nextName === null) return;

    const nextPrice = prompt("Price (৳)", String(p.price));
    if (nextPrice === null) return;

    const nextUnit = prompt("Unit", p.unit);
    if (nextUnit === null) return;

    try {
      await api("/api/admin/prices", {
        action: "update",
        id: p.id,
        service_name: nextName,
        price: Number(nextPrice),
        unit: nextUnit,
      });

      await refresh();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function uploadFile(e: FormEvent) {
    e.preventDefault();

    if (!file || !selected) return;

    const fd = new FormData();
    fd.append("file", file);
    fd.append("holder_id", selected);

    try {
      await api("/api/admin/upload", fd);
      setFile(null);
      setNotice("File uploaded");
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function changeLogo(e: FormEvent) {
    e.preventDefault();

    if (!logo) return;

    const fd = new FormData();
    fd.append("file", logo);

    try {
      await api("/api/admin/logo", fd);
      setNotice("Logo updated");
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setHolders([]);
    setStorage(null);
  }

  function formatStorage(bytes: number) {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  if (loading) {
    return <main className="container py-20">Loading admin…</main>;
  }

  if (!user) {
    return (
      <main className="container flex min-h-screen items-center justify-center">
        <form onSubmit={login} className="panel w-full max-w-md p-8">
          <div className="mb-6 text-center">
            <div className="text-xs tracking-[.3em] text-[#d4af37]">
              SAYAN COMPUTER
            </div>
            <h1 className="mt-2 text-3xl font-bold">Admin Login</h1>
            <p className="mt-2 text-sm text-zinc-400">
              Authorized administrator only
            </p>
          </div>

          <label className="mb-2 block text-sm">Admin Email</label>
          <input
            id="email"
            className="field mb-4"
            type="email"
            required
          />

          <label className="mb-2 block text-sm">Password</label>
          <input
            id="pass"
            className="field"
            type="password"
            required
          />

          {error && (
            <p className="mt-3 text-sm text-red-400">{error}</p>
          )}

          <button className="btn mt-6 w-full">Sign In</button>

          <a
            href="/"
            className="mt-5 block text-center text-sm text-zinc-500"
          >
            ← Back to website
          </a>
        </form>
      </main>
    );
  }

  return (
    <main className="container py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[.3em] text-[#d4af37]">
            CONTROL CENTER
          </p>
          <h1 className="mt-2 text-3xl font-black">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-400">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3"><Link href="/admin/orders" className="btn-outline flex items-center gap-2"><ClipboardList size={16}/> Manage Orders</Link><Link href="/admin/orders/history" className="btn-outline">Order History</Link><button
          onClick={logout}
          className="btn-outline flex items-center gap-2"
        >
          <LogOut size={16} /> Logout
        </button></div>
      </header>

      {error && (
        <p className="mb-4 rounded-lg border border-red-900 bg-red-950/30 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {notice && (
        <p className="mb-4 rounded-lg border border-green-900 bg-green-950/30 p-3 text-sm text-green-300">
          {notice}
        </p>
      )}

      <section className="panel mb-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs tracking-[.25em] text-[#d4af37]">SUPABASE STORAGE</p>
            <h2 className="mt-2 text-xl font-bold">Storage Usage</h2>
            <p className="mt-1 text-xs text-zinc-500">Free plan allowance: 1 GB</p>
          </div>
          <button onClick={() => refreshStorage()} disabled={storageLoading} className="btn-outline flex items-center gap-2">
            <RefreshCw size={15} className={storageLoading ? "animate-spin" : ""}/> Refresh Storage
          </button>
        </div>
        {storageError && <p className="mt-4 text-sm text-red-400">{storageError}</p>}
        {storageLoading && !storage && <p className="mt-4 text-sm text-zinc-400">Calculating storage usage...</p>}
        {storage && <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-black/30 p-4"><p className="text-xs text-zinc-400">Used</p><p className="mt-1 text-2xl font-bold text-[#e7cb70]">{formatStorage(storage.usedBytes)}</p></div>
            <div className="rounded-xl bg-black/30 p-4"><p className="text-xs text-zinc-400">Free</p><p className="mt-1 text-2xl font-bold">{formatStorage(storage.freeBytes)}</p></div>
            <button type="button" onClick={() => setStorageFilesOpen((open) => !open)} className="rounded-xl bg-black/30 p-4 text-left transition hover:ring-1 hover:ring-[#d4af37]"><p className="text-xs text-zinc-400">Total Files <span className="ml-1 text-[#e7cb70] underline">View / Manage</span></p><p className="mt-1 text-2xl font-bold">{storage.fileCount}</p></button>
          </div>
          <div className="mt-5 flex items-center justify-between text-sm"><span className="text-zinc-400">Storage used</span><b>{storage.usedPercent}% of 1 GB</b></div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#d4af37] transition-all" style={{width:`${storage.usedPercent}%`}}/></div>
          {storage.partial && <p className="mt-3 text-xs text-amber-300">Large bucket: usage scan reached its safety limit; displayed usage may be incomplete.</p>}
          {storageFilesOpen && <div className="mt-5 rounded-xl border border-white/10 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-bold">Files in sayan-private ({storage.files?.length || 0})</h3>
              <button type="button" onClick={() => refreshStorage()} className="text-xs text-[#e7cb70]">Refresh list</button>
            </div>
            {storage.files?.length ? <div className="space-y-2">
              {storage.files.map((f) => <div key={f.path} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-black/30 p-3">
                <div className="min-w-0 flex-1">
                  <p className="break-all text-sm font-medium">{f.name}</p>
                  <p className="break-all text-xs text-zinc-500">{f.path}</p>
                  <p className="mt-1 text-xs text-zinc-400">{formatStorage(f.size)}{f.updatedAt ? ` • ${new Date(f.updatedAt).toLocaleString()}` : ""}</p>
                </div>
                <button type="button" disabled={deletingStoragePath === f.path} onClick={() => deleteStorageFile(f.path, f.name)} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-950/40 disabled:opacity-50">
                  <Trash2 size={15}/>{deletingStoragePath === f.path ? "Deleting..." : "Delete"}
                </button>
              </div>)}
            </div> : <p className="text-sm text-zinc-500">No files found in this bucket.</p>}
            {storage.partial && <p className="mt-3 text-xs text-amber-300">The file list may be incomplete because the scan reached its safety limit.</p>}
          </div>}
          <p className="mt-3 text-xs text-zinc-500">This is a live estimate from files in the sayan-private bucket. Supabase billing may show slightly different usage.</p>
        </>}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="mb-5 text-xl font-bold">
            Create Customer Holder
          </h2>

          <form onSubmit={createHolder} className="grid gap-3">
            <input
              className="field"
              placeholder="Customer name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <input
              className="field"
              placeholder="Holder code (e.g. SC-1001)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />

            <input
              className="field"
              placeholder="Set customer password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />

            <button className="btn">
              <Plus size={16} /> Create Holder
            </button>
          </form>

          <div className="mt-7 border-t border-white/10 pt-5">
            <h3 className="mb-3 font-bold">
              Existing Holders ({holders.length})
            </h3>

            {holders.map((h) => (
              <div
                key={h.id}
                className="mb-2 flex items-center justify-between gap-3 rounded-lg bg-black/30 p-3"
              >
                <div>
                  <b>{h.customer_name}</b>
                  <small className="block text-zinc-500">
                    {h.holder_code}
                  </small>
                </div>

                <button
                  onClick={() => deleteHolder(h.id)}
                  className="text-red-400"
                  title="Delete holder"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}

            {!holders.length && (
              <p className="text-sm text-zinc-500">
                No holders created.
              </p>
            )}
          </div>
        </section>

        <section className="panel p-6">
          <h2 className="mb-5 text-xl font-bold">
            Upload Customer Document
          </h2>

          <form onSubmit={uploadFile} className="grid gap-3">
            <select
              className="field"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              required
            >
              <option value="">Choose customer holder</option>

              {holders.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.customer_name} — {h.holder_code}
                </option>
              ))}
            </select>

            <input
              className="field"
              type="file"
              accept=".pdf,.pptx,.docx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              required
            />

            <p className="text-xs text-zinc-500">
              Supported: PDF, PPTX, DOCX. Maximum 25 MB per file.
            </p>

            <button className="btn">
              <Upload size={16} /> Upload File
            </button>
          </form>

          <form
            onSubmit={changeLogo}
            className="mt-8 border-t border-white/10 pt-5"
          >
            <h3 className="mb-3 font-bold">Change Website Logo</h3>

            <input
              className="field mb-3"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={(e) => setLogo(e.target.files?.[0] || null)}
            />

            <button className="btn-outline">Update Logo</button>
          </form>
        </section>

        <section className="panel p-6 lg:col-span-2">
          <h2 className="mb-5 text-xl font-bold">Manage Price List</h2>

          <form
            onSubmit={addPrice}
            className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_auto]"
          >
            <input
              className="field"
              placeholder="Service name"
              value={service}
              onChange={(e) => setService(e.target.value)}
              required
            />

            <input
              className="field"
              type="number"
              min="0"
              step="0.01"
              placeholder="Price (৳)"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />

            <input
              className="field"
              placeholder="Unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              required
            />

            <button className="btn">
              <Plus size={16} /> Add Price
            </button>
          </form>

          <div className="mt-5">
            {prices.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between border-b border-white/10 py-3"
              >
                <span>
                  {p.service_name}{" "}
                  <small className="text-zinc-500">({p.unit})</small>
                </span>

                <span className="flex items-center gap-3">
                  <b className="gold">
                    ৳{Number(p.price).toFixed(2)}
                  </b>

                  <button
                    onClick={() => editPrice(p)}
                    className="text-xs text-[#e7cb70]"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => deletePrice(p.id)}
                    className="text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={() => refresh()}
            className="mt-4 flex items-center gap-2 text-sm text-zinc-400"
          >
            <RefreshCw size={14} /> Refresh data
          </button>
        </section>
      </div>

      <p className="mt-8 text-center text-xs text-zinc-600">
        Admin area • Keep your login credentials private
      </p>
    </main>
  );
}
