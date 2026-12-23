import type { Metadata } from "next";
import "./globals.css";
import NavigationLoader from "@/components/NavigationLoader";
import CustomerSupportButton from "@/components/CustomerSupportButton";

export const metadata: Metadata = {
  title: "Sayan Computer | Digital Document Partner",
  description: "Professional document and computer services.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <NavigationLoader />
        <CustomerSupportButton />
        {children}
      </body>
    </html>
  );
}
