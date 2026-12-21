import type { Metadata } from "next";
import "./globals.css";
import NavigationLoader from "@/components/NavigationLoader";

export const metadata: Metadata = {
  title: "Sayan Computer | Digital Document Partner",
  description: "Professional document and computer services.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <NavigationLoader />
        {children}
      </body>
    </html>
  );
}
