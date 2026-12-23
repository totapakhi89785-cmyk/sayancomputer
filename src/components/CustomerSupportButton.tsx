"use client";

import Link from "next/link";
import { Headset } from "lucide-react";

export default function CustomerSupportButton() {
  return (
    <Link
      href="/calculator"
      aria-label="Open customer support and bill calculator"
      title="Customer Support"
      className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full border border-[#f0d36d] bg-[#d4af37] text-black shadow-[0_0_18px_rgba(212,175,55,0.5),0_0_36px_rgba(212,175,55,0.2)] transition hover:-translate-y-1 hover:shadow-[0_0_24px_rgba(212,175,55,0.7)]"
    >
      <Headset size={25} strokeWidth={2.2} />
      <span className="sr-only">Customer Support</span>
    </Link>
  );
}
