const ADMIN_PHONE = "01934252305";

function toE164(phone: string) {
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.startsWith("880")) return "+" + digits;
  if (digits.startsWith("0")) return "+88" + digits;
  return "+880" + digits;
}

export async function sendAdminSms(body: string, reference: string) {
  const key = process.env.NISHCHIT_API_KEY;
  if (!key) {
    console.warn("[Nishchit] NISHCHIT_API_KEY is not configured; SMS skipped.");
    return;
  }
  try {
    const response = await fetch("https://api.nishchit.tech/v1/messages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "Idempotency-Key": reference,
      },
      body: JSON.stringify({ to: toE164(ADMIN_PHONE), body }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      const result = await response.text();
      console.error("[Nishchit] SMS request failed:", response.status, result.slice(0, 500));
    }
  } catch (error) {
    console.error("[Nishchit] SMS request error:", error);
  }
}
