"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function NavigationLoader() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(false);
  }, [pathname]);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const link = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      setLoading(true);
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => setLoading(false), 15000);
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      if (timeout) clearTimeout(timeout);
    };
  }, []);

  if (!loading) return null;

  return (
    <div className="site-navigation-loader" role="status" aria-label="Loading page">
      <span className="site-navigation-spinner" />
      <span className="sr-only">Loading...</span>
      <style jsx global>{`
        .site-navigation-loader {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: grid;
          place-items: center;
          background: rgba(0, 0, 0, 0.22);
          pointer-events: none;
        }
        .site-navigation-spinner {
          width: 48px;
          height: 48px;
          border: 4px solid rgba(212, 175, 55, 0.22);
          border-top-color: #d4af37;
          border-right-color: #d4af37;
          border-radius: 50%;
          animation: sayan-loader-spin 0.75s linear infinite;
          filter: drop-shadow(0 0 9px rgba(212, 175, 55, 0.35));
        }
        @keyframes sayan-loader-spin {
          to { transform: rotate(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .site-navigation-spinner { animation-duration: 1.8s; }
        }
      `}</style>
    </div>
  );
}
