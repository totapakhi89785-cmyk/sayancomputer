import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

function normalizePhone(value: string) {
  return value.replace(/[\\s-]/g, "");
}

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin.from("customer_reviews")
      .select("customer_name,rating,review,created_at")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) {
      console.error("Customer reviews lookup failed:", error);
      return NextResponse.json({ reviews: [] });
    }
    return NextResponse.json({ reviews: data || [] }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ reviews: [] });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orderCode = String(body.order_code || "").trim();
    const phone = normalizePhone(String(body.phone || ""));
    const review = String(body.review || "").trim();
    const rating = Number(body.rating);

    const validCode = /^SC-[A-F0-9]{8}$/i.test(orderCode) || /^[\\p{L}]{1,40}\\d{3}$/u.test(orderCode);
    if (!validCode || !/^(?:\\+?88)?01[3-9]\\d{8}$/.test(phone) ||
        !Number.isInteger(rating) || rating < 1 || rating > 5 ||
        review.length < 5 || review.length > 600) {
      return NextResponse.json({ error: "Enter a valid Tracking Number, order phone number, 1–5 star rating and a review of 5–600 characters." }, { status: 400 });
    }

    const { data: order, error: orderError } = await supabaseAdmin.from("orders")
      .select("id,order_code,customer_name,phone,payment_status")
      .ilike("order_code", orderCode).maybeSingle();
    if (orderError) return NextResponse.json({ error: "Could not verify your order right now." }, { status: 500 });
    if (!order || normalizePhone(order.phone) !== phone) {
      return NextResponse.json({ error: "Tracking Number or mobile number did not match." }, { status: 404 });
    }
    if (order.payment_status !== "Confirmed") {
      return NextResponse.json({ error: "Only customers with a confirmed payment can publish a review." }, { status: 403 });
    }

    const { error: insertError } = await supabaseAdmin.from("customer_reviews").insert({
      order_id: order.id,
      customer_name: order.customer_name,
      rating,
      review,
      is_published: true,
    });
    if (insertError) {
      if (insertError.code === "23505") return NextResponse.json({ error: "A review has already been submitted for this order." }, { status: 409 });
      console.error("Customer review insert failed:", insertError);
      return NextResponse.json({ error: "Could not publish your review. Please try again later." }, { status: 500 });
    }
    return NextResponse.json({ ok: true, message: "Thank you! Your verified review has been published." });
  } catch {
    return NextResponse.json({ error: "Unable to publish your review right now." }, { status: 500 });
  }
}
