import Header from "@/components/Header";
import Link from "next/link";
import { ClipboardList, Presentation, FileUser, FileEdit, Printer } from "lucide-react";

const services = [
  { Icon: ClipboardList, title: "Microsoft Word-এর যাবতীয় কাজ", desc: "Professional Bengali and English typing, assignment preparation, document formatting, editing, and all kinds of Microsoft Word services — handled with care." },
  { Icon: Presentation, title: "Presentation", desc: "Attractive and professional PowerPoint slides for your topics and projects." },
  { Icon: FileUser, title: "CV", desc: "Professional CV creation to help you present your skills and experience." },
  { Icon: FileEdit, title: "Application", desc: "Neatly prepared applications and formal documents for your needs." },
  { Icon: Printer, title: "Print & Photocopy", desc: "Convenient document printing and photocopy services." },
];

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section className="container py-20 md:py-28">
          <div className="max-w-3xl">
            <p className="mb-5 text-xs font-bold tracking-[.35em] text-[#d4af37]">WELCOME TO SAYAN COMPUTER</p>
            <h1 className="max-w-3xl text-5xl font-black leading-tight sm:text-6xl">Your trusted partner for <span className="gold">documents</span> & digital services.</h1>
            <p className="mt-6 max-w-xl leading-7 text-zinc-400">Assignments, presentations, CVs, applications, printing and photocopy — reliable document services in one place.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/pricing" className="group inline-flex min-h-11 items-center justify-center rounded-xl border border-[#d4af37]/45 bg-white/[.06] px-6 py-3 font-semibold text-white shadow-[0_0_12px_rgba(212,175,55,0.22),inset_0_0_12px_rgba(255,255,255,0.04)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f0d36d] hover:bg-white/[.10] hover:shadow-[0_0_12px_rgba(212,175,55,0.55),0_0_28px_rgba(212,175,55,0.35),inset_0_0_14px_rgba(212,175,55,0.10)]">Price List</Link>
              <Link href="/order" className="group inline-flex min-h-11 items-center justify-center rounded-xl border border-[#d4af37]/70 bg-[#d4af37]/10 px-6 py-3 font-semibold text-[#f5d76e] shadow-[0_0_14px_rgba(212,175,55,0.35),inset_0_0_12px_rgba(212,175,55,0.08)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#ffe58a] hover:bg-[#d4af37]/20 hover:shadow-[0_0_16px_rgba(212,175,55,0.7),0_0_34px_rgba(212,175,55,0.45),inset_0_0_16px_rgba(212,175,55,0.14)]">Order Now</Link>
            </div>
          </div>
        </section>

        <section id="services" className="border-y border-white/5 bg-white/[.02] py-16">
          <div className="container">
            <p className="text-xs tracking-[.3em] text-[#d4af37]">WHAT WE OFFER</p>
            <h2 className="mt-3 text-3xl font-bold">Our Services</h2>
            <p className="mt-3 max-w-2xl text-zinc-400">From preparing documents to printing them, we are here to help.</p>
            <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map(({ Icon, title, desc }) => (
                <article className="panel p-6 transition-transform duration-200 hover:-translate-y-1" key={title}>
                  <Icon className="mb-5 text-[#d4af37]" size={28} />
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-zinc-400">{desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/5 py-16">
          <div className="container">
            <p className="text-xs tracking-[.3em] text-[#d4af37]">CUSTOMER FEEDBACK</p>
            <h2 className="mt-3 text-3xl font-bold">Your Opinion Matters</h2>
            <p className="mt-3 max-w-2xl text-zinc-400">We value every customer’s experience. Verified customer reviews will be shared here as we receive them.</p>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              <article className="panel p-6">
                <div className="text-2xl text-[#d4af37]" aria-hidden="true">✦</div>
                <h3 className="mt-3 font-bold">Share Your Experience</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-400">Have you used Sayan Computer? Tell us what went well and what we can improve.</p>
              </article>
              <article className="panel p-6">
                <div className="text-2xl text-[#d4af37]" aria-hidden="true">♡</div>
                <h3 className="mt-3 font-bold">Help Us Improve</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-400">Your honest suggestions help us make our document services better.</p>
              </article>
              <article className="panel p-6">
                <div className="text-2xl text-[#d4af37]" aria-hidden="true">★</div>
                <h3 className="mt-3 font-bold">Customer Reviews</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-400">Real customer feedback will appear here after it has been received.</p>
                <span className="mt-4 inline-flex rounded-full border border-[#d4af37]/30 px-3 py-1 text-xs text-[#e7cb70]">Reviews coming soon</span>
              </article>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-white/10 py-7 text-center text-xs text-zinc-500">© {new Date().getFullYear()} Sayan Computer. All rights reserved.</footer>
    </>
  );
}
