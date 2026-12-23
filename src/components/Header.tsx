"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

export default function Header() {
  const [logo, setLogo] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const logoSrc = logo || "https://raw.githubusercontent.com/totapakhi89785-cmyk/sayancomputer/main/Screenshot%202026-12-21%20202649-modified.png";

  useEffect(() => {
    fetch("/api/site")
      .then((r) => r.json())
      .then((d) => setLogo(d.logo))
      .catch(() => {});
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="relative z-20 border-b border-[#302b20]">
      <div className="container flex min-h-[76px] items-center justify-between gap-3 py-3">
        <Link href="/" onClick={closeMenu} className="flex min-w-0 items-center gap-3">
          {logo ? (
            <img src={logo} alt="Sayan Computer logo" className="h-10 w-10 shrink-0 rounded-lg object-contain" />
          ) : (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#d4af37] text-xl font-black text-black">S</span>
          )}
          <span className="min-w-0">
            <b className="block truncate text-sm tracking-[.14em] sm:text-base sm:tracking-[.18em]">SAYAN COMPUTER</b>
            <small className="block text-[9px] tracking-[.15em] text-[#c5a94a] sm:text-[10px] sm:tracking-[.25em]">DOCUMENT • PRINT • DIGITAL</small>
          </span>
        </Link>

        <nav className="hidden items-center gap-5 text-sm md:flex">
          <Link href="/#services">Services</Link>
          <Link href="/pricing">Price List</Link>
          <Link href="/calculator">Bill Calculator</Link>
          <Link href="/order" className="text-[#e7cb70]">Order Now</Link>
          <Link href="/track">Track Order</Link>
          <Link href="/admin" className="text-[#e7cb70] hover:text-white">Admin Login</Link>
        </nav>

        <button
          type="button"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#8d742e] text-[#e6c65d] md:hidden"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {menuOpen && (
        <nav className="container flex flex-col gap-2 border-t border-white/10 py-3 text-sm md:hidden">
          <Link onClick={closeMenu} className="rounded-lg px-3 py-3 hover:bg-white/5" href="/#services">Services</Link>
          <Link onClick={closeMenu} className="rounded-lg px-3 py-3 hover:bg-white/5" href="/pricing">Price List</Link>
          <Link onClick={closeMenu} className="rounded-lg px-3 py-3 hover:bg-white/5" href="/calculator">Bill Calculator</Link>
          <Link onClick={closeMenu} className="rounded-lg px-3 py-3 text-[#e7cb70] hover:bg-white/5" href="/order">Order Now</Link>
          <Link onClick={closeMenu} className="rounded-lg px-3 py-3 hover:bg-white/5" href="/track">Track Order</Link>
          <Link onClick={closeMenu} className="rounded-lg px-3 py-3 text-[#e7cb70] hover:bg-white/5" href="/admin">Admin Login</Link>
        </nav>
      )}
    </header>
  );
}
