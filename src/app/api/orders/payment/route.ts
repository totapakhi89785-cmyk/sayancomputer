import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendAdminSms } from "@/lib/nishchit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orderCode = String(body.order_code || "").trim().toUpperCase();
    const phone = String(body.phone || "").replace(/[\s-]/g, "");
    const trxId = String(body.trx_id || "").trim().toUpperCase();
    const amount = Number(body.amount);
    if (!( /^SC-[A-F0-9]{8}$/i.test(orderCode) || /^[\p{L}]{1,40}\d{3}$/u.test(orderCode)) || !/^(?:\+?88)?01[3-9]\d{8}$/.test(phone) ||
        !/^[A-Z0-9-]{4,40}$/.test(trxId) || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Please enter a valid Tracking Number, phone number, amount and TrxID." }, { status: 400 });
    }
    const { data: order, error } = await supabaseAdmin.from("orders")
      .select("id,phone,quoted_price,status,payment_status")
      .ilike("order_code", orderCode).maybeSingle();
    if (error) return NextResponse.json({ error: "Payment service is not ready. Please try again later." }, { status: 500 });
    if (!order || order.phone.replace(/[\s-]/g, "") !== phone) {
      return NextResponse.json({ error: "Order ID or phone number did not match." }, { status: 404 });
    }
    if (order.status === "Cancelled") return NextResponse.json({ error: "This order is no longer active." }, { status: 400 });
    if (!order.quoted_price || Number(order.quoted_price) <= 0) return NextResponse.json({ error: "Your order price has not been confirmed yet." }, { status: 400 });
    if (Number(amount.toFixed(2)) !== Number(Number(order.quoted_price).toFixed(2))) {
      return NextResponse.json({ error: "Payment amount must match the confirmed order price." }, { status: 400 });
    }
    if (order.payment_status === "Confirmed" || order.payment_status === "Pending") {
      return NextResponse.json({ error: "A payment is already submitted or confirmed for this order." }, { status: 409 });
    }
    const { error: saveError } = await supabaseAdmin.from("orders").update({
      payment_trx_id: trxId,
      payment_amount: amount,
      payment_status: "Pending",
      payment_submitted_at: new Date().toISOString(),
      payment_confirmed_at: null,
      updated_at: new Date().toISOString(),
    }).eq("id", order.id);
    if (saveError) {
      if (saveError.code === "23505") return NextResponse.json({ error: "This TrxID has already been submitted." }, { status: 409 });
      return NextResponse.json({ error: "Could not submit payment details. Please try again." }, { status: 500 });
    }
    await sendAdminSms(`Payment submitted: ${orderCode}\nAmount: Tk ${amount.toFixed(2)}\nTrxID: ${trxId}\nPlease verify in bKash.`, `order-${orderCode}-payment-${trxId}`);
    return NextResponse.json({ ok: true, message: "Payment details submitted. Your payment will be checked by the admin." });
  } catch {
    return NextResponse.json({ error: "Unable to submit payment details." }, { status: 500 });
  }
}
