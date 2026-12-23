"use client";

import { useEffect, useState } from "react";

type Review = { customer_name: string; rating: number; review: string; created_at: string };

export default function CustomerReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [orderCode, setOrderCode] = useState("");
  const [phone, setPhone] = useState("");
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadReviews() {
    try {
      const response = await fetch("/api/reviews", { cache: "no-store" });
      const data = await response.json();
      if (response.ok) setReviews(data.reviews || []);
    } catch { /* Keep the section usable if reviews cannot load. */ }
  }

  useEffect(() => { void loadReviews(); }, []);

  async function submitReview(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_code: orderCode, phone, rating, review }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not publish your review.");
      setMessage(data.message || "Your review has been published.");
      setOrderCode(""); setPhone(""); setReview(""); setRating(5);
      await loadReviews();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setBusy(false); }
  }

  return (
    <section id="customer-reviews" className="border-t border-white/5 bg-white/[.02] py-16">
      <div className="container">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs tracking-[.3em] text-[#d4af37]">VERIFIED CUSTOMER REVIEWS</p>
          <h2 className="mt-3 text-3xl font-bold">Customer Reviews</h2>
          <p className="mt-3 text-zinc-400">Only customers with a confirmed payment can publish a review. Your name is taken directly from your order.</p>

          <form onSubmit={submitReview} className="panel mt-8 grid gap-4 p-6">
            <h3 className="text-lg font-bold">Share Your Experience</h3>
            <label className="grid gap-2 text-sm">Tracking Number
              <input className="field" value={orderCode} onChange={e => setOrderCode(e.target.value)} placeholder="Rahim678" required />
            </label>
            <label className="grid gap-2 text-sm">Order mobile number
              <input className="field" value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" required />
            </label>
            <div>
              <p className="mb-2 text-sm">Your Rating</p>
              <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating">
                {[1,2,3,4,5].map(value => (
                  <button key={value} type="button" onClick={() => setRating(value)} aria-label={`${value} star`} aria-pressed={rating === value}
                    className={`text-3xl transition-colors ${value <= rating ? "text-[#e7c65b]" : "text-zinc-600"}`}>★</button>
                ))}
                <span className="ml-2 text-xs text-zinc-400">{rating}/5</span>
              </div>
            </div>
            <label className="grid gap-2 text-sm">Your Review
              <textarea className="field min-h-28" value={review} onChange={e => setReview(e.target.value)} minLength={5} maxLength={600} required placeholder="Tell us about your experience..." />
            </label>
            {error && <p className="text-sm text-red-400">{error}</p>}
            {message && <p className="text-sm text-[#e7cb70]">{message}</p>}
            <button className="btn w-full" disabled={busy}>{busy ? "Verifying & Publishing..." : "Publish Review"}</button>
            <p className="text-xs text-zinc-500">One review per paid order. Your order name is used automatically; no name can be entered or changed here.</p>
          </form>

          <div className="mt-10">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-xl font-bold">What Customers Say</h3>
              <span className="text-xs text-zinc-500">{reviews.length} verified review{reviews.length === 1 ? "" : "s"}</span>
            </div>
            <div className="mb-3 rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[.05] px-4 py-3 text-xs text-[#d9c789]">
              Sample feedback — illustrative examples, not submitted customer reviews.
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {[
                "The documents are carefully formatted and easy to read. A professional finish makes all the difference.",
                "A convenient place for CVs, assignments, presentations and everyday document work.",
                "Clear communication and attention to detail are what we aim to deliver with every order.",
              ].map((sample, index) => (
                <article key={index} className="panel p-5">
                  <div className="tracking-[.15em] text-[#e7c65b]" aria-label="5 out of 5 sample stars">★★★★★</div>
                  <p className="mt-3 text-sm leading-6 text-zinc-300">{sample}</p>
                  <div className="mt-5 border-t border-white/10 pt-3">
                    <p className="font-semibold">Sample feedback</p>
                    <p className="mt-1 text-xs text-zinc-500">Illustrative example</p>
                  </div>
                </article>
              ))}
            </div>
            {reviews.length > 0 && (
              <div className="mt-8">
                <h4 className="mb-4 text-lg font-semibold">Verified customer reviews</h4>
                <div className="grid gap-4 md:grid-cols-2">
                  {reviews.map((item, index) => (
                    <article key={`${item.created_at}-${index}`} className="panel p-5">
                      <div className="tracking-[.15em] text-[#e7c65b]" aria-label={`${item.rating} out of 5 stars`}>{"★".repeat(item.rating)}{"☆".repeat(5-item.rating)}</div>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-300">{item.review}</p>
                      <div className="mt-5 border-t border-white/10 pt-3">
                        <p className="font-semibold">{item.customer_name}</p>
                        <p className="mt-1 text-xs text-zinc-500">{new Date(item.created_at).toLocaleDateString("en-BD")}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
